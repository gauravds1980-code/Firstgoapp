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
  'taInf', // 5th Home tile: Trade Advance / Inventory Funding / Get working capital (+ TA voice). v1.5.7: SHOWN
  'delivery', // Hero / delivery video flow (Make delivery video CTA, DeliveryPhoto / DeliveryCreative / player, consent). v1.5.7: SHOWN
  'creatives', // My creatives (incl. its Delivery videos list), offer videos, creative cards on Home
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
  'scanQr', // Scan QR (FAB, links, voice). v1.5.9: SHOWN (the No-FOS pitch is QR-led; the demo QR resolves per dealer)
  'quickList', // Quick list / "View all" loan lists
  'connectedAccounts', // Instagram connect (posting creatives)
  'homeExtras', // Home Loans preview + Payouts block (not one of the 4 tiles), pending-delivery-video card on Home
  'proactiveZippy', // v1.5.7: Zippy speaks only when asked (no tips, nudges, idle / stuck prompts, celebration hops)
] as const;
export type DemoFeature = (typeof DEMO_FEATURES)[number];

/**
 * v1.5.7-demo (Gaurav: "also enable insta feature" = the delivery video feature): features of the list above that the
 * demo shows again. The delivery video flow (Make delivery video, DeliveryPhoto, DeliveryCreative, the player, the
 * photo / video consent at the customer OTP and its Instagram publish sheet) is back; My creatives stays hidden.
 * Gaurav (v1.5.7 addendum): TA / INF is ON again: the "Get working capital" 5th Home tile (a full-width card under the
 * 2x2 grid), the TaInf screen with its forms (compare, apply, enhance, disburse, repay) and the TA voice intents.
 */
/*
 * v1.5.9-demo (Gaurav: "Qr scan journey itself is missing"): Scan QR is back — the Home FAB, the ScanQr route, the
 * "Start a new loan" links (Cases / Payouts), the Disbursal "Start next loan" QR icon and the SCAN_QR /
 * START_QR_JOURNEY voice intents. The scanner's small "Use demo QR" link resolves the signed-in demo dealer's own QR
 * customer (config/demoDealers.ts demoQrCustomerFor).
 */
/*
 * v1.5.13-demo (Gaurav: "Help section tile?"): Help & tutorials is back (hidden since v1.5.6-demo, d3a830c): the Home
 * "Help & tutorials" tile, the Profile row, the Help screen + its shorts feed (assets/tutorial/*.mp4), Zippy's "All
 * tutorials" / "Watch a how-to for this screen" buttons and voice OPEN_HELP. Only what the dealer opens: tutorial
 * NUDGES (Zippy offering a short by itself on a new screen / when stuck) stay off with the rest of proactive Zippy, and
 * the Profile "Tutorial nudges" switch is not shown (it would control nothing). See demoHelp().
 */
export const DEMO_SHOWN: readonly DemoFeature[] = ['delivery', 'taInf', 'scanQr', 'help'];

/** Is `feature` hidden? Every demo feature not in DEMO_SHOWN is hidden while the demo flag is on; nothing is hidden when it is off. */
export function demoHidden(feature: DemoFeature, demo: boolean = DEMO_MODE): boolean {
  return demo && (DEMO_FEATURES as readonly string[]).includes(feature) && !DEMO_SHOWN.includes(feature);
}

/** Routes that belong to a hidden feature (not registered in demo; the router guard sends them Home). */
export const DEMO_ROUTE_FEATURE: Readonly<Record<string, DemoFeature>> = {
  TaInf: 'taInf',
  DeliveryPhoto: 'delivery', DeliveryCreative: 'delivery', VideoPlayer: 'delivery',
  MyCreatives: 'creatives', OfferVideo: 'creatives',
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
/** Routes hidden in the demo build (a route of a DEMO_SHOWN feature is registered again). */
export const DEMO_HIDDEN_ROUTES: readonly string[] = Object.keys(DEMO_ROUTE_FEATURE).filter((r) => demoHidden(DEMO_ROUTE_FEATURE[r]!, true));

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
  // v1.5.14: "photo lo" on Docs / on the open document camera (DocPhoto) is the loan document, never the video feature.
  if (cmd.intent === 'DELIVERY_CREATIVE' && isDocPhotoCommand(cmd)) return null;
  const byIntent = cmd.intent ? DEMO_INTENT_FEATURE[cmd.intent] : undefined;
  // RAISE_QUERY on Payouts is that screen's payout query (useVoiceCommand maps it before navigating): kept.
  if (cmd.intent && (KEPT_ON_SCREEN[cmd.intent] ?? []).includes(screen ?? '')) return null;
  // v1.5.7: an intent of a shown feature (DELIVERY_CREATIVE) is blocked only when it opens a hidden route (My creatives).
  if (byIntent && demoHidden(byIntent, demo)) return byIntent;
  const route = cmd.action?.type === 'navigate' ? cmd.action.route : undefined;
  return route && isDemoHiddenRoute(route, demo) ? DEMO_ROUTE_FEATURE[route]! : null;
}
export const demoBlocksCommand = (cmd: VoiceCmd, screen?: string, demo: boolean = DEMO_MODE): boolean => demoBlockedFeature(cmd, screen, demo) !== null;

const isDocsDeliveryPhoto = (cmd: VoiceCmd, screen?: string) => screen === 'Docs' && cmd.action?.type === 'navigate' && cmd.action.filter === 'dv_shoot';
/** v1.5.14: the loan document photo by voice: Docs (filter delivery_photo) or the open DocPhoto camera. */
const isDocPhotoCommand = (cmd: VoiceCmd) => cmd.action?.type === 'navigate' && ((cmd.action.route === 'Docs' && cmd.action.filter === 'delivery_photo') || cmd.action.route === 'DocPhoto');

/**
 * While the delivery flow is hidden the Docs step's delivery photo is a plain document upload (no camera route): "photo
 * lo" on Docs becomes the catalogue's TAKE_DELIVERY_PHOTO (Docs, filter delivery_photo), which still needs Confirm.
 * v1.5.7: the delivery flow is shown again (DEMO_SHOWN), so the live camera opens as in the full app (no rewrite).
 * Unchanged when the flag is off.
 */
export function demoRewriteCommand<C extends VoiceCmd>(cmd: C, screen?: string, demo: boolean = DEMO_MODE): C {
  if (!demoHidden('delivery', demo) || cmd?.intent !== 'DELIVERY_CREATIVE' || !isDocsDeliveryPhoto(cmd, screen)) return cmd;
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

/**
 * v1.5.13-demo: the Help & tutorials gate, one place. Full app (flag off): everything true, as before.
 * - homeTile / profileRow / screen / zippyAllTutorials / zippyHowTo / voice: the dealer-opened doors (help shown).
 * - nudges: Zippy offers a how-to by itself (new screen, stuck). Needs help shown AND proactive Zippy shown: off in the demo.
 * - nudgeSetting: the Profile "Tutorial nudges" switch, only where nudges can happen.
 * - supportLink: the Help screen's "FAQs & support" row, only when FAQs & support is shown (hidden in the demo).
 */
export interface DemoHelp { homeTile: boolean; profileRow: boolean; screen: boolean; zippyAllTutorials: boolean; zippyHowTo: boolean; voice: boolean; nudges: boolean; nudgeSetting: boolean; supportLink: boolean }
export function demoHelp(demo: boolean = DEMO_MODE): DemoHelp {
  const shown = !demoHidden('help', demo);
  const nudges = shown && !demoHidden('proactiveZippy', demo);
  return { homeTile: shown, profileRow: shown, screen: shown, zippyAllTutorials: shown, zippyHowTo: shown, voice: shown, nudges, nudgeSetting: nudges, supportLink: !demoHidden('support', demo) };
}
export const DEMO_HELP = demoHelp();
export const DEMO_HIDE_SUPPORT = demoHidden('support');
export const DEMO_HIDE_BRANDING = demoHidden('branding');
export const DEMO_HIDE_SCAN_QR = demoHidden('scanQr');
export const DEMO_HIDE_QUICK_LIST = demoHidden('quickList');
export const DEMO_HIDE_CONNECTED_ACCOUNTS = demoHidden('connectedAccounts');
export const DEMO_HIDE_HOME_EXTRAS = demoHidden('homeExtras');

/* ---------------- v1.5.9: delivery video reachable after any demo journey ---------------- */

/**
 * v1.5.9-demo (Gaurav: "Delivery insta functionality also missing"). The delivery video needs the customer's photo /
 * video consent on the loan. In the full app a QR journey never passes the customer OTP, so it has no consent and its
 * Disbursal screen offers no "Make delivery video"; the consent box at the Search-by-mobile OTP starts unticked. In the
 * demo (delivery shown) the demo QR customer is treated as having agreed (name: first name / initial only, as the
 * default box), and the Search-by-mobile box starts ticked (the presenter can untick it to show the "did not agree"
 * path). Off (full app) / delivery hidden: false, exactly as before.
 */
export const demoTreatsQrAsConsented = (demo: boolean = DEMO_MODE): boolean => demo && !demoHidden('delivery', demo);
/**
 * Initial state of the "photo / video" consent box at the customer OTP (Search by mobile).
 * v1.5.13: no longer read by any screen: the box is gone from the loan OTP step (demo and full app). Kept for the tests.
 */
export const demoDeliveryConsentDefault = (demo: boolean = DEMO_MODE): boolean => demo && !demoHidden('delivery', demo);
/**
 * Demo-only camera fallback: with the camera unavailable / denied (web export, emulator, a phone that said no), the
 * delivery photo's "Use demo photo" lets the presenter finish the step. (v1.5.9–v1.5.12 also used it to swap the
 * scanner's "Simulate successful scan" for a small "Use demo QR" link; v1.5.13 reads demoScanQrSimulate instead.)
 */
export const demoCameraFallback = (demo: boolean = DEMO_MODE): boolean => demo;

/* ---------------- v1.5.13: Scan QR "Simulate successful scan" ---------------- */

/**
 * v1.5.13-demo RCA: v1.5.9-demo (commit 6962b45) wrapped the scanner footer's "Simulate successful scan" Button in
 * `demoCameraFallback() ? <small "Use demo QR" link> : <Button>`; demoCameraFallback() is DEMO_MODE, so every demo build
 * since v1.5.9 showed only the small link. Now the full-width Button is always drawn (the link is gone, same handler).
 * - variant: demo → `primary` (the gold glass CTA, ink label; clearly the main action on the dark scanner, under the
 *   frost "Search by mobile instead"). Full app → `secondary`, exactly as before v1.5.9.
 */
export function demoScanQrSimulate(demo: boolean = DEMO_MODE): { variant: 'primary' | 'secondary' } {
  return { variant: demo ? 'primary' : 'secondary' };
}

/* ---------------- v1.5.10: Home Scan QR entry ---------------- */

/**
 * v1.5.10-demo (Gaurav: "Scan qr circular icon was there in bottom of the screen where is that" + "Make it glassy this
 * time around"). Which Scan QR entry Home draws:
 * - `fab`: the fixed bottom-centre 72dp circular button + "Scan QR" label (full app: always when Scan QR is not hidden;
 *   demo: back for all four dealers, v1.5.9 had moved it into the hero).
 * - `glass`: demo only — the FAB uses the frosted-glass look; the full app keeps the solid maroon disc + gold ring.
 * - `inHero`: the v1.5.9 hero "Scan customer QR · fastest" button. Dropped: next to the circular button it repeated the
 *   same action, so the hero goes back to "Search by mobile" + the "or tap Scan QR below · fastest" hint line.
 */
export function homeScanQrEntry(demo: boolean = DEMO_MODE): { fab: boolean; glass: boolean; inHero: boolean } {
  const shown = !demoHidden('scanQr', demo);
  return { fab: shown, glass: demo && shown, inHero: false };
}

/* ---------------- v1.5.11: glass everywhere the dealer looks first ---------------- */

/**
 * Gaurav liked the v1.5.10 glass Scan QR disc: "Can we have the same glassy look for speech zippy and all the icons
 * namely payout portfolio etc also make idfc icon glossy", "Oem name needs to come with logo and same should be glassy
 * as well", "Dealer name also in better way with glassy look". ONE gate for every v1.5.11 glass surface (the recipe
 * itself is theme/glass.ts + components/Glass.tsx). Demo: all on. Full app (flag off): all off, the old rendering.
 * - mic: the bottom-right voice mic (idle glass; the gold ring + halo stay as the listening cue).
 * - zippy: the docked header avatar + Zippy's speech bubbles in the assistant sheet.
 * - tiles: the Home action-tile icon chips. logo: the IDFC FIRST mark tile (+ a sheen overlay, never a redraw).
 * - oemBadge: OEM logo / wordmark on a glass pill wherever the dealer's OEM is named. namePlate: Home dealer plate.
 * - taInfClear: keep the full-width TA / INF card clear of the Scan QR FAB region at first open (smallest gap).
 * - searchCta: the Home hero's gold "Search by mobile" CTA as bright gold glass ("Search by mobile button also make it
 *   glassy"). Same size / position / shape; flag off: the solid gold pill.
 */
/*
 * v1.5.12-demo (Gaurav: "Make every tile and button glassy"):
 * - controls: every shared control and tile on the demo screens draws the same glass recipe (components/Glass.tsx
 *   GlassFill, palette theme/glass.ts controlGlass): Button (primary gold glass, brand maroon glass, secondary frost with a
 *   maroon rim, ghost faint frost on press), Card / StatCard / HomeSummaryCard / AlertCard, Pill / Badge / Chip /
 *   Segmented, Sheet (surface + handle), Field / OtpInput, Banner / Toast, the header Home disc, StepProgress, and
 *   tappable tiles / rows (`PressableScale glass=…`). Off: the old flat rendering, untouched.
 */
export interface DemoGlass { mic: boolean; zippy: boolean; tiles: boolean; logo: boolean; oemBadge: boolean; namePlate: boolean; taInfClear: boolean; searchCta: boolean; controls: boolean }
export function demoGlass(demo: boolean = DEMO_MODE): DemoGlass {
  const on = demo;
  return { mic: on, zippy: on, tiles: on, logo: on, oemBadge: on, namePlate: on, taInfClear: on && homeScanQrEntry(demo).fab, searchCta: on, controls: on };
}
export const DEMO_GLASS = demoGlass();

/* ---------------- v1.5.7: Zippy answers only when asked ---------------- */

/**
 * Gaurav: "make zippy suggestions less intrusive infact no suggestion on its own zippy should give". In the demo Zippy
 * never starts anything by itself: no once-per-screen tip bubble, no tutorial / idle / stuck / validation nudges, no
 * celebratory hop on Disbursal. It answers when the dealer taps it or speaks. Off (full app): unchanged.
 */
export const DEMO_NO_PROACTIVE_ZIPPY = demoHidden('proactiveZippy');

/** The once-per-screen tip Zippy would show by itself on `route` (null = stay quiet). */
export function proactiveTip(text: string | null | undefined, demo: boolean = DEMO_MODE): string | null {
  return demoHidden('proactiveZippy', demo) ? null : text ?? null;
}
/** A tutorial / idle / stuck / validation nudge Zippy would raise by itself (null = none). */
export function proactiveNudge<T>(trigger: T | null | undefined, demo: boolean = DEMO_MODE): T | null {
  return demoHidden('proactiveZippy', demo) ? null : trigger ?? null;
}
/** The idle / first-visit nudge clock runs at all? (No ticking in the demo.) */
export const nudgeClockRuns = (demo: boolean = DEMO_MODE): boolean => !demoHidden('proactiveZippy', demo);
/** Zippy's mood a route sets by itself (cheer = hop + sparkles on Disbursal). Quiet idle in the demo. */
export function routeMood<M extends string>(mood: M | undefined, demo: boolean = DEMO_MODE): M | 'idle' | undefined {
  return demoHidden('proactiveZippy', demo) ? 'idle' : mood;
}

/* ---------------- v1.5.12: delivery video entry on Home + glass on every tile and button ---------------- */

/**
 * v1.5.12-demo (Gaurav: "Delivery feature still not there — the Insta video one"). RCA: in the demo the only door to the
 * delivery Instagram video was the Disbursal success screen, and only when the loan had an active consent (the Home
 * creatives card is gated by DEMO_HIDE_CREATIVES, the pending-video nudge by DEMO_HIDE_HOME_EXTRAS). ONE gate for the
 * new doors (demo with the delivery feature shown; full app: all false, nothing changes):
 * - homeCard: a glass "Make a delivery video" card on Home (all 4 demo dealers, no loan needed).
 * - toolsRow: a "Delivery videos" row in Profile → Tools, same target.
 * - (v1.5.13: `disbursalAlways` removed. Gaurav: "let the make video functionality not come in loan on-boarding flow
 *   let it be separate from loan onboarding". The Disbursal screen has no video CTA / card in any build.)
 * - demoPhoto: "Use demo photo" is offered on the live camera even when the camera works (presenters may not shoot).
 * - voice: "delivery video" / "make delivery video" / "instagram video" open the same target.
 * - ensureConsent: the entry target always has an active, agreed consent (so checkGate / afterCapture never block).
 */
export interface DemoDeliveryEntry { homeCard: boolean; toolsRow: boolean; demoPhoto: boolean; voice: boolean; ensureConsent: boolean }
export function demoDeliveryEntry(demo: boolean = DEMO_MODE): DemoDeliveryEntry {
  const on = demo && !demoHidden('delivery', demo);
  return { homeCard: on, toolsRow: on, demoPhoto: on, voice: on, ensureConsent: on };
}
export const DEMO_DELIVERY_ENTRY = demoDeliveryEntry();


/**
 * v1.5.12-demo addendum (Gaurav: "Use the insta logo from screenshot"): every Instagram button / row / sheet in the
 * delivery flow shows the real Instagram app icon cropped from his phone screenshot (assets/brand/instagram-icon.png,
 * a byte-derived crop, rounded-square alpha mask, no redraw / recolour) instead of the MaterialCommunityIcons glyph.
 * Full app: the old glyph.
 */
export const demoInstagramIcon = (demo: boolean = DEMO_MODE): boolean => demo;
export const DEMO_INSTAGRAM_ICON = demoInstagramIcon();

/* ---------------- v1.5.14: the Docs "Asset delivery photo" is a live camera photo again (photo only) ---------------- */

/**
 * v1.5.14 (Gaurav, 10 Dec: "restore the live camera capture ... photo only"). The Docs row "Asset delivery photo" opens
 * the loan's own document camera (DocPhoto: LivePhotoCapture in `doc` mode), never the delivery video flow. The camera
 * itself is in every build; this gate is only the demo's stand-in:
 * - simulate: a clearly visible "Simulate photo" Button on the document camera (live view AND the camera-off / denied
 *   card), like Scan QR's "Simulate successful scan": the stand-in frame goes straight to the Retake / Use photo review,
 *   so the step never dead-ends on a web export, an emulator or a phone that said no to the camera.
 * Full app (flag off): false, the real camera only (no simulate button), as before v1.5.13 minus the video.
 */
export function demoDocPhotoSimulate(demo: boolean = DEMO_MODE): { simulate: boolean; label: string } {
  return { simulate: demo, label: 'Simulate photo' };
}
export const DEMO_DOC_PHOTO = demoDocPhotoSimulate();

/**
 * v1.5.14-demo audit (A1: "OTP shown masked as dots"): the dealer login OTP boxes draw each typed digit as a dot
 * (presenters share the screen; the demo OTP is never shown on it). The hidden input / SMS autofill / paste and the
 * auto-verify at the 6th digit are unchanged. Full app (flag off): the digits, as before.
 */
export const demoMaskLoginOtp = (demo: boolean = DEMO_MODE): boolean => demo;
export const DEMO_MASK_LOGIN_OTP = demoMaskLoginOtp();
