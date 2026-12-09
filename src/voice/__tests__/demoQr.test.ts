/**
 * v1.5.9-demo — the QR scan journey is back in the demo, and the delivery video (Instagram / Share / Download) is
 * reachable after a QR journey and after a Search-by-mobile journey, for all four demo dealers.
 *
 * Covers: scanQr shown (route, guard, FAB gate, SCAN_QR / START_QR_JOURNEY, "scan qr"); the demo QR resolves per dealer
 * (customer, product, default vehicle, EMI under the UPI cap, NTB-style: no KYC / mandate waiver); the QR consent and the
 * Search-by-mobile consent default (demo only); the full delivery path gate for every dealer; nothing else un-hidden;
 * flag off = the full app (QR journey: no consent, no CTA; unticked box; no per-dealer QR customer).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_FEATURES, DEMO_HIDDEN_ROUTES, DEMO_HIDE_SCAN_QR, DEMO_SHOWN, demoBlockedFeature, demoBlocksCommand, demoCameraFallback, demoDeliveryConsentDefault,
  demoGuardAction, demoHidden, demoTreatsQrAsConsented, homeScanQrEntry, isDemoHiddenRoute,
} from '../../config/demo';
import { DEMO_DEALERS, demoQrCustomerFor, demoSession, demoJourneyCustomer, type DemoDealerKey } from '../../config/demoDealers';
import { catalogueFor, PRODUCTS } from '../../config/products';
import { DEMO_MODE, UPI_MANDATE_EMI_CAP } from '../../config/phases';
import { dealerMasterFor } from '../../services/dealer';
import { demoQrOffer, mockOffer, resolveOfferFromQr, verifyConsentAndFetchOffer } from '../../services/offers';
import { performEkyc25 } from '../../services/ekyc';
import {
  afterCapture, buildConsentRecord, checkGate, consentActive, DEFAULT_NAME_LEVEL, DEFAULT_SLOTS, disbursalCard, finishRender, makeCreative,
  qrDeliveryState, seedDemoDeliveryState, withConsent, withFile, withPhoto, withPostingAck, type DeliveryState,
} from '../../services/deliveryCreatives';
import { emi, maxLoan } from '../../utils/finance';
import { COMMAND_CATALOG } from '../commandCatalog.generated';
import { withDemoConsent } from '../../services/deliveryEntry';
import { localCommand, matchCommand } from '../intentMatcher';

const ON = true;
const OFF = false;
const LOAN = mockOffer('twoWheeler').loanApplicationNumber; // the journey's loan id (mock)
const AT = '2026-12-09T10:30:00+05:30';
const said = (t: string) => localCommand(t, matchCommand(t), 1);
const catalogCmd = (intent: string) => ({ intent, action: (COMMAND_CATALOG.actions as Record<string, { type?: string; route?: string; filter?: string }>)[intent] });
const oemOf = (mobile: string) => { const p = dealerMasterFor(mobile, ON).profile; return p.type !== 'multiBrand' ? p.oem : undefined; };

/* ---------------- 1. Scan QR is shown in the demo ---------------- */

test('demo v1.5.9: scanQr is shown — route registered, guard lets it through, FAB gate open', () => {
  assert.ok(DEMO_SHOWN.includes('scanQr'));
  assert.equal(demoHidden('scanQr', ON), false);
  assert.equal(DEMO_HIDE_SCAN_QR, false); // Home FAB, "or tap Scan QR below", Cases / Payouts / Disbursal QR links
  assert.equal(isDemoHiddenRoute('ScanQr', ON), false);
  assert.ok(!DEMO_HIDDEN_ROUTES.includes('ScanQr'));
  for (const type of ['NAVIGATE', 'PUSH', 'REPLACE']) {
    const a = { type, payload: { name: 'ScanQr' } };
    assert.equal(demoGuardAction(a, ON), a, type);
  }
});

test('demo v1.5.10: Home shows the circular Scan QR FAB (glass look) for every demo dealer; the hero QR button is dropped', () => {
  // The gate is dealer-independent: one Home for 1111 / 2222 / 3333 / 4444.
  assert.deepEqual(homeScanQrEntry(ON), { fab: true, glass: true, inHero: false });
  assert.deepEqual(DEMO_DEALERS.map((d) => d.suffix).sort(), ['1111', '2222', '3333', '4444']);
});

test('flag off v1.5.10: Home keeps the full-app Scan QR FAB (solid maroon disc + gold ring), no glass, no hero button', () => {
  assert.equal(demoHidden('scanQr', OFF), false);
  assert.deepEqual(homeScanQrEntry(OFF), { fab: true, glass: false, inHero: false });
});

test('demo v1.5.9: voice SCAN_QR / START_QR_JOURNEY and "scan qr" are allowed', () => {
  for (const intent of ['SCAN_QR', 'START_QR_JOURNEY']) {
    assert.equal(demoBlocksCommand({ intent }, 'Home', ON), false, intent);
    if (intent in (COMMAND_CATALOG.actions as object)) assert.equal(demoBlocksCommand(catalogCmd(intent), 'Home', ON), false, `${intent} (catalogue)`);
  }
  assert.equal(demoBlocksCommand({ intent: 'NAV', action: { type: 'navigate', route: 'ScanQr' } }, 'Home', ON), false);
  const cmd = said('scan qr');
  assert.equal(demoBlockedFeature(cmd, 'Home', ON), null, `${cmd.intent} ${JSON.stringify(cmd.action)}`);
});

test('demo v1.5.9 / v1.5.13: nothing else is newly shown (only delivery, TA / INF, Scan QR and, v1.5.13, Help)', () => {
  assert.deepEqual([...DEMO_SHOWN], ['delivery', 'taInf', 'scanQr', 'help']);
  for (const f of ['creatives', 'festive', 'upgradeLeads', 'moneyInFlight', 'alerts', 'branding', 'quickList', 'connectedAccounts', 'homeExtras', 'proactiveZippy'] as const) {
    assert.equal(demoHidden(f, ON), true, f);
  }
  assert.equal(DEMO_FEATURES.filter((f) => !demoHidden(f, ON)).length, 4);
  for (const r of ['MyCreatives', 'QuickList', 'Alerts', 'MoneyInFlight', 'FestiveVideos']) assert.equal(isDemoHiddenRoute(r, ON), true, r);
});

/* ---------------- 2. The demo QR resolves per dealer ---------------- */

const EXPECTED: Record<DemoDealerKey, { name: string; product: string; brand: string; model: string }> = {
  honda: { name: 'Elisha', product: 'twoWheeler', brand: 'Honda', model: 'Activa 6G' },
  tw: { name: 'Ramesh Kulkarni', product: 'twoWheeler', brand: 'Hero MotoCorp', model: 'Splendor+' },
  car: { name: 'Priya Deshmukh', product: 'car', brand: 'Maruti Suzuki', model: 'Swift' },
  cv: { name: 'Manoj Verma', product: 'cv', brand: 'Tata Motors', model: 'Ace Gold' },
};

test('demo v1.5.9: the demo QR resolves each dealer to ITS OWN customer, product and default vehicle', () => {
  for (const d of DEMO_DEALERS) {
    const want = EXPECTED[d.key];
    const c = demoQrCustomerFor(d)!;
    const o = demoQrOffer('MOCK_SIGNED_TOKEN', d, ON)!;
    assert.equal(c.name, want.name, d.key);
    assert.equal(o.customerName, want.name, d.key);
    assert.equal(o.product, want.product, d.key);
    assert.equal(o.product, d.product, d.key);
    assert.equal(o.condition, 'new', d.key);
    const asset = catalogueFor(o.product, 'new', oemOf(d.mobile), ON)[0]!;
    assert.equal(asset.brand, want.brand, d.key);
    assert.equal(asset.model, want.model, d.key);
    assert.equal(c.vehicle, `${asset.brand} ${asset.model} ${asset.variant}`, d.key);
    // EMI under the ₹15,000 UPI AutoPay cap → every dealer reaches disbursal.
    const loan = maxLoan(o.product, o.amount, asset.onRoadPrice);
    const e = emi(loan, PRODUCTS[o.product].annualRate, PRODUCTS[o.product].defaultTenure);
    assert.ok(loan >= PRODUCTS[o.product].minLoan && e <= UPI_MANDATE_EMI_CAP, `${d.key} loan ${loan} EMI ${Math.round(e)}`);
    // NTB-style path: no KYC / mandate on file → Face KYC and the UPI mandate are part of the QR journey.
    assert.equal(o.waivers?.kycOnFile, undefined, d.key);
    assert.equal(o.waivers?.mandateOnFile, undefined, d.key);
  }
});

test('demo v1.5.9: Honda QR customer is Elisha with the Honda Activa 6G (Honda-only shelf)', () => {
  const honda = DEMO_DEALERS.find((d) => d.key === 'honda')!;
  const c = demoQrCustomerFor(honda)!;
  assert.equal(c.name, 'Elisha');
  assert.match(c.vehicle, /^Honda Activa 6G/);
  assert.match(c.addressLine, /Bengaluru/);
  const shelf = catalogueFor('twoWheeler', 'new', oemOf(honda.mobile), ON);
  assert.ok(shelf.every((a) => a.brand === 'Honda'));
});

test('demo v1.5.9: ETB waiver QRs keep working (a QR carrying …7777 skips KYC and mandate)', () => {
  const d = DEMO_DEALERS[0]!;
  const o = demoQrOffer('upi://offer?m=9912347777', d, ON)!;
  assert.ok(o.waivers?.kycOnFile && o.waivers?.mandateOnFile);
  assert.equal(o.customerName, demoQrCustomerFor(d)!.name);
});

test('demo v1.5.9: resolveOfferFromQr (any QR) → the signed-in dealer\'s QR customer; e-KYC returns that customer; Search by mobile clears it', async () => {
  // Uses the committed flag (no flag parameter on the async services): with DEMO_MODE false it checks the full app.
  for (const d of DEMO_DEALERS) {
    demoSession.set(d.mobile);
    const qrName = DEMO_MODE ? EXPECTED[d.key].name : 'Rahul Sharma';
    const r = await resolveOfferFromQr('ANY-QR-THE-PRESENTER-SCANS', d.product);
    assert.ok(r.ok);
    assert.equal(r.ok && r.data.customerName, qrName, d.key);
    const k = await performEkyc25({ pidBlock: 'x', livenessScore: 1, wadh: 'w' }, true);
    assert.equal(k.ok && k.data.name, qrName, d.key);
    assert.equal(demoJourneyCustomer()?.name ?? 'Rahul Sharma', qrName, d.key);
    // Search by mobile afterwards: v1.5.8 customers (Honda: Elisha, others: the mock customer).
    const s = await verifyConsentAndFetchOffer('9912345677', '123456', d.product);
    assert.ok(s.ok && s.data);
    assert.equal(s.ok && s.data?.customerName, DEMO_MODE && d.key === 'honda' ? 'Elisha' : 'Rahul Sharma', d.key);
    assert.equal(demoSession.qrCustomer, null);
  }
  demoSession.set(null);
});

test('flag off: no per-dealer QR offer (full app mock offer)', () => {
  for (const d of DEMO_DEALERS) assert.equal(demoQrOffer('MOCK_SIGNED_TOKEN', d, OFF), null, d.key);
  assert.equal(demoQrOffer('MOCK_SIGNED_TOKEN', null, ON), null);
});

/* ---------------- 3. Delivery video after a QR journey / a Search-by-mobile journey ---------------- */

/** The QR journey's loan through DeliveryPhoto → DeliveryCreative → player, as the screens do it. */
function deliveryPath(d: (typeof DEMO_DEALERS)[number], start: (s: DeliveryState) => DeliveryState) {
  let s = start(seedDemoDeliveryState(d, d.name));
  const card = disbursalCard(s, LOAN);
  const asset = catalogueFor(d.product, 'new', oemOf(d.mobile), ON)[0]!;
  s = withFile(s, { loanId: LOAN, applicant: { name: EXPECTED[d.key].name, kind: 'individual' }, vehicle: { make: asset.brand, model: asset.model, condition: 'new' }, source: 'qr', category: d.product });
  s = withPhoto(s, LOAN, { uri: 'file:///demo.jpg', width: 4000, height: 3000, capturedAt: AT, place: d.branch, distanceM: 40, accuracyM: 8, hash: `ph-${d.key}-qr` });
  const after = afterCapture(s, LOAN);
  const made = makeCreative(s, { loanId: LOAN, format: 'video', nameLevel: DEFAULT_NAME_LEVEL, slots: DEFAULT_SLOTS, at: AT });
  s = finishRender(made.state, made.creative.id, AT);
  const ready = disbursalCard(s, LOAN);
  const acked = withPostingAck(s, AT);
  const creative = acked.creatives.find((c) => c.id === made.creative.id)!;
  const gates = (['post', 'share', 'download'] as const).map((action) => checkGate(acked, { action, loanId: LOAN, format: 'video', nameLevel: creative.nameLevel, creative }));
  return { card, after, render: made.gate, ready, gates };
}

// v1.5.13: no loan screen shows disbursalCard any more (Disbursal has no video CTA / card). These tests keep checking the
// delivery STATE a journey leaves behind, which the separate video doors (Home card / Profile row / voice) pick up.
test('demo v1.5.9: after a QR journey every dealer\'s loan can go photo → video → Instagram / Share / Download', () => {
  assert.equal(demoTreatsQrAsConsented(ON), true);
  for (const d of DEMO_DEALERS) {
    const p = deliveryPath(d, (s) => qrDeliveryState(s, LOAN, demoTreatsQrAsConsented(ON), AT));
    assert.equal(p.card?.action, 'photo', `${d.key} first video step`);
    assert.match(p.card!.title, /^Make .*delivery video$/, d.key);
    assert.deepEqual(p.after, { kind: 'review' }, d.key);
    assert.deepEqual(p.render, { ok: true }, d.key);
    assert.equal(p.ready?.tone, 'success', d.key);
    for (const g of p.gates) assert.deepEqual(g, { ok: true }, d.key);
  }
});

test('demo v1.5.9: the QR consent is "agreed", first name / initial only, recorded against the loan', () => {
  const d = DEMO_DEALERS[3]!;
  const s = qrDeliveryState(seedDemoDeliveryState(d, d.name), LOAN, true, AT);
  const c = s.consents[LOAN]!;
  assert.ok(consentActive(c));
  assert.equal(c.choice, 'agreed');
  assert.equal(c.scope.nameLevel, 'initial');
  assert.ok(c.scope.formats.includes('video'));
});

test('v1.5.13: after a Search-by-mobile journey (no photo / video box at the OTP → no consent recorded) the separate door still reaches the video', () => {
  // Was: "box ticked by default in the demo" recorded an agreed consent at the OTP. The box is gone (demo and full app);
  // the separate door records the demo consent itself (withDemoConsent / ensureDemoDeliveryConsent).
  for (const d of DEMO_DEALERS) {
    const none = seedDemoDeliveryState(d, d.name);
    assert.equal(none.consents[LOAN], undefined, `${d.key}: nothing recorded at the OTP`);
    const p = deliveryPath(d, (s) => withDemoConsent(s, LOAN, AT));
    assert.equal(p.card?.action, 'photo', d.key);
    for (const g of p.gates) assert.deepEqual(g, { ok: true }, d.key);
  }
});

test('flag off: a QR journey has no consent (no CTA, warning card), the OTP box starts unticked, no camera fallback', () => {
  assert.equal(demoTreatsQrAsConsented(OFF), false);
  assert.equal(demoDeliveryConsentDefault(OFF), false);
  assert.equal(demoCameraFallback(OFF), false);
  for (const d of DEMO_DEALERS) {
    const seeded = seedDemoDeliveryState(d, d.name);
    const withOld = withConsent(seeded, buildConsentRecord({ loanId: LOAN, dealerId: seeded.dealer.dealerId, otpTxnId: 'CNS-1', agreed: true, fullName: false, at: AT }));
    const s = qrDeliveryState(withOld, LOAN, demoTreatsQrAsConsented(OFF), AT);
    assert.equal(s.consents[LOAN], undefined, d.key);
    const card = disbursalCard(s, LOAN);
    assert.equal(card?.tone, 'warning', d.key);
    assert.equal(card?.action, undefined, d.key);
  }
  // Nothing to strip → the very same state object (v1.5.8 behaviour).
  const s0 = seedDemoDeliveryState(DEMO_DEALERS[0]!, 'x');
  assert.equal(qrDeliveryState(s0, LOAN, false, AT), s0);
});

test('demo v1.5.9: the delivery fix does not open hidden features (My creatives, Home extras, connected accounts stay hidden)', () => {
  for (const f of ['creatives', 'homeExtras', 'connectedAccounts'] as const) assert.equal(demoHidden(f, ON), true, f);
  assert.equal(isDemoHiddenRoute('MyCreatives', ON), true);
  for (const r of ['DeliveryPhoto', 'DeliveryCreative', 'VideoPlayer']) assert.equal(isDemoHiddenRoute(r, ON), false, r);
});
