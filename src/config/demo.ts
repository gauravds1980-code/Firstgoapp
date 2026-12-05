/**
 * v1.5.6-demo — senior-management DEMO MODE ("keep only journey and 4 tiles for dealer").
 *
 * The one switch is `DEMO_MODE` in config/phases.ts. This module turns it into:
 *  - named booleans (DEMO_HIDE_TAINF, DEMO_HIDE_DELIVERY, …) that screens read directly;
 *  - the list of hidden routes + `isDemoHiddenRoute` (RootNavigator does not register them, and its router
 *    guard rewrites any navigate / push / replace / reset to a hidden route into Home);
 *  - the voice block list (`demoBlocksCommand`): a command whose intent or target belongs to a hidden feature is
 *    answered "That isn't available in this demo." and never navigates.
 *
 * Pure (no React Native): unit-tested in Node (voice/__tests__/demoMode.test.ts). Every helper takes the flag as
 * its last parameter (default DEMO_MODE), so the full-app state (`false`) is tested too: nothing is hidden.
 */
import { DEMO_MODE } from './phases';

export { DEMO_MODE };

/** Everything the demo hides. Each one is a feature of the full app that is not the loan journey or the 4 Home tiles. */
export const DEMO_FEATURES = [
  'taInf', // 5th Home tile: Trade Advance / Inventory Funding / Get working capital (+ TA voice)
  'delivery', // Hero / delivery video flow (Make delivery video CTA, DeliveryPhoto / DeliveryCreative / player, nudges, consent)
  'creatives', // My creatives, offer videos, creative cards on Home
  'festive', // Festive videos
  'upgradeLeads', // Upgrade leads card / screen / voice
  'crossSell', // MVP 5 cross-sell placeholder
  'comingSoon', // "Coming soon" screens and labels (staff logins, self-serve link, fingerprint KYC)
  'devPhase', // Developer · rollout phase switch in More (+ voice-server route line / speed stats)
  'moneyInFlight', // Money in flight card, nudges, screen, voice
  'alerts', // Alerts inbox, bell, alert nudges, notification settings
  'help', // Help & tutorials, how-to shorts, tutorial nudges
  'support', // FAQs & support, Privacy & terms rows
  'branding', // Dealership branding
  'scanQr', // Scan QR (FAB, links, voice) — the demo starts loans with Search by mobile
  'quickList', // Quick list / "View all" loan lists
  'connectedAccounts', // Instagram connect (posting creatives)
  'homeExtras', // Home Loans preview + Payouts block (not one of the 4 tiles)
] as const;
export type DemoFeature = (typeof DEMO_FEATURES)[number];

/** Is `feature` hidden? Every demo feature is hidden while the demo flag is on; nothing is hidden when it is off. */
export function demoHidden(feature: DemoFeature, demo: boolean = DEMO_MODE): boolean {
  return demo && (DEMO_FEATURES as readonly string[]).includes(feature);
}

/** Routes that belong to a hidden feature (not registered in demo; the router guard sends them Home). */
export const DEMO_ROUTE_FEATURE: Readonly<Record<string, DemoFeature>> = {
  TaInf: 'taInf',
  DeliveryPhoto: 'delivery', DeliveryCreative: 'delivery', VideoPlayer: 'delivery', MyCreatives: 'delivery',
  OfferVideo: 'creatives',
  FestiveVideos: 'festive', FestiveCustomise: 'festive', FestivePlayer: 'festive',
  UpgradeLeads: 'upgradeLeads',
  ComingSoon: 'comingSoon',
  MoneyInFlight: 'moneyInFlight',
  Alerts: 'alerts', AlertSettings: 'alerts',
  Help: 'help', ShortsFeed: 'help',
  HelpSupport: 'support', PrivacyTerms: 'support',
  DealerBranding: 'branding',
  ScanQr: 'scanQr',
  QuickList: 'quickList',
};
export const DEMO_HIDDEN_ROUTES: readonly string[] = Object.keys(DEMO_ROUTE_FEATURE);

/** Route kept in the demo? (Auth, Home, Profile, Search by mobile, the journey screens and the 4 tile screens.) */
export function isDemoHiddenRoute(route: string | undefined, demo: boolean = DEMO_MODE): boolean {
  const f = route ? DEMO_ROUTE_FEATURE[route] : undefined;
  return !!f && demoHidden(f, demo);
}

/** Where a blocked navigation lands. */
export const DEMO_FALLBACK_ROUTE = 'Home';

type NavAction = { type: string; payload?: { name?: string; params?: unknown; routes?: { name: string }[]; [k: string]: unknown }; [k: string]: unknown };

/**
 * Central navigation guard (RootNavigator's UNSTABLE_router): a navigate / push / replace / popTo / jumpTo to a hidden
 * route becomes a navigate to Home; a reset that holds a hidden route is reset to Home. Anything else is returned
 * unchanged (same object). Off when the demo flag is off.
 */
export function demoGuardAction<A extends NavAction>(action: A, demo: boolean = DEMO_MODE): A {
  if (!demo || !action || typeof action !== 'object') return action;
  const p = action.payload;
  if (!p) return action;
  if (['NAVIGATE', 'NAVIGATE_DEPRECATED', 'PUSH', 'REPLACE', 'POP_TO', 'JUMP_TO'].includes(action.type) && isDemoHiddenRoute(p.name, demo)) {
    return { ...action, type: 'NAVIGATE', payload: { name: DEMO_FALLBACK_ROUTE } };
  }
  if (action.type === 'RESET' && Array.isArray(p.routes) && p.routes.some((r) => isDemoHiddenRoute(r?.name, demo))) {
    return { ...action, payload: { ...p, index: 0, routes: [{ name: DEMO_FALLBACK_ROUTE }] } };
  }
  return action;
}

/* ---------------- Voice ---------------- */

/** Spoken and shown when a voice command asks for something the demo hides. */
export const DEMO_UNAVAILABLE_REPLY = "That isn't available in this demo.";
/** Intent of the phone's own "not in this demo" answer. */
export const DEMO_UNAVAILABLE_INTENT = 'DEMO_UNAVAILABLE';

/**
 * Intents that belong to a hidden feature even when they do not navigate (or navigate to a kept screen with a hidden
 * sheet). Server catalogue + the phone's own parsers (moneyVoice, alertsVoice, leadsVoice, deliveryVoice,
 * hiddenFeatures).
 */
export const DEMO_INTENT_FEATURE: Readonly<Record<string, DemoFeature>> = {
  OPEN_TA_INF: 'taInf', TA_REPAY: 'taInf', ENHANCE_TA_LIMIT: 'taInf', SET_DRAWDOWN_AMOUNT: 'taInf',
  SHOW_MONEY_IN_FLIGHT: 'moneyInFlight', SHOW_STUCK_FILES: 'moneyInFlight', SHOW_TODAYS_CREDITS: 'moneyInFlight',
  SHOW_FILE_MONEY_STATUS: 'moneyInFlight', RAISE_QUERY: 'moneyInFlight',
  SHOW_ALERTS: 'alerts', READ_ALERTS: 'alerts', OPEN_ALERT_SETTINGS: 'alerts',
  SHOW_UPGRADE_LEADS: 'upgradeLeads', SHOW_READY_LEADS: 'upgradeLeads', SEND_CONSENT_REQUEST: 'upgradeLeads', OPEN_LEAD: 'upgradeLeads',
  DELIVERY_CREATIVE: 'delivery',
  FEATURE_COMING_SOON: 'creatives',
  OPEN_HELP: 'help',
  SCAN_QR: 'scanQr', START_QR_JOURNEY: 'scanQr',
  [DEMO_UNAVAILABLE_INTENT]: 'comingSoon',
};

/** Intents whose meaning changes on a kept screen (RAISE_QUERY on Payouts is the payout query, not Money in flight). */
const KEPT_ON_SCREEN: Readonly<Record<string, readonly string[]>> = { RAISE_QUERY: ['Payouts'] };

type VoiceCmd = { intent?: string; action?: { type?: string; route?: string; filter?: string } };

/** The hidden feature a voice command (server, Whisper or the phone's own reading) would open, or null. */
export function demoBlockedFeature(cmd: VoiceCmd, screen?: string, demo: boolean = DEMO_MODE): DemoFeature | null {
  if (!demo || !cmd) return null;
  // "delivery photo lo" on Docs is the journey's own document (rewritten by demoRewriteCommand, never blocked).
  if (cmd.intent === 'DELIVERY_CREATIVE' && isDocsDeliveryPhoto(cmd, screen)) return null;
  const byIntent = cmd.intent ? DEMO_INTENT_FEATURE[cmd.intent] : undefined;
  // RAISE_QUERY on Payouts is that screen's payout query (useVoiceCommand maps it before navigating): kept.
  if (cmd.intent && (KEPT_ON_SCREEN[cmd.intent] ?? []).includes(screen ?? '')) return null;
  if (byIntent) return byIntent;
  const route = cmd.action?.type === 'navigate' ? cmd.action.route : undefined;
  return route && isDemoHiddenRoute(route, demo) ? DEMO_ROUTE_FEATURE[route]! : null;
}
export const demoBlocksCommand = (cmd: VoiceCmd, screen?: string, demo: boolean = DEMO_MODE): boolean => demoBlockedFeature(cmd, screen, demo) !== null;

const isDocsDeliveryPhoto = (cmd: VoiceCmd, screen?: string) => screen === 'Docs' && cmd.action?.type === 'navigate' && cmd.action.filter === 'dv_shoot';

/**
 * In the demo the Docs step's delivery photo is a plain document upload (no camera route): "photo lo" on Docs becomes
 * the catalogue's TAKE_DELIVERY_PHOTO (Docs, filter delivery_photo), which still needs Confirm (destructive list).
 * Unchanged when the flag is off.
 */
export function demoRewriteCommand<C extends VoiceCmd>(cmd: C, screen?: string, demo: boolean = DEMO_MODE): C {
  if (!demo || cmd?.intent !== 'DELIVERY_CREATIVE' || !isDocsDeliveryPhoto(cmd, screen)) return cmd;
  return { ...cmd, intent: 'TAKE_DELIVERY_PHOTO', action: { type: 'navigate', route: 'Docs', filter: 'delivery_photo' } };
}

/** Did-you-mean chips: drop candidates that would open a hidden feature. */
export function demoVisibleCandidates<T extends { intent: string }>(list: readonly T[], screen?: string, demo: boolean = DEMO_MODE): T[] {
  return list.filter((c) => !demoBlocksCommand({ intent: c.intent }, screen, demo));
}

/* ---------------- Named switches (read directly by screens) ---------------- */
export const DEMO_HIDE_TAINF = demoHidden('taInf');
export const DEMO_HIDE_DELIVERY = demoHidden('delivery');
export const DEMO_HIDE_CREATIVES = demoHidden('creatives');
export const DEMO_HIDE_FESTIVE = demoHidden('festive');
export const DEMO_HIDE_UPGRADE_LEADS = demoHidden('upgradeLeads');
export const DEMO_HIDE_CROSS_SELL = demoHidden('crossSell');
export const DEMO_HIDE_COMING_SOON = demoHidden('comingSoon');
export const DEMO_HIDE_DEV_PHASE = demoHidden('devPhase');
export const DEMO_HIDE_MONEY_IN_FLIGHT = demoHidden('moneyInFlight');
export const DEMO_HIDE_ALERTS = demoHidden('alerts');
export const DEMO_HIDE_HELP = demoHidden('help');
export const DEMO_HIDE_SUPPORT = demoHidden('support');
export const DEMO_HIDE_BRANDING = demoHidden('branding');
export const DEMO_HIDE_SCAN_QR = demoHidden('scanQr');
export const DEMO_HIDE_QUICK_LIST = demoHidden('quickList');
export const DEMO_HIDE_CONNECTED_ACCOUNTS = demoHidden('connectedAccounts');
export const DEMO_HIDE_HOME_EXTRAS = demoHidden('homeExtras');
