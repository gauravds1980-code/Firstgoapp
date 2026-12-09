/**
 * v1.5.12-demo — the delivery video door (Home card, Profile row, voice; v1.5.13: no longer Disbursal). Pure Node.
 *  - gate: demoDeliveryEntry(true) all on; (false) all off (full app unchanged).
 *  - resolver: every demo dealer → a valid loan + step with NO loan done; the consent gate never blocks the target.
 *  - newest pending journey loan first; a declined / missing consent is made active (demo consent).
 *  - voice: "delivery video" / "make delivery video" / "instagram video" → Home dv_entry (demo only); never a hidden route.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoBlocksCommand, demoDeliveryEntry, DEMO_DELIVERY_ENTRY, isDemoHiddenRoute } from '../../config/demo';
import { DEMO_MODE } from '../../config/phases';
import { DEMO_DEALERS } from '../../config/demoDealers';
import {
  afterCapture, buildConsentRecord, checkGate, consentActive, seedDemoDeliveryState, withConsent, withFile, withPhoto, type DeliveryState,
} from '../../services/deliveryCreatives';
import { DELIVERY_CARD_TITLE, deliveryEntryRoute, resolveDeliveryEntry, withDemoConsent } from '../../services/deliveryEntry';
import { deliveryTarget, parseDeliveryQuery } from '../../voice/deliveryVoice';

const AT = '2026-12-09T10:00:00+05:30';
const EXPECT: Record<string, { loan: string; name: string }> = {
  honda: { loan: 'TW-284392', name: 'Elisha' }, tw: { loan: 'TW-184392', name: 'Ramesh' },
  car: { loan: 'CR-20417', name: 'Priya' }, cv: { loan: 'CV-30218', name: 'Manoj' },
};

test('gate: demo → every delivery door on; flag off → all off', () => {
  for (const v of Object.values(demoDeliveryEntry(true))) assert.equal(v, true);
  for (const v of Object.values(demoDeliveryEntry(false))) assert.equal(v, false);
  assert.equal(DEMO_DELIVERY_ENTRY.homeCard, DEMO_MODE);
});

test('every demo dealer (no loan done) → its seeded customer, a valid loan and step, gate never blocked', () => {
  assert.equal(DEMO_DEALERS.length, 4);
  for (const d of DEMO_DEALERS) {
    const s = seedDemoDeliveryState(d);
    const e = resolveDeliveryEntry(s);
    assert.ok(e, d.key);
    assert.equal(e.loanId, EXPECT[d.key]!.loan, d.key);
    assert.equal(e.name, EXPECT[d.key]!.name, d.key);
    assert.equal(e.step, 'player', d.key);
    assert.ok(e.ready && e.creativeId, d.key);
    assert.equal(e.title, `${EXPECT[d.key]!.name}'s delivery video is ready`);
    assert.equal(e.needsConsent, false);
    assert.ok(s.files[e.loanId]);
    assert.ok(consentActive(s.consents[e.loanId]));
    assert.ok(checkGate(s, { action: 'render', loanId: e.loanId, format: 'video', nameLevel: 'initial' }).ok, d.key);
    assert.equal(afterCapture(s, e.loanId).kind, 'review');
    const r = deliveryEntryRoute(e, 1);
    assert.equal(r.route, 'VideoPlayer');
    assert.equal(r.params.id, e.creativeId);
    assert.ok(!isDemoHiddenRoute(r.route, true));
  }
});

test('no video yet → photo step (no photo) / creative step (photo); "Make a delivery video" title', () => {
  for (const d of DEMO_DEALERS) {
    const s0 = seedDemoDeliveryState(d);
    const s = { ...s0, creatives: [] } as DeliveryState;
    const e = resolveDeliveryEntry(s)!;
    assert.equal(e.step, 'creative'); // seeded file has a photo on record
    assert.equal(e.title, DELIVERY_CARD_TITLE);
    assert.equal(deliveryEntryRoute(e, 1).route, 'DeliveryCreative');
    const noPhoto = { ...s, files: { [e.loanId]: { ...s.files[e.loanId]!, photo: undefined } } } as DeliveryState;
    const e2 = resolveDeliveryEntry(noPhoto)!;
    assert.equal(e2.step, 'photo');
    assert.equal(deliveryEntryRoute(e2, 1).route, 'DeliveryPhoto');
  }
});

test('a disbursed journey loan waiting for its video comes first (newest)', () => {
  const d = DEMO_DEALERS.find((x) => x.key === 'honda')!;
  let s = seedDemoDeliveryState(d);
  s = withFile(s, { loanId: '90039765432', applicant: { name: 'Elisha', kind: 'individual' }, vehicle: { make: 'Honda', model: 'Activa 6G', condition: 'new' }, source: 'qr' });
  s = withConsent(s, buildConsentRecord({ loanId: '90039765432', otpTxnId: 'QR-DEMO', agreed: true, fullName: false, dealerId: s.dealer.dealerId, at: AT }));
  const e = resolveDeliveryEntry(s, '90039765432')!;
  assert.equal(e.loanId, '90039765432');
  assert.equal(e.step, 'photo');
  // after the live photo the gate lets it through
  const s2 = withPhoto(s, '90039765432', { width: 4000, height: 3000, capturedAt: AT, place: 'x', hash: 'ph-new' });
  assert.equal(afterCapture(s2, '90039765432').kind, 'review');
});

test('declined / missing consent → demo consent makes the target pass the gate (the Home card / Profile row target always works)', () => {
  const d = DEMO_DEALERS[0]!;
  let s = seedDemoDeliveryState(d);
  const loan = '90039765432';
  s = withFile(s, { loanId: loan, applicant: { name: 'Test User', kind: 'individual' }, vehicle: { make: 'Honda', model: 'Activa 6G', condition: 'new' }, source: 'otp' });
  s = withPhoto(s, loan, { width: 4000, height: 3000, capturedAt: AT, place: 'x', hash: 'ph-dec' });
  s = withConsent(s, buildConsentRecord({ loanId: loan, otpTxnId: 'x', agreed: false, fullName: false, dealerId: s.dealer.dealerId, at: AT }));
  assert.equal(afterCapture(s, loan).kind, 'loanFileOnly');
  const ok = withDemoConsent(s, loan, AT);
  assert.ok(consentActive(ok.consents[loan]));
  assert.equal(afterCapture(ok, loan).kind, 'review');
  assert.equal(withDemoConsent(ok, loan, AT), ok); // already active → unchanged
});

test('voice: delivery video / make delivery video / instagram video → Home dv_entry in the demo, not blocked; off → not parsed', () => {
  for (const t of ['delivery video', 'make delivery video', 'instagram video', 'insta reel', 'delivery video banao']) {
    const q = parseDeliveryQuery(t, true);
    assert.ok(q, t);
    const tg = deliveryTarget(q, 'Home', true, true);
    assert.deepEqual(tg, { route: 'Home', filter: 'dv_entry' }, t);
    assert.equal(demoBlocksCommand({ intent: 'DELIVERY_CREATIVE', action: { type: 'navigate', route: 'Home', filter: 'dv_entry' } }, 'Home', true), false);
    assert.equal(parseDeliveryQuery(t, false), null, t);
  }
  // "meri videos dikhao" keeps its meaning (My creatives, blocked in the demo by demoBlocksCommand)
  assert.equal(parseDeliveryQuery('meri videos dikhao', true)!.kind, 'myCreatives');
  // existing phrases keep their meaning
  assert.equal(parseDeliveryQuery('post karo', true)!.kind, 'post');
  assert.equal(parseDeliveryQuery('photo lo', true)!.kind, 'shoot');
});
