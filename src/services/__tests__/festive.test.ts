/**
 * v1.5.0 Feature 7 — Festive videos, pure logic: region filter (Maharashtra sees Gudi Padwa and Ganpati, not Pongal or
 * Ugadi; the pan-India 8c cases), "in N days", T-21 / T-14 unlock, Ready-for-{festival} states and expiry, nudges (max
 * two, T-7, quiet hours held to 8:00 AM, snooze, dismiss, one per day), brand scope, message screening, the locked
 * bank text (general line vs per-model rate) and caption, and the print resolution gate. Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { istInstant, istDayKey, istTimeLabel, DEFAULT_QUIET } from '../alerts';
import { mockDealerProfile } from '../dealer';
import {
  alreadyMade, autoPrepared, bankText, brandReady, calendarView, canMove, dateCaption, DISC_G_1, daysUntil, effectiveStatus, FESTIVALS, festivalById,
  festivalsFor, festiveCaption, festiveDealerFor, festPill, heroModels, homeNudge, isAuthorisedBrand, isUnlocked, MESSAGE_MAX, modelEmi, nudgesFor,
  nudgeCopy, paperAllowed, rateLine, readyFestivals, screenMessage, seedCreatives, spreadNudges, unlockDay, voiceAvailable, writeForMe,
} from '../festive';

const NOW = istInstant(2026, 10, 28, 10, 0); // Sat 28 Nov 2026, 10:00 AM IST (spec demo day)
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const fest = (id: string) => festivalById(id)!;
const dealer = (mobile: string) => { const d = mockDealerProfile(mobile); return festiveDealerFor(mobile, d.name, d.profile); };

test('calendar: 19 pan-India festivals of 2027 plus the kept ones, sorted, unique ids, lunar dates flagged', () => {
  const dates = FESTIVALS.map((x) => x.date);
  assert.deepEqual(dates, dates.slice().sort());
  assert.equal(new Set(ids(FESTIVALS as never)).size, FESTIVALS.length);
  for (const id of ['GUDI-2027', 'GANPATI-2027', 'EID-2027', 'DIWALI-2027', 'ONAM-2027']) assert.equal(fest(id).lunar, true, id);
  for (const id of ['XMAS-2026', 'RDAY-2027', 'INDEP-2027']) assert.equal(fest(id).lunar, false, id);
  for (const x of FESTIVALS) { assert.match(x.presetGreet, /^FST-.+-GREET$/); assert.match(x.presetOffer, /^FST-.+-OFFER$/); assert.ok(x.greeting[x.languages[0]!], x.id); }
});

test('region filter: Maharashtra sees national + Gudi Padwa, Ganpati, Sankranti; not Pongal, Ugadi, Onam', () => {
  const mh = ids(festivalsFor('MH'));
  for (const id of ['XMAS-2026', 'GUDI-2027', 'GANPATI-2027', 'SANKRANTI-2027', 'DIWALI-2027', 'RAKHI-2027']) assert.ok(mh.includes(id), id);
  for (const id of ['PONGAL-2027', 'UGADI-2027', 'ONAM-2027', 'DURGA-2027', 'LOHRI-2027', 'VISHWAKARMA-2027']) assert.ok(!mh.includes(id), id);
  assert.ok(ids(festivalsFor('KA')).includes('UGADI-2027'));
  assert.ok(!ids(festivalsFor('KA')).includes('GUDI-2027'));
});

test('8c pan-India: TN Pongal not Onam, KL Onam, GJ Navratri, PB Lohri + Baisakhi, WB Durga Puja, BR Chhath; national for all', () => {
  assert.ok(ids(festivalsFor('TN')).includes('PONGAL-2027') && !ids(festivalsFor('TN')).includes('ONAM-2027'));
  assert.ok(ids(festivalsFor('KL')).includes('ONAM-2027'));
  assert.ok(ids(festivalsFor('GJ')).includes('NAVRATRI-2027'));
  assert.ok(ids(festivalsFor('PB')).includes('LOHRI-2027') && ids(festivalsFor('PB')).includes('BAISAKHI-2027'));
  assert.ok(ids(festivalsFor('WB')).includes('DURGA-2027'));
  assert.ok(ids(festivalsFor('BR')).includes('CHHATH-2027'));
  for (const st of ['TN', 'KL', 'GJ', 'PB', 'WB', 'BR', 'MH'])
    for (const id of ['DIWALI-2027', 'DUSSEHRA-2027', 'DHANTERAS-2027', 'XMAS-2027', 'INDEP-2027', 'EID-2027', 'AKSHAYA-2027']) assert.ok(ids(festivalsFor(st)).includes(id), `${st} ${id}`);
});

test('no state on the profile → national festivals only; CV trade sees Vishwakarma Puja', () => {
  assert.ok(festivalsFor(undefined).every((x) => x.regions === 'ALL'));
  assert.ok(ids(festivalsFor('MH', ['cv'])).includes('VISHWAKARMA-2027'));
  assert.ok(ids(festivalsFor(dealer('9000003333').stateCode, dealer('9000003333').trades)).includes('VISHWAKARMA-2027'));
});

test('Coming up for 1111 on 28 Nov: Christmas in 27 days, New Year 34, Sankranti 48, Republic Day 59; Later = MH-only days', () => {
  const v = calendarView('MH', NOW);
  assert.deepEqual(ids(v.comingUp), ['XMAS-2026', 'NY-2027', 'SANKRANTI-2027', 'RDAY-2027']);
  assert.equal(daysUntil('2026-12-25', NOW), 27);
  assert.equal(dateCaption(fest('XMAS-2026'), NOW), 'Fri 25 Dec · in 27 days');
  assert.equal(dateCaption(fest('NY-2027'), NOW), 'Fri 1 Jan 2027 · in 34 days');
  assert.equal(daysUntil('2027-01-26', NOW), 59);
  assert.deepEqual(ids(v.later), ['GUDI-2027', 'RAKHI-2027', 'GANPATI-2027']);
  assert.ok(!ids(v.comingUp).includes('DIWALI-2026'), 'a passed festival moves out');
  assert.match(dateCaption(fest('GUDI-2027'), NOW), /date to be confirmed/);
});

test('days in IST: 11:30 PM IST on 24 Dec is 1 day before Christmas; 12:30 AM on 25 Dec is today', () => {
  assert.equal(daysUntil('2026-12-25', istInstant(2026, 11, 24, 23, 30)), 1);
  assert.equal(daysUntil('2026-12-25', istInstant(2026, 11, 25, 0, 30)), 0);
});

test('pill: Template ready, language list for a no-English festival, Coming soon (disabled) for a draft', () => {
  assert.deepEqual(festPill(fest('XMAS-2026')), { label: 'Template ready', tone: 'success', disabled: false });
  assert.deepEqual(festPill(fest('SANKRANTI-2027')), { label: 'Marathi, Hindi', tone: 'info', disabled: false });
  assert.deepEqual(festPill(fest('EID-2027')), { label: 'Coming soon', tone: 'neutral', disabled: true });
});

test('Home nudge: Christmas in 27 days for 1111; gone once a Christmas creative exists', () => {
  assert.equal(homeNudge('MH', NOW, new Set())?.text, 'Christmas is in 27 days. Make a greeting.');
  assert.equal(homeNudge('MH', NOW, new Set(['XMAS-2026']))?.fest.id, undefined, 'New Year is 34 days out, beyond the 30-day Home window');
  assert.equal(homeNudge('MH', istInstant(2026, 11, 20, 9), new Set(['XMAS-2026']))?.fest.id, 'NY-2027');
});

test('lead time: T-21 for big buying festivals, T-14 for civic and short-window days', () => {
  assert.equal(unlockDay(fest('XMAS-2026')), '2026-12-04');
  assert.equal(unlockDay(fest('NY-2027')), '2026-12-18');
  assert.equal(unlockDay(fest('GUDI-2027')), '2027-03-17');
  assert.equal(unlockDay(fest('GANPATI-2027')), '2027-08-14');
  assert.equal(unlockDay(fest('ONAM-2027')), '2027-08-22');
  assert.equal(unlockDay(fest('PONGAL-2027')), '2027-01-01');
  assert.equal(unlockDay(fest('CHHATH-2027')), '2027-10-21');
  assert.equal(isUnlocked(fest('XMAS-2026'), NOW), false);
  assert.equal(isUnlocked(fest('XMAS-2026'), istInstant(2026, 11, 4, 0, 0)), true);
});

test('auto-prepare by the buying flag: Yes → greeting, delivery, offer; Some → greeting, offer; No → greeting', () => {
  assert.deepEqual(autoPrepared(fest('GANPATI-2027')), ['greeting', 'delivery', 'offer']);
  assert.deepEqual(autoPrepared(fest('SANKRANTI-2027')), ['greeting', 'offer']);
  assert.deepEqual(autoPrepared(fest('XMAS-2026')), ['greeting']);
});

test('Ready for Ganpati on 14 Aug 2027 for an MH dealer; dismiss hides it; expires after the festival day', () => {
  const at = istInstant(2027, 7, 14, 8, 0);
  assert.deepEqual(ids(readyFestivals('MH', at, {})), ['GANPATI-2027']);
  assert.deepEqual(ids(readyFestivals('MH', at, { 'GANPATI-2027': { status: 'dismissed' } })), []);
  assert.deepEqual(ids(readyFestivals('TN', at, {})), [], 'not outside the state');
  assert.equal(effectiveStatus(fest('GANPATI-2027'), { status: 'customised' }, istInstant(2027, 8, 5, 0, 1)), 'expired');
  assert.equal(effectiveStatus(fest('GANPATI-2027'), { status: 'finalised' }, istInstant(2027, 8, 5, 0, 1)), 'finalised');
});

test('states: Suggested → Customised → Finalised → Shared/Downloaded; dismiss only before finalise; undo dismiss', () => {
  assert.ok(canMove('suggested', 'customised') && canMove('customised', 'finalised') && canMove('finalised', 'shared') && canMove('finalised', 'downloaded'));
  assert.ok(canMove('suggested', 'dismissed') && canMove('customised', 'dismissed') && !canMove('finalised', 'dismissed'));
  assert.ok(canMove('dismissed', 'suggested') && !canMove('expired', 'suggested'));
});

test('nudges: first at unlock held to 8:00 AM IST, T-7 reminder, max two, exact copy', () => {
  const n = nudgesFor(fest('GANPATI-2027'), 'MH', undefined);
  assert.equal(n.length, 2);
  assert.equal(istDayKey(n[0]!.deliverAt), '2027-08-14');
  assert.equal(istTimeLabel(n[0]!.deliverAt), '8:00 AM');
  assert.equal(n[0]!.held, true);
  assert.equal(n[0]!.push, 'Your Ganpati creatives are ready to finalize.');
  assert.equal(n[0]!.inbox, 'Ganpati creatives ready');
  assert.equal(istDayKey(n[1]!.deliverAt), '2027-08-28');
  assert.equal(n[1]!.push, 'Your Ganpati creatives are still waiting. 7 days left to finalise.');
});

test('nudges: none outside the state, none once finalised or dismissed; snooze delays, never adds a third', () => {
  assert.deepEqual(nudgesFor(fest('GANPATI-2027'), 'TN', undefined), []);
  assert.deepEqual(nudgesFor(fest('GANPATI-2027'), 'MH', { status: 'finalised' }), []);
  assert.deepEqual(nudgesFor(fest('GANPATI-2027'), 'MH', { status: 'dismissed' }), []);
  const snoozed = nudgesFor(fest('GANPATI-2027'), 'MH', { status: 'suggested', snoozedUntil: istInstant(2027, 7, 30, 10).toISOString() });
  assert.equal(snoozed.length, 1, 'both moved to the snooze end collapse to one');
  assert.equal(istDayKey(snoozed[0]!.deliverAt), '2027-08-30');
  const late = nudgesFor(fest('GANPATI-2027'), 'MH', { status: 'suggested', snoozedUntil: istInstant(2027, 8, 6).toISOString() });
  assert.deepEqual(late, [], 'never after the festival day');
  const quietOff = nudgesFor(fest('GANPATI-2027'), 'MH', undefined, { ...DEFAULT_QUIET, enabled: false });
  assert.equal(quietOff[0]!.held, false);
});

test('one new festival nudge per dealer per day: Gudi Padwa and Ugadi unlock together, the second moves a day', () => {
  const a = nudgesFor(fest('GUDI-2027'), 'MH', undefined)[0]!;
  const b = { ...nudgesFor(fest('GUDI-2027'), 'MH', undefined)[0]!, festivalId: 'UGADI-2027' };
  const out = spreadNudges([b, a]);
  assert.equal(out.length, 2);
  assert.equal(istDayKey(out[0]!.deliverAt), '2027-03-17');
  assert.equal(istDayKey(out[1]!.deliverAt), '2027-03-18');
  assert.equal(istTimeLabel(out[1]!.deliverAt), '8:00 AM');
});

test('brand scope: 1111 Honda · Hero · Maruti chips; Hero dealer locked Hero; 2222 Maruti; 3333 Tata has no images', () => {
  assert.deepEqual(dealer('9000001111').brands.map((b) => b.name), ['Honda', 'Hero', 'Maruti Suzuki']);
  const abc = dealer('9000000457');
  assert.deepEqual(abc.brands.map((b) => b.name), ['Hero']);
  assert.equal(abc.localName, 'एबीसी मोटर्स');
  assert.equal(abc.stateCode, 'MH');
  assert.equal(isAuthorisedBrand(abc, 'honda'), false);
  assert.deepEqual(dealer('9000002222').brands.map((b) => b.name), ['Maruti Suzuki']);
  assert.equal(brandReady(dealer('9000003333').brands[0]!), false);
  assert.deepEqual(heroModels(dealer('9000001111').brands[0]!).map((m) => m.name), ['Activa 6G', 'Shine 125']);
  assert.deepEqual(heroModels(abc.brands[0]!).map((m) => m.name), ['Splendor+', 'HF Deluxe']);
  assert.equal(dealer('9000001111').place, 'Baner, Pune');
  assert.equal(abc.place, 'Andheri East, Mumbai');
});

test('screening: default message passes; digits, %, links, phones, rate / claim words and brands are rejected', () => {
  assert.deepEqual(screenMessage('Wishing you and your family a safe, joyful season.'), { ok: true });
  assert.deepEqual(screenMessage(''), { ok: true });
  assert.deepEqual(screenMessage('गणपती बाप्पा मोरया! Best wishes to your family.'), { ok: true });
  const r = (s: string) => { const x = screenMessage(s); return x.ok ? 'ok' : x.reason; };
  assert.equal(r('Visit www.shreeauto.in'), 'Remove the link');
  assert.equal(r('Visit shreeauto.com today'), 'Remove the link');
  assert.equal(r('Call 98200 11111 now'), 'Remove the phone number');
  assert.equal(r('Get 5% off'), 'Remove the % sign');
  assert.equal(r('Only 2 days left'), 'Remove the number');
  assert.equal(r('Only ५ days left'), 'Remove the number');
  assert.equal(r('Two days left'), 'Remove the number');
  assert.equal(r('Save ₹ this season'), 'Remove the number');
  assert.equal(r('Low interest this season'), "This claim isn't allowed: interest");
  assert.equal(r('Easy EMI for all'), "This claim isn't allowed: emi");
  assert.equal(r('Guaranteed joy'), "This claim isn't allowed: guaranteed");
  assert.equal(r('Best deals in town'), "This claim isn't allowed: best");
  assert.equal(r('Ride a new Bajaj'), "Another brand's name isn't allowed");
  assert.equal(r('Ask H​DFC'), "Another brand's name isn't allowed");
  assert.equal(r('Happy days 🎉'), 'Use letters and basic punctuation only');
  assert.equal(r('Line one\nLine two'), 'Keep it to one line');
  assert.equal(r('a'.repeat(MESSAGE_MAX + 1)), `Keep it to ${MESSAGE_MAX} characters`);
  assert.equal(r('Celebrate with us'), 'ok', '"rate" inside a word is not a rate');
});

test('Write it for me: greeting only, an offer or rate prompt is blocked, output passes screening', () => {
  const x = writeForMe(fest('XMAS-2026'), 'warm Christmas wishes for our customers, keep it simple');
  assert.ok(x.ok && screenMessage(x.message).ok);
  const y = writeForMe(fest('XMAS-2026'), 'add 0% interest');
  assert.ok(!y.ok && /no offer/.test(y.reason));
});

test('bank text: a greeting carries DISC-G-1 and no figure; an offer carries the per-model rate and fee', () => {
  const d = dealer('9000001111');
  const honda = d.brands[0]!;
  const two = heroModels(honda);
  const g = bankText(false, two, honda);
  assert.equal(g, DISC_G_1);
  assert.doesNotMatch(g, /\d+(\.\d+)?%|₹/);
  assert.equal(rateLine(two, honda.scheme!), 'EMI on loans of ₹88,200 (Activa 6G) and ₹94,500 (Shine 125) for 36 months at 16.50% p.a. (reducing). Processing fee 2% + GST. Subject to credit approval. T&C apply. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans');
  assert.match(rateLine([two[0]!], honda.scheme!), /^EMI on loan of ₹88,200 \(Activa 6G\) for 36/);
  assert.ok(modelEmi(two[0]!, honda.scheme!) > 3000 && modelEmi(two[0]!, honda.scheme!) < 3200);
});

test('caption: prefilled wish and hashtags, then the locked brand line and bank text', () => {
  const d = dealer('9000001111');
  const c = festiveCaption(fest('XMAS-2026'), d, d.brands[0]!, heroModels(d.brands[0]!), false);
  assert.equal(c.editable, 'Wishing you a very Merry Christmas from Shree Auto Mall, Baner, Pune. #MerryChristmas #ShreeAutoMall');
  assert.equal(c.locked, `Shree Auto Mall, Baner, Pune · Honda\n${DISC_G_1}`);
  const o = festiveCaption(fest('XMAS-2026'), d, d.brands[0]!, heroModels(d.brands[0]!), true);
  assert.match(o.locked, /Dealer offer\. T&C apply\. EMI on loans of/);
});

test('voice: only English Piper today; No voice always available', () => {
  assert.equal(voiceAvailable('en'), true);
  assert.equal(voiceAvailable('mr'), false);
  assert.equal(voiceAvailable('none'), true);
});

test('print gate: official Activa image prints to A3, greys 18 × 24 in; small Dio image greys A4 and up', () => {
  assert.equal(paperAllowed('A3', ['honda-activa', 'honda-shine-125']).ok, true);
  assert.deepEqual(paperAllowed('18 × 24 in', ['honda-activa']), { ok: false, reason: 'Vehicle image too small for 18 × 24 in' });
  assert.equal(paperAllowed('A5', ['honda-dio']).ok, true);
  assert.equal(paperAllowed('A4', ['honda-dio']).ok, false);
});

test('Already made: 1111 Diwali greeting posted this year; other logins start empty', () => {
  const made = alreadyMade(seedCreatives('9000001111'), NOW);
  assert.deepEqual(made.map((c) => [c.title, c.status]), [['Diwali greeting', 'posted']]);
  assert.deepEqual(seedCreatives('9000002222'), []);
});

test('Home Creatives card, 14 Aug 2027 8:00 AM IST: ABC Motors (Hero, MH) gets Ready for Ganpati with the exact copy, Splendor+ and HF Deluxe', () => {
  const at = istInstant(2027, 7, 14, 8, 0);
  const abc = dealer('9876500457');
  const ready = readyFestivals(abc.stateCode, at, {}, abc.trades);
  assert.deepEqual(ids(ready), ['GANPATI-2027']);
  assert.equal(nudgeCopy(ready[0]!, 'first').push, 'Your Ganpati creatives are ready to finalize.');
  assert.deepEqual(abc.brands.map((b) => b.name), ['Hero']);
  assert.deepEqual(heroModels(abc.brands[0]!).map((m) => m.name), ['Splendor+', 'HF Deluxe']);
  // Finalising (Make video) takes it off the card.
  assert.deepEqual(readyFestivals(abc.stateCode, at, { 'GANPATI-2027': { status: 'finalised' } }, abc.trades), []);
});
