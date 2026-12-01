/**
 * v1.5.0 Feature 12 Delivery celebration videos — pure rules: the DV-1 consent record (never the OTP), name levels from
 * the loan file, brand scope (new = authorised mark, used = stock text), the consent gate for render / post / share /
 * download, withdrawal, print sizes, the Instagram caption's locked lines, Home and Disbursal cards, mock data per login.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  actOnCreative, afterCapture, buildConsentRecord, checkGate, consentText, consentTextHinglish, creativesHome, creativeTitle, disbursalCard,
  displayName, filterCreatives, findCreativeForName, finishRender, GENERAL_LINE, headline, instagramCaption, makeCreative, nameLevelAllowed,
  nameOptions, oemFor, otpTxnHash, paperAvailability, pendingDeliveryVideos, readyAlertTitle, sanitiseSpokenName, seedDeliveryState, statusCounts, voiceOver,
  withConsent, withFile, withPhoto, withPostingAck, withdrawConsent, DEFAULT_SLOTS, type DeliveryState,
} from '../deliveryCreatives';

const AT = '2026-11-28T16:20:00+05:30';
const ramesh = { name: 'Ramesh Kulkarni', kind: 'individual' as const };
const s1111 = () => seedDeliveryState('9876501111');

test('consent record: agreed / declined, scope, version, and no OTP anywhere', () => {
  const otp = '123456';
  const r = buildConsentRecord({ loanId: 'L1', dealerId: 'DLR-PUN-0918', otpTxnId: 'CNS-abc', agreed: true, fullName: false, at: AT });
  assert.equal(r.consentId, 'DELIVERY_MEDIA');
  assert.equal(r.textVersion, 'DV-1');
  assert.equal(r.choice, 'agreed');
  assert.deepEqual(r.scope, { photo: true, nameLevel: 'initial', formats: ['video', 'banner', 'print'] });
  assert.equal(r.otpTxnHash, otpTxnHash('CNS-abc'));
  assert.notEqual(r.otpTxnHash, 'CNS-abc');
  assert.ok(!JSON.stringify(r).includes(otp));
  const d = buildConsentRecord({ loanId: 'L1', dealerId: 'D', otpTxnId: 'CNS-abc', agreed: false, fullName: true, at: AT });
  assert.equal(d.choice, 'declined');
  assert.equal(d.scope.nameLevel, 'initial', 'full name counts only with the main box');
  assert.deepEqual(d.scope.formats, []);
});

test('consent text names the dealer, the maker and the bank, and says the loan is not affected', () => {
  const t = consentText('Shree Auto Mall');
  for (const w of ['Shree Auto Mall', 'IDFC FIRST Bank', 'vehicle maker', 'printed poster', 'loan is not affected']) assert.ok(t.includes(w), w);
  assert.ok(consentTextHinglish('Shree Auto Mall').includes('Shree Auto Mall'));
});

test('names come from the loan file: initial default, titles dropped, one name, business = no name', () => {
  assert.equal(displayName(ramesh, 'initial'), 'Ramesh K.');
  assert.equal(displayName(ramesh, 'first'), 'Ramesh');
  assert.equal(displayName(ramesh, 'full'), 'Ramesh Kulkarni');
  assert.equal(displayName({ name: 'Smt. Sunita Patil', kind: 'individual' }, 'initial'), 'Sunita P.');
  assert.equal(displayName({ name: 'Ramesh', kind: 'individual' }, 'initial'), 'Ramesh');
  assert.equal(displayName({ name: 'Sharma Logistics', kind: 'business' }, 'initial'), null);
  assert.equal(displayName({ name: 'रमेश कुलकर्णी', kind: 'individual' }, 'initial'), null);
  assert.equal(displayName({ name: 'Abcdefghijklmnopqrstuvwxyz Rao', kind: 'individual' }, 'first')!.length, 20);
  assert.equal(headline(null, { make: 'Tata Motors', model: 'Ace', condition: 'new' }).includes('Tata Ace'), true);
  assert.equal(sanitiseSpokenName('Ra-mesh 123!'), 'Ramesh ');
});

test('full name only when the consent covers it', () => {
  const s = s1111();
  const c = s.consents['TW-184392'];
  assert.equal(nameLevelAllowed('initial', c), true);
  assert.equal(nameLevelAllowed('full', c), false);
  assert.equal(nameOptions(ramesh, c)[2]!.locked, true);
  assert.equal(nameOptions(ramesh, c)[2]!.caption, 'Customer did not allow');
  const priya = seedDeliveryState('9876502222').consents['CR-20417'];
  assert.equal(nameLevelAllowed('full', priya), true);
  assert.equal(checkGate(s, { action: 'render', loanId: 'TW-184392', format: 'video', nameLevel: 'full' }).ok, false);
});

test('brand scope: authorised mark, unauthorised blocked, used = stock text', () => {
  const d = { authorisedBrands: ['Hero MotoCorp'], stockBrands: ['Honda'] };
  assert.deepEqual(oemFor({ make: 'Hero MotoCorp', model: 'Splendor+', condition: 'new' }, d), { kind: 'mark', label: 'HERO', brand: 'Hero MotoCorp' });
  assert.deepEqual(oemFor({ make: 'Honda', model: 'Shine', condition: 'new' }, d), { kind: 'blocked', reason: 'BRAND_NOT_AUTHORISED' });
  assert.deepEqual(oemFor({ make: 'Honda', model: 'Activa 110', condition: 'used', year: 2022 }, d), { kind: 'text', label: 'Honda', brand: 'Honda' });
  assert.deepEqual(oemFor({ make: 'Bajaj', model: 'Pulsar', condition: 'used' }, d), { kind: 'blocked', reason: 'BRAND_NOT_IN_STOCK' });
});

test('gate: no consent means no render; a Blocked row holds no photo use', () => {
  const s = s1111();
  const g = checkGate(s, { action: 'render', loanId: 'CR-20409', format: 'video', nameLevel: 'initial' });
  assert.deepEqual(g, { ok: false, reason: 'NO_CONSENT' });
  const r = makeCreative(s, { loanId: 'CR-20409', format: 'video', nameLevel: 'initial', slots: DEFAULT_SLOTS, at: AT });
  assert.equal(r.creative.status, 'blocked');
  assert.equal(r.creative.blocked, 'NO_CONSENT');
  assert.equal(r.state.ledger.length, s.ledger.length, 'no render ledger row');
  assert.deepEqual(afterCapture(s, 'CR-20409'), { kind: 'loanFileOnly', reason: 'NO_CONSENT' });
});

test('gate: dealer name missing stops the render', () => {
  const s = s1111();
  const noName: DeliveryState = { ...s, dealer: { ...s.dealer, name: ' ' } };
  assert.deepEqual(checkGate(noName, { action: 'render', loanId: 'TW-184392', format: 'video', nameLevel: 'initial' }), { ok: false, reason: 'DEALER_NAME_MISSING' });
});

test('render → ready → post / share / download write ledger rows against the consent; ack required', () => {
  let s = s1111();
  const r = makeCreative(s, { loanId: 'TW-184392', format: 'banner', nameLevel: 'initial', slots: DEFAULT_SLOTS, at: AT });
  assert.equal(r.gate.ok, true);
  assert.equal(r.creative.status, 'rendering');
  s = finishRender(r.state, r.creative.id, AT);
  assert.equal(s.creatives.find((c) => c.id === r.creative.id)!.status, 'ready');
  const noAck = actOnCreative(s, { id: r.creative.id, action: 'share', at: AT });
  assert.deepEqual(noAck.gate, { ok: false, reason: 'NO_ACK' });
  s = withPostingAck(s, AT);
  for (const action of ['share', 'download', 'print', 'post'] as const) {
    const a = actOnCreative(s, { id: r.creative.id, action, at: AT });
    assert.equal(a.gate.ok, true, action);
    assert.equal(a.state.ledger[0]!.action, action);
    assert.equal(a.state.ledger[0]!.consentId, 'DELIVERY_MEDIA:TW-184392');
    s = a.state;
  }
  assert.equal(s.creatives.find((c) => c.id === r.creative.id)!.status, 'posted');
});

test('the same photo on another loan is refused for video use', () => {
  let s = s1111();
  s = withFile(s, { loanId: 'TW-9', applicant: ramesh, vehicle: { make: 'Hero MotoCorp', model: 'Glamour', condition: 'new' }, source: 'otp' });
  s = withConsent(s, buildConsentRecord({ loanId: 'TW-9', dealerId: s.dealer.dealerId, otpTxnId: 'x', agreed: true, fullName: false, at: AT }));
  s = withPhoto(s, 'TW-9', { ...s.files['TW-184392']!.photo! });
  assert.deepEqual(checkGate(s, { action: 'render', loanId: 'TW-9', format: 'video', nameLevel: 'initial' }), { ok: false, reason: 'DUPLICATE_PHOTO' });
});

test('withdrawal blocks every creative, deletes files and the photo copy, and alerts about posters', () => {
  const s = withdrawConsent(s1111(), 'TW-184392', AT);
  const c = s.creatives.find((x) => x.loanId === 'TW-184392')!;
  assert.equal(c.status, 'blocked');
  assert.equal(c.blocked, 'CONSENT_WITHDRAWN');
  assert.equal(c.filesDeleted, true);
  assert.equal(s.files['TW-184392']!.photo!.uri, undefined);
  assert.equal(s.consents['TW-184392']!.status, 'withdrawn');
  assert.match(s.alerts[0]!.title, /Ramesh K\. withdrew consent.*remove any posts and any posters/);
  assert.equal(actOnCreative(withPostingAck(s, AT), { id: c.id, action: 'share', at: AT }).gate.ok, false);
  assert.equal(disbursalCard(s, 'TW-184392')!.tone, 'warning');
});

test('print sizes: a 12 MP photo covers A5 to A3, 18 × 24 in is greyed', () => {
  const p = paperAvailability({ width: 4000, height: 3000 });
  assert.deepEqual(p.map((x) => x.ok), [true, true, true, false]);
  assert.match(p[3]!.reason!, /too small/);
});

test('Instagram caption: name as chosen, locked brand line and general bank line, no loan data', () => {
  const s = s1111();
  const f = s.files['TW-184392']!;
  const cap = instagramCaption({ name: 'Ramesh K.', vehicle: f.vehicle, dealer: s.dealer, oem: oemFor(f.vehicle, s.dealer) });
  assert.equal(cap.opening, 'Congratulations Ramesh K. on your new Hero Splendor+ XTEC 2.0!');
  assert.deepEqual(cap.locked, ['Shree Auto Mall, Baner, Pune · Hero', GENERAL_LINE]);
  assert.match(cap.hashtags, /#NewRide #ShreeAutoMall #Hero/);
  assert.ok(!/EMI|₹|\d{2,}%/.test(JSON.stringify(cap)));
  assert.equal(voiceOver(f.applicant, f.vehicle), 'Congratulations Ramesh! Enjoy your new Splendor plus.');
});

test('mock data: 1111 Home card "2 ready to post · 1 blocked"; QR journey blocked; 2222 / 3333', () => {
  const s = s1111();
  const h = creativesHome(s);
  assert.equal(h.hero, '2 ready to post');
  assert.equal(h.blocked, 1);
  assert.equal(readyAlertTitle(s, h.latestReady!), "Ramesh K.'s delivery video is ready");
  assert.deepEqual(statusCounts(s.creatives), { all: 3, ready: 2, posted: 0, blocked: 1 });
  assert.equal(creativeTitle(s, s.creatives[0]!), 'Ramesh K. · Splendor+ delivery');
  assert.equal(findCreativeForName(s, 'ramesh')!.id, 'DV-RAMESH');
  assert.equal(filterCreatives(s.creatives, 'blocked', 'all')[0]!.id, 'DV-SUNITA');
  assert.equal(seedDeliveryState('9876502222').dealer.instagram.status, 'notConnected');
  const cv = seedDeliveryState('9876503333');
  assert.equal(cv.creatives[0]!.blocked, 'NO_CONSENT');
  const other = seedDeliveryState('9876505555');
  assert.equal(other.dealer.instagram.status, 'needsReconnect');
  const qr = other.creatives.find((c) => c.id === 'DV-SANJAY')!;
  assert.equal(qr.status, 'blocked');
  assert.equal(other.files[qr.loanId]!.source, 'qr');
  assert.equal(other.consents[qr.loanId], undefined);
});

test('Disbursal card follows the creative: making → ready; declined → warning', () => {
  let s = s1111();
  assert.equal(disbursalCard(s, 'TW-184392')!.tone, 'success');
  assert.equal(disbursalCard(s, 'CR-20409')!.title, 'No video for this delivery. The customer did not agree.');
  s = { ...s, creatives: s.creatives.filter((c) => c.loanId !== 'TW-184392') };
  assert.equal(disbursalCard(s, 'TW-184392')!.title, "Check Ramesh's delivery creative");
  const r = makeCreative(s, { loanId: 'TW-184392', format: 'video', nameLevel: 'initial', slots: DEFAULT_SLOTS, at: AT });
  assert.equal(disbursalCard(r.state, 'TW-184392')!.title, "Making Ramesh's delivery video");
});

test('Disbursal card leads into the video step: consent on, no video → Make (no photo) / Check (photo)', () => {
  let s = s1111();
  // Consent on, no video, no photo, no file yet (the journey's own loan) → "Make the delivery video", photo first.
  s = withConsent(s, buildConsentRecord({ loanId: 'TW-777', dealerId: s.dealer.dealerId, otpTxnId: 'x7', agreed: true, fullName: false, at: AT }));
  assert.deepEqual(disbursalCard(s, 'TW-777'), { tone: 'info', title: 'Make the delivery video', action: 'photo' });
  // With the loan file (name from the loan) → "Make Ramesh's delivery video".
  s = withFile(s, { loanId: 'TW-777', applicant: ramesh, vehicle: { make: 'Hero MotoCorp', model: 'Glamour', condition: 'new' }, source: 'otp' });
  assert.deepEqual(disbursalCard(s, 'TW-777'), { tone: 'info', title: "Make Ramesh's delivery video", action: 'photo' });
  // Photo on file → the Check delivery creative step.
  s = withPhoto(s, 'TW-777', { width: 4000, height: 3000, capturedAt: AT, place: 'Baner, Pune', hash: 'ph-777', uri: 'file:///777.jpg' });
  assert.deepEqual(disbursalCard(s, 'TW-777'), { tone: 'info', title: "Check Ramesh's delivery creative", action: 'creative' });
  // Rendering / ready / failed: unchanged, no make-video action.
  const r = makeCreative(s, { loanId: 'TW-777', format: 'video', nameLevel: 'initial', slots: DEFAULT_SLOTS, at: AT });
  assert.equal(disbursalCard(r.state, 'TW-777')!.action, undefined);
  assert.equal(disbursalCard(finishRender(r.state, r.creative.id, AT), 'TW-777')!.tone, 'success');
  assert.equal(disbursalCard(finishRender(r.state, r.creative.id, AT, false), 'TW-777')!.title, 'Could not make video');
  // No consent / declined / withdrawn → warning, no action.
  assert.equal(disbursalCard(s, 'CR-20409')!.action, undefined);
  assert.equal(disbursalCard(withdrawConsent(s, 'TW-777', AT), 'TW-777')!.action, undefined);
  assert.equal(disbursalCard(s, 'TW-NOPE')!.tone, 'warning');
});

test('pendingDeliveryVideos: consent active and no video made; skips no-consent, withdrawn, ready / posted / rendering', () => {
  const s = s1111();
  // Ramesh has a ready video; Sunita declined; Anil has only a banner → Anil is still waiting for a video.
  assert.deepEqual(pendingDeliveryVideos(s).map((p) => p.loanId), ['TW-184371']);
  assert.equal(pendingDeliveryVideos(s)[0]!.title, "Make Anil's delivery video");
  assert.equal(pendingDeliveryVideos(s)[0]!.step, 'creative', 'photo on file → Check delivery creative');
  assert.deepEqual(pendingDeliveryVideos(withdrawConsent(s, 'TW-184371', AT)), []);
  // A failed video does not count as made.
  const noVideo: DeliveryState = { ...s, creatives: s.creatives.map((c) => (c.id === 'DV-RAMESH' ? { ...c, status: 'failed' as const } : c)) };
  assert.ok(pendingDeliveryVideos(noVideo).some((p) => p.loanId === 'TW-184392'));
  // Default Hero login: Vikram ready, Sanjay (QR, no consent) skipped, the seeded Deepak case is pending with no photo.
  const other = seedDeliveryState('9876505555');
  assert.deepEqual(pendingDeliveryVideos(other), [{ loanId: 'TW-184420', title: "Make Deepak's delivery video", step: 'photo' }]);
  assert.equal(disbursalCard(other, 'TW-184420')!.action, 'photo');
  // 2222 / 3333: nothing pending (ready video / declined).
  assert.deepEqual(pendingDeliveryVideos(seedDeliveryState('9876502222')), []);
  assert.deepEqual(pendingDeliveryVideos(seedDeliveryState('9876503333')), []);
});

test('seeded pending case changes no Home counts; withdrawal still blocks and alerts', () => {
  const other = seedDeliveryState('9876505555');
  assert.deepEqual(statusCounts(other.creatives), { all: 2, ready: 1, posted: 0, blocked: 1 });
  assert.equal(creativesHome(other).hero, '1 ready to post');
  const w = withdrawConsent(other, 'TW-184388', AT);
  assert.equal(w.creatives.find((c) => c.id === 'DV-VIKRAM')!.blocked, 'CONSENT_WITHDRAWN');
  assert.match(w.alerts[0]!.title, /Vikram R\. withdrew consent/);
});
