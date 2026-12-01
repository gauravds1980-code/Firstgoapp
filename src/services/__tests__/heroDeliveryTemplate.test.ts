/**
 * hero-template-153: Hero v5 dynamic delivery template — which vehicles use it, the clock (opening line, ride end, end
 * card), every variable line, the end-card photo gate, and the layout mirror of assets/delivery/layout.json.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  HERO_LAYOUT, HERO_OPENING, HERO_RIDE_SEC, HERO_TOTAL_SEC, heroCopy, heroEndCardKind, heroModel, heroPhaseAt, heroRideTime, heroRideWebUri,
  isHeroVehicle, usesHeroTemplate,
} from '../heroDeliveryTemplate';
import { displayName, seedDeliveryState } from '../deliveryCreatives';

test('isHeroVehicle: Hero MotoCorp / any "hero" make; other brands are not', () => {
  assert.equal(isHeroVehicle({ make: 'Hero MotoCorp' }), true);
  assert.equal(isHeroVehicle({ make: 'Hero' }), true);
  assert.equal(isHeroVehicle({ make: 'HERO motocorp' }), true);
  for (const make of ['Honda', 'Maruti Suzuki', 'Tata Motors', 'TVS', 'Bajaj']) assert.equal(isHeroVehicle({ make }), false, make);
  assert.equal(isHeroVehicle(null), false);
  assert.equal(isHeroVehicle(undefined), false);
});

test('usesHeroTemplate: Hero + video only (banners and print stay on the card); decided per vehicle', () => {
  const hero = { make: 'Hero MotoCorp', model: 'Splendor+ XTEC 2.0' };
  assert.equal(usesHeroTemplate(hero, 'video'), true);
  assert.equal(usesHeroTemplate(hero, 'banner'), false);
  assert.equal(usesHeroTemplate(hero, 'print'), false);
  assert.equal(usesHeroTemplate({ make: 'Honda' }, 'video'), false);
  // Multi-brand dealer 1111: Ramesh / Splendor+ → Hero template; Anil / Activa → the existing card.
  const s = seedDeliveryState('9876501111');
  assert.equal(usesHeroTemplate(s.files['TW-184392']!.vehicle, 'video'), true);
  assert.equal(usesHeroTemplate(s.files['TW-184371']!.vehicle, 'video'), false);
  assert.equal(usesHeroTemplate(s.files['CR-20409']!.vehicle, 'video'), false);
});

test('clock: opening A 0.45–2.3 s, B 2.3–4.2 s, ride ends at 11.6 s, total 14.5 s', () => {
  assert.equal(HERO_TOTAL_SEC, 14.5);
  assert.equal(HERO_RIDE_SEC, 11.6);
  assert.deepEqual(heroPhaseAt(0), { opening: null, ended: false });
  assert.deepEqual(heroPhaseAt(HERO_OPENING.from), { opening: 'A', ended: false });
  assert.deepEqual(heroPhaseAt(2.29), { opening: 'A', ended: false });
  assert.deepEqual(heroPhaseAt(2.3), { opening: 'B', ended: false });
  assert.deepEqual(heroPhaseAt(4.19), { opening: 'B', ended: false });
  assert.deepEqual(heroPhaseAt(4.2), { opening: null, ended: false });
  assert.deepEqual(heroPhaseAt(11.6), { opening: null, ended: true });
  assert.deepEqual(heroPhaseAt(14.5), { opening: null, ended: true });
  assert.equal(heroRideTime(13), 11.6, 'the ride holds its last frame under the end card');
  assert.equal(heroRideTime(-1), 0);
  assert.equal(heroRideTime(5.25), 5.25);
});

test('copy: script, ticker, dealer block, phone, opening and end card (Vikram / HF Deluxe / ABC Motors)', () => {
  const s = seedDeliveryState('9876505555');
  const f = s.files['TW-184388']!;
  const c = heroCopy({ name: displayName(f.applicant, 'initial'), first: displayName(f.applicant, 'first'), vehicle: f.vehicle, dealer: s.dealer });
  assert.equal(c.script, 'Congratulations on your new HF Deluxe!');
  assert.equal(c.ticker, 'Vikram R. · CONGRATULATIONS ON YOUR NEW HERO HF DELUXE');
  assert.equal(c.dealerName, 'ABC MOTORS');
  assert.equal(c.dealerPlace, 'ANDHERI EAST, MUMBAI');
  assert.equal(c.phone, '022 6789 0123');
  assert.deepEqual(c.openingA, ['Vikram, excited for', 'your new HF Deluxe?']);
  assert.deepEqual(c.openingB, ["We're as excited", 'as you.']);
  assert.equal(c.happyRiding, 'Happy riding, Vikram R.!');
  assert.equal(c.congratulations, 'Congratulations Vikram R.');
  assert.ok(!/EMI|₹|loan|TW-/i.test(JSON.stringify(c)), 'no loan details');
});

test('copy: XTEC trimmed; business applicant has no name and no leading bullet', () => {
  assert.equal(heroModel({ model: 'Splendor+ XTEC 2.0' }), 'Splendor+');
  const dealer = { name: 'Shree Auto Mall', place: 'Baner, Pune', phones: [], branches: ['Baner'] };
  const c = heroCopy({ name: null, first: null, vehicle: { model: 'Splendor+ XTEC 2.0' }, dealer });
  assert.equal(c.ticker, 'CONGRATULATIONS ON YOUR NEW HERO SPLENDOR+');
  assert.deepEqual(c.openingA, ['Excited for', 'your new Splendor+?']);
  assert.equal(c.happyRiding, 'Happy riding!');
  assert.equal(c.phone, '');
  assert.equal(c.dealerPlace, 'BANER, PUNE');
});

test('end card: the photo only with active consent and a live photo; otherwise the card alone', () => {
  assert.equal(heroEndCardKind({ consentActive: true, photoUri: 'file:///p.jpg' }), 'photo');
  assert.equal(heroEndCardKind({ consentActive: true, photoUri: undefined }), 'card');
  assert.equal(heroEndCardKind({ consentActive: false, photoUri: 'file:///p.jpg' }), 'card');
  assert.equal(heroEndCardKind({ consentActive: false }), 'card');
});

test('layout mirrors assets/delivery/layout.json; web streams the same-origin clip', () => {
  const json = JSON.parse(readFileSync(join(process.cwd(), 'assets/delivery/layout.json'), 'utf8')) as Record<string, Record<string, unknown>>;
  for (const k of ['4x5', '9x16'] as const) {
    const j = json[k]! as Record<string, { x: number; y: number; w: number; h: number }> & { openingBars: Record<'phaseA' | 'phaseB', { x: number; y: number; w: number; h: number }[]>; totalSeconds: number };
    const L = HERO_LAYOUT[k];
    for (const box of ['win', 'script', 'ticker', 'dealerRed', 'phonePill', 'navyBar', 'endCardBox'] as const) {
      for (const d of ['x', 'y', 'w', 'h'] as const) assert.ok(Math.abs(L[box][d] - j[box]![d]) < 0.002, `${k} ${box}.${d}`);
    }
    for (const ph of ['phaseA', 'phaseB'] as const) {
      L.openingBars[ph].forEach((b, i) => { for (const d of ['x', 'y', 'w', 'h'] as const) assert.ok(Math.abs(b[d] - j.openingBars[ph][i]![d]) < 0.002, `${k} ${ph}[${i}].${d}`); });
    }
    assert.equal(j.totalSeconds, HERO_TOTAL_SEC);
  }
  assert.equal(heroRideWebUri('9x16'), '/delivery/hero-v5-ride-9x16.mp4');
  assert.equal(heroRideWebUri('4x5'), '/delivery/hero-v5-ride-4x5.mp4');
});
