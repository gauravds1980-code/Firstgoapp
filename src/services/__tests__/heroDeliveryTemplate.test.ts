/**
 * hero-template-153: Hero v5 dynamic delivery template — which vehicles use it, the clock (opening line, ride end, end
 * card), every variable line, the end-card photo gate, and the layout mirror of assets/delivery/layout.json.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  HERO_LAYOUT, HERO_OPENING, HERO_RIDE_SEC, HERO_SCRIPT_EM, HERO_SCRIPT_LINE, HERO_TICKER_EM, HERO_TOTAL_SEC, heroCopy, heroEndCardKind,
  heroFitScript, heroFitTicker, heroHeaderFit, heroModel, heroPhaseAt, heroRideTime, heroRideWebUri, heroShowPoster, heroSplitTwo,
  isHeroVehicle, usesHeroTemplate,
} from '../heroDeliveryTemplate';
import { buildConsentRecord, creativePhoto, displayName, seedDeliveryState, withConsent, withPhoto, withdrawConsent } from '../deliveryCreatives';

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

test('photo-remove-154: end card uses the captured photo uri (capture → creative → HeroDeliveryFrame)', () => {
  assert.equal(heroEndCardKind({ consentActive: true, photoUri: 'file:///test.jpg' }), 'photo');
  assert.equal(heroEndCardKind({ consentActive: true, photoUri: undefined }), 'card');
  const base = seedDeliveryState('9876501111');
  // Seeded demo files carry no photo uri (no owner / real-person photo): every seed gets the card alone.
  for (const [loanId, f] of Object.entries(base.files)) {
    assert.equal(f.photo?.uri, undefined, `seed ${loanId} must not carry a photo uri`);
    assert.equal(heroEndCardKind(creativePhoto(base, loanId)), 'card');
  }
  const loanId = 'TW-184392'; // Hero Splendor+ seed
  assert.ok(base.files[loanId]);
  const shot = withPhoto(base, loanId, { ...base.files[loanId]!.photo!, uri: 'file:///test.jpg', hash: 'ph-test' });
  const agreed = withConsent(shot, buildConsentRecord({ loanId, dealerId: 'D1', otpTxnId: 'txn-test', agreed: true, fullName: false, at: '2026-12-01T10:00:00+05:30' }));
  const live = creativePhoto(agreed, loanId);
  assert.deepEqual(live, { photoUri: 'file:///test.jpg', consentActive: true });
  assert.equal(heroEndCardKind(live), 'photo');
  // Declined or withdrawn consent: the uri is still forwarded, but the end card is the card alone.
  const declined = withConsent(shot, buildConsentRecord({ loanId, dealerId: 'D1', otpTxnId: 'txn-test', agreed: false, fullName: false, at: '2026-12-01T10:00:00+05:30' }));
  assert.equal(heroEndCardKind(creativePhoto(declined, loanId)), 'card');
  assert.equal(heroEndCardKind(creativePhoto(withdrawConsent(agreed, loanId, '2026-12-01T11:00:00+05:30'), loanId)), 'card');
});

test('photo-remove-154: the player forwards the creative photoUri to HeroDeliveryFrame; ride bases carry no baked photo', () => {
  const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');
  assert.match(read('src/screens/DeliveryCreativeScreen.tsx'), /photoUri: live\.photoUri/);
  assert.match(read('src/components/library/VideoPlayer.tsx'), /<HeroDeliveryFrame[^>]*photoUri: c\.photoUri, consentActive: c\.consentActive/);
  const frame = read('src/components/library/HeroDeliveryFrame.tsx');
  assert.match(frame, /photoUri=\{p\.photoUri\}/);
  assert.match(frame, /source=\{\{ uri: photoUri \}\}/);
  assert.doesNotMatch(frame, /end-photo|gaurav/i);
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

/* ---------------- polish: fit long model names, poster before play ---------------- */

const DEALER = { name: 'ABC Motors', place: 'Andheri East, Mumbai', phones: ['022 6789 0123'], branches: [] };
const MODELS = ['HF Deluxe', 'Splendor+ XTEC', 'Glamour Xtec', 'Super Splendor'] as const;
const SHOWN: Record<(typeof MODELS)[number], string> = { 'HF Deluxe': 'HF Deluxe', 'Splendor+ XTEC': 'Splendor+', 'Glamour Xtec': 'Glamour', 'Super Splendor': 'Super Splendor' };

/** Whole text, no ellipsis, and size × em × longest line ≤ box width (and the lines fit the box height). */
function assertScriptFits(text: string, f: { size: number; lines: string[] }, boxW: number, boxH: number | undefined, label: string) {
  assert.equal(f.lines.join(' '), text.trim(), `${label}: whole text`);
  assert.ok(f.lines.length === 1 || f.lines.length === 2, label);
  for (const l of f.lines) assert.ok(!/…|\.\.\./.test(l.replace(/!$/, '')) && l.length > 0, `${label}: no ellipsis / empty line`);
  const longest = Math.max(...f.lines.map((l) => l.length));
  assert.ok(f.size * HERO_SCRIPT_EM * longest <= boxW + 1e-9, `${label}: ${f.size} × ${HERO_SCRIPT_EM} × ${longest} ≤ ${boxW}`);
  if (boxH != null) assert.ok(f.lines.length * f.size * HERO_SCRIPT_LINE <= boxH + 1e-9, `${label}: height`);
  assert.ok(f.size >= 9, `${label}: readable (${f.size})`);
}

test('fit: script em is wider than the ticker (Inter bold) em; split at the most balanced space', () => {
  assert.ok(HERO_SCRIPT_EM > HERO_TICKER_EM);
  assert.ok(HERO_SCRIPT_EM > 0.42, 'the old 0.42 cut "HF Deluxe!" to "HF Del…"');
  assert.deepEqual(heroSplitTwo('Congratulations on your new HF Deluxe!'), ['Congratulations on', 'your new HF Deluxe!']);
  assert.equal(heroSplitTwo('Congratulations!'), null);
  // Wide box: one line at max size. Narrow, short box: shrink; narrow, taller box: two lines beat one smaller line.
  assert.deepEqual(heroFitScript('Hi there', 1000, 20), { size: 20, lines: ['Hi there'] });
  const two = heroFitScript('Congratulations on your new HF Deluxe!', 200, 40, { boxH: 80 });
  assert.equal(two.lines.length, 2);
  assertScriptFits('Congratulations on your new HF Deluxe!', two, 200, 80, 'two lines');
  assert.equal(heroFitScript('Congratulations on your new HF Deluxe!', 200, 40, { boxH: 80, maxLines: 1 }).lines.length, 1);
});

test('fit: Hero models at 300 dp and 360 dp — full script and ticker (via heroCopy), never "HF Del…"', () => {
  for (const width of [300, 360]) {
    for (const aspect of ['9x16', '4x5'] as const) {
      for (const model of MODELS) {
        for (const name of ['Vikram R.', null]) {
          const c = heroCopy({ name, first: name ? 'Vikram' : null, vehicle: { model }, dealer: DEALER });
          assert.equal(c.script, `Congratulations on your new ${SHOWN[model]}!`);
          const tail = `CONGRATULATIONS ON YOUR NEW HERO ${SHOWN[model].toUpperCase()}`;
          assert.equal(c.ticker, name ? `${name} · ${tail}` : tail);
          const f = heroHeaderFit(c, width, aspect);
          const L = HERO_LAYOUT[aspect];
          const label = `${width} ${aspect} ${model} ${name ?? '-'}`;
          assertScriptFits(c.script, f.script, f.scriptW, L.script.h * width * L.aspect, label);
          // The ticker fits on one line at a size ≥ its 18 px minimum: no scroll needed for any real model.
          assert.equal(f.ticker.scroll, false, label);
          assert.ok(f.ticker.size * HERO_TICKER_EM * c.ticker.length <= f.tickerW + 1e-9, `${label}: ticker width`);
          assert.ok(f.ticker.size >= (18 * width) / 1080 - 1e-9 && f.ticker.size <= (26 * width) / 1080 + 1e-9, `${label}: ticker size`);
        }
      }
    }
  }
  // The reported case: the whole "HF Deluxe!" shows at 300 dp.
  const hf = heroHeaderFit(heroCopy({ name: 'Vikram R.', first: 'Vikram', vehicle: { model: 'HF Deluxe' }, dealer: DEALER }), 300, '9x16');
  assert.ok(hf.script.lines.join(' ').endsWith('HF Deluxe!'));
});

test('fit: untrimmed long phrases would still fit (shrink + wrap the script; shrink, else scroll, the ticker)', () => {
  for (const width of [300, 360]) {
    for (const aspect of ['9x16', '4x5'] as const) {
      const L = HERO_LAYOUT[aspect];
      for (const text of ['Congratulations on your new Splendor+ XTEC!', 'Congratulations on your new Glamour Xtec!', 'Congratulations on your new Super Splendor!']) {
        const f = heroHeaderFit({ script: text, ticker: 'X' }, width, aspect);
        assertScriptFits(text, f.script, f.scriptW, L.script.h * width * L.aspect, `${width} ${aspect} ${text}`);
      }
      for (const ticker of ['CONGRATULATIONS ON YOUR NEW HERO SPLENDOR+ XTEC', 'Vikram R. · CONGRATULATIONS ON YOUR NEW HERO GLAMOUR XTEC', 'CONGRATULATIONS ON YOUR NEW HERO SUPER SPLENDOR', 'Vikram R. · CONGRATULATIONS ON YOUR NEW HERO SUPER SPLENDOR']) {
        const f = heroHeaderFit({ script: 'X', ticker }, width, aspect).ticker;
        assert.equal(f.scroll, false, `${width} ${aspect} ${ticker}`);
        assert.ok(f.size * HERO_TICKER_EM * ticker.length <= heroHeaderFit({ script: 'X', ticker }, width, aspect).tickerW + 1e-9, ticker);
      }
    }
  }
  // Too long even at the minimum size: hold the minimum and scroll, never ellipsize.
  assert.deepEqual(heroFitTicker('A'.repeat(200), 200, 7.2, 5), { size: 5, scroll: true });
  assert.deepEqual(heroFitTicker('SHORT', 200, 7.2, 5), { size: 7.2, scroll: false });
});

test('poster: until the ride paints a frame or before it starts at t = 0; never under the end card', () => {
  assert.equal(heroShowPoster({ t: 0, frameReady: false, started: false }), true, 'initial open, no frame');
  assert.equal(heroShowPoster({ t: 0, frameReady: true, started: false }), true, 'opened, paused at 0');
  assert.equal(heroShowPoster({ t: 0.25, frameReady: false, started: true }), true, 'playing, no frame yet');
  assert.equal(heroShowPoster({ t: 0.25, frameReady: true, started: true }), false, 'playing with a frame');
  assert.equal(heroShowPoster({ t: 0, frameReady: true, started: true }), false, 'replay from 0: the real frame');
  assert.equal(heroShowPoster({ t: 5, frameReady: true, started: false }), false, 'scrubbed while paused, frame ready');
  assert.equal(heroShowPoster({ t: HERO_RIDE_SEC, frameReady: false, started: false }), false, 'end card covers the window');
  assert.equal(heroShowPoster({ t: 14, frameReady: false, started: true }), false);
  for (const a of ['4x5', '9x16']) assert.ok(existsSync(join(process.cwd(), `assets/delivery/hero-v5-poster-${a}.jpg`)), a);
});
