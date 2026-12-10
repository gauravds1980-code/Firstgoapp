/**
 * v1.5.6-demo (config/demo.ts): senior-management DEMO MODE — only the loan journey and the 4 dealer Home tiles.
 * v1.5.7-demo: the delivery video flow (DeliveryPhoto, DeliveryCreative, the player + Instagram publish) is shown again
 * (DEMO_SHOWN); My creatives stays hidden.
 * Every helper takes the flag as a parameter, so both states are tested here:
 *  - demo ON: hidden routes are guarded to Home; any voice command (server catalogue or the phone's own parsers) for a
 *    hidden feature is blocked ("That isn't available in this demo."); the journey and the 4 tiles are untouched.
 *  - demo OFF (the full app): nothing is hidden, nothing is rewritten, nothing is blocked.
 * Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_FEATURES, DEMO_HIDDEN_ROUTES, DEMO_INTENT_FEATURE, DEMO_MODE, DEMO_SHOWN, DEMO_UNAVAILABLE_REPLY, demoBlockedFeature, demoBlocksCommand, demoGuardAction,
  demoHidden, demoRewriteCommand, demoVisibleCandidates, isDemoHiddenRoute,
} from '../../config/demo';
import { COMMAND_CATALOG } from '../commandCatalog.generated';
import { localCommand, matchCommand } from '../intentMatcher';
import { mifLocalCommand, parseMoneyQuery } from '../moneyVoice';
import { alertsLocalCommand, parseAlertsQuery } from '../alertsVoice';
import { leadsLocalCommand, parseLeadsQuery } from '../leadsVoice';
import { deliveryLocalCommand, deliveryTarget, parseDeliveryQuery } from '../deliveryVoice';
import { hiddenFeatureLocalCommand } from '../hiddenFeatures';
import { parseResponse } from '../sttClient';

const ON = true;
const OFF = false;

/** The journey, Home, Profile and the 4 tile screens: never hidden. */
const KEPT = ['DealerLogin', 'DealerOtp', 'Home', 'Profile', 'SearchMobile', 'Offer', 'OfferReveal', 'Asset', 'FaceKyc', 'Mandate', 'Esign', 'Docs', 'Disbursal',
  'Payouts', 'Portfolio', 'Cases', 'RcPendency',
  // v1.5.7-demo: the delivery video feature ("insta feature") is back.
  'DeliveryPhoto', 'DeliveryCreative', 'VideoPlayer',
  // v1.5.7-demo addendum: TA / INF is ON (Get working capital tile → TaInf).
  'TaInf',
  // v1.5.9-demo: the QR scan journey is back.
  'ScanQr',
  // v1.5.13-demo: Help & tutorials and its shorts feed are back.
  'Help', 'ShortsFeed'];
const HIDDEN = ['MoneyInFlight', 'UpgradeLeads', 'Alerts', 'AlertSettings', 'OfferVideo', 'MyCreatives', 'DealerBranding', 'FestiveVideos', 'FestiveCustomise', 'FestivePlayer', 'ComingSoon', 'QuickList', 'HelpSupport', 'PrivacyTerms'];

const nav = (route: string, intent = 'NAV', filter?: string) =>
  parseResponse({ transcript: 'x', confidence: 1, intent, score: 1, status: 'ok', action: { type: 'navigate', route, ...(filter ? { filter } : {}) } });
const catalogCmd = (intent: string) => ({ intent, action: (COMMAND_CATALOG.actions as Record<string, { type?: string; route?: string; filter?: string }>)[intent] });
/** The phone's own reading of a phrase, the same order as useVoiceCommand.handleText. */
function phoneReading(text: string, screen?: string) {
  const lq = parseLeadsQuery(text); if (lq) return leadsLocalCommand(text, lq);
  const dq = parseDeliveryQuery(text); const dt = dq ? deliveryTarget(dq, screen, true) : null; if (dt) return deliveryLocalCommand(text, dt);
  const aq = parseAlertsQuery(text); if (aq) return alertsLocalCommand(text, aq);
  const mq = parseMoneyQuery(text); if (mq) return mifLocalCommand(text, mq);
  return localCommand(text, matchCommand(text), 1);
}

test('the committed build is the demo build', () => {
  assert.equal(DEMO_MODE, true);
});

/* ---------------- Flag OFF: the full app is unchanged ---------------- */

test('flag off: nothing is hidden', () => {
  for (const f of DEMO_FEATURES) assert.equal(demoHidden(f, OFF), false, f);
  for (const r of [...KEPT, ...HIDDEN]) assert.equal(isDemoHiddenRoute(r, OFF), false, r);
});

test('flag off: the router guard returns every action unchanged', () => {
  for (const r of [...KEPT, ...HIDDEN]) {
    for (const type of ['NAVIGATE', 'PUSH', 'REPLACE']) {
      const a = { type, payload: { name: r, params: { at: 1 } } };
      assert.equal(demoGuardAction(a, OFF), a, `${type} ${r}`);
    }
  }
  const reset = { type: 'RESET', payload: { index: 0, routes: [{ name: 'MoneyInFlight' }] } };
  assert.equal(demoGuardAction(reset, OFF), reset);
});

test('flag off: no voice command is blocked or rewritten, no chip is dropped', () => {
  for (const intent of Object.keys(COMMAND_CATALOG.actions)) assert.equal(demoBlockedFeature(catalogCmd(intent), 'Home', OFF), null, intent);
  for (const intent of Object.keys(DEMO_INTENT_FEATURE)) assert.equal(demoBlocksCommand({ intent }, 'Home', OFF), false, intent);
  for (const r of HIDDEN) assert.equal(demoBlocksCommand(nav(r), 'Home', OFF), false, r);
  for (const t of ['money in flight dikhao', 'alerts dikhao', 'upgrade leads dikhao', 'meri videos dikhao', 'open trade advance', 'scan qr']) {
    assert.equal(demoBlocksCommand(phoneReading(t), 'Home', OFF), false, t);
  }
  // v1.5.13: "photo lo" makes a dv_shoot command only on the open delivery camera (Docs: none any more).
  const shoot = deliveryLocalCommand('photo lo', deliveryTarget(parseDeliveryQuery('photo lo')!, 'DeliveryPhoto')!);
  assert.equal(demoRewriteCommand(shoot, 'Docs', OFF), shoot);
  const chips = [{ intent: 'SHOW_ALERTS' }, { intent: 'OPEN_TA_INF' }, { intent: 'OPEN_PORTFOLIO' }];
  assert.deepEqual(demoVisibleCandidates(chips, 'Home', OFF), chips);
});

/* ---------------- Flag ON: demo ---------------- */

test('demo: exactly the non-journey routes are hidden; the journey and the 4 tile screens are kept', () => {
  for (const r of KEPT) assert.equal(isDemoHiddenRoute(r, ON), false, r);
  for (const r of HIDDEN) assert.equal(isDemoHiddenRoute(r, ON), true, r);
  assert.deepEqual([...DEMO_HIDDEN_ROUTES].sort(), [...HIDDEN].sort());
  for (const f of DEMO_FEATURES) assert.equal(demoHidden(f, ON), !DEMO_SHOWN.includes(f), f);
  assert.deepEqual([...DEMO_SHOWN], ['delivery', 'taInf', 'scanQr', 'help']);
  assert.equal(demoHidden('taInf', ON), false);
});

test('demo: the central guard sends every hidden route to Home and leaves kept routes alone', () => {
  for (const r of HIDDEN) {
    for (const type of ['NAVIGATE', 'PUSH', 'REPLACE', 'NAVIGATE_DEPRECATED', 'POP_TO', 'JUMP_TO']) {
      const out = demoGuardAction({ type, payload: { name: r, params: { lan: 'X' } } }, ON);
      assert.equal(out.type, 'NAVIGATE', `${type} ${r}`);
      assert.deepEqual(out.payload, { name: 'Home' }, `${type} ${r}`);
    }
  }
  for (const r of KEPT) {
    const a = { type: 'NAVIGATE', payload: { name: r } };
    assert.equal(demoGuardAction(a, ON), a, r);
  }
  const reset = demoGuardAction({ type: 'RESET', payload: { index: 1, routes: [{ name: 'Home' }, { name: 'Alerts' }] } }, ON);
  assert.deepEqual(reset.payload, { index: 0, routes: [{ name: 'Home' }] });
  const back = { type: 'GO_BACK' };
  assert.equal(demoGuardAction(back, ON), back);
});

test('demo: every catalogue intent that targets a hidden screen is blocked; journey and tile intents are not', () => {
  const actions = COMMAND_CATALOG.actions as Record<string, { type?: string; route?: string }>;
  for (const [intent, a] of Object.entries(actions)) {
    const hidden = (a.type === 'navigate' && HIDDEN.includes(a.route!)) || (intent in DEMO_INTENT_FEATURE && demoHidden(DEMO_INTENT_FEATURE[intent]!, ON));
    assert.equal(demoBlocksCommand(catalogCmd(intent), 'Home', ON), hidden, intent);
  }
  for (const intent of ['GO_HOME', 'OPEN_PAYOUTS', 'OPEN_PORTFOLIO', 'OPEN_CASES', 'SHOW_RC_PENDENCY', 'START_NEW_LOAN', 'SEARCH_MOBILE_NUMBER', 'START_FACE_KYC',
    'SETUP_UPI_MANDATE', 'START_ESIGN', 'UPLOAD_RC', 'TAKE_DELIVERY_PHOTO', 'SHOW_EMI', 'SET_LOAN_AMOUNT', 'ADVANCE', 'SHOW_PAYOUT_STATEMENT', 'SHOW_FILE_STATUS',
    'SHOW_TODAYS_APPROVALS', 'HELP', 'WHAT_CAN_I_SAY', 'EXPLAIN_SCREEN', 'OPEN_PROFILE']) {
    assert.equal(demoBlocksCommand(catalogCmd(intent), 'Home', ON), false, intent);
  }
});

test('demo: hidden phrases read on the phone are blocked (money in flight, alerts, leads, My creatives list)', () => {
  // v1.5.13-demo: 'open help' is no longer blocked (Help & tutorials is shown; see help1513.test.ts).
  for (const t of ['money in flight dikhao', 'open money in flight', 'paisa kahan atka hai', 'alerts dikhao', 'notification settings kholo', 'upgrade leads dikhao',
    'meri videos dikhao']) {
    const cmd = phoneReading(t);
    assert.ok(demoBlocksCommand(cmd, 'Home', ON), `${t} → ${cmd.intent} ${JSON.stringify(cmd.action)}`);
  }
  assert.equal(demoBlockedFeature(phoneReading('money in flight dikhao'), 'Home', ON), 'moneyInFlight');
  assert.equal(demoBlockedFeature(hiddenFeatureLocalCommand('festive video dikhao', 'festive'), 'Home', ON), 'creatives');
  // v1.5.7-demo: the delivery video screens are shown again; the My creatives list stays hidden.
  assert.equal(demoBlockedFeature(nav('DeliveryCreative', 'DELIVERY_CREATIVE'), 'Disbursal', ON), null);
  assert.equal(demoBlockedFeature(nav('MyCreatives', 'DELIVERY_CREATIVE'), 'Home', ON), 'creatives');
  assert.match(DEMO_UNAVAILABLE_REPLY, /isn't available in this demo/);
});

test('demo: journey and tile phrases still work', () => {
  for (const [t, screen] of [['payouts dikhao', 'Home'], ['open portfolio', 'Home'], ['go home', 'Payouts'], ['start new loan', 'Home'], ['start face kyc', 'FaceKyc'],
    ['rc pendency', 'Home'], ['open cases', 'Home']] as const) {
    const cmd = phoneReading(t, screen);
    assert.equal(demoBlocksCommand(cmd, screen, ON), false, `${t} → ${cmd.intent}`);
  }
  // "raise query" on Payouts is the payout query (kept), elsewhere it is Money in flight (hidden).
  assert.equal(demoBlocksCommand(catalogCmd('RAISE_QUERY'), 'Payouts', ON), false);
  assert.equal(demoBlocksCommand(catalogCmd('RAISE_QUERY'), 'Home', ON), true);
});

test('demo: delivery video voice works ("photo lo" on the open camera, "Ramesh ka video" plays, TAKE_DELIVERY_PHOTO kept)', () => {
  // v1.5.13: "photo lo" / "delivery photo lo" no longer open the camera from Docs / Home (the video flow is separate from
  // loan onboarding); they take the shot on the open delivery camera, not blocked, not rewritten.
  // v1.5.14: on Docs it opens the loan's document camera (Docs / delivery_photo → DocPhoto), never the video camera.
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('photo lo')!, 'Docs'), { route: 'Docs', filter: 'delivery_photo' });
  const docShot = deliveryLocalCommand('photo lo', deliveryTarget(parseDeliveryQuery('photo lo')!, 'Docs')!);
  assert.equal(demoBlocksCommand(docShot, 'Docs', ON), false);
  assert.equal(demoRewriteCommand(docShot, 'Docs', ON), docShot);
  assert.equal(deliveryTarget(parseDeliveryQuery('delivery photo lo')!, 'Home'), null);
  const shoot = deliveryLocalCommand('photo lo', deliveryTarget(parseDeliveryQuery('photo lo')!, 'DeliveryPhoto')!);
  assert.equal(shoot.action.type === 'navigate' && shoot.action.route, 'DeliveryPhoto');
  assert.equal(demoRewriteCommand(shoot, 'DeliveryPhoto', ON), shoot);
  assert.equal(demoBlocksCommand(shoot, 'DeliveryPhoto', ON), false);
  const ramesh = phoneReading('Ramesh ka video');
  assert.equal(demoBlocksCommand(ramesh, 'Home', ON), false, `${ramesh.intent} ${JSON.stringify(ramesh.action)}`);
  for (const intent of ['TAKE_DELIVERY_PHOTO', 'DELIVERY_CREATIVE']) assert.equal(demoBlocksCommand(catalogCmd(intent), 'Docs', ON), false, intent);
});

test('demo: did-you-mean chips never advertise a hidden feature', () => {
  const chips = [{ intent: 'SHOW_ALERTS' }, { intent: 'OPEN_TA_INF' }, { intent: 'OPEN_PORTFOLIO' }, { intent: 'SHOW_MONEY_IN_FLIGHT' }, { intent: 'OPEN_PAYOUTS' }, { intent: 'START_QR_JOURNEY' }];
  // v1.5.9-demo: START_QR_JOURNEY is a shown feature again.
  assert.deepEqual(demoVisibleCandidates(chips, 'Home', ON).map((c) => c.intent), ['OPEN_TA_INF', 'OPEN_PORTFOLIO', 'OPEN_PAYOUTS', 'START_QR_JOURNEY']);
});

test('demo v1.5.7 addendum: TA / INF is ON (route kept, TA voice intents and phrases go through)', () => {
  assert.equal(isDemoHiddenRoute('TaInf', ON), false);
  assert.equal(demoGuardAction({ type: 'NAVIGATE', payload: { name: 'TaInf' } }, ON).payload.name, 'TaInf');
  for (const intent of ['OPEN_TA_INF', 'TA_REPAY', 'ENHANCE_TA_LIMIT', 'SET_DRAWDOWN_AMOUNT', 'SHOW_INVOICES_TO_CLAIM']) {
    if (intent in (COMMAND_CATALOG.actions as object) || intent in DEMO_INTENT_FEATURE) assert.equal(demoBlocksCommand(catalogCmd(intent), 'Home', ON), false, intent);
  }
  assert.equal(demoBlocksCommand(nav('TaInf', 'OPEN_TA_INF'), 'Home', ON), false);
  for (const t of ['open trade advance', 'working capital chahiye']) {
    const cmd = phoneReading(t);
    assert.equal(demoBlocksCommand(cmd, 'Home', ON), false, `${t} → ${cmd.intent} ${JSON.stringify(cmd.action)}`);
  }
});
