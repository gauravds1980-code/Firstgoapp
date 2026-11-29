/**
 * v1.5.0 Feature 4 — Offer creatives, pure logic: brand scope per login, hero pairs, EMI = emi() (₹3,123 / ₹3,346 /
 * ₹4,340 / ₹13,924 / ₹22,136), disclosure text, screening (blocked prompt, Activa for a Hero dealer, Hero Activa),
 * the scripted generator (free-helmet example → Sat 5 Dec 2026), offer-end caps, starters, kill switch, Home summary,
 * caption locks, print gate, idempotent job key. Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  actionGate, badgeIssues, brandOptions, buildCaption, creativeCounts, creativeDealerFor, creativesSummary, disclosureText, DISC_GENERAL, effectiveStatus,
  emiFor, fmtDayLong, generateCreative, heroPairFor, hitCategories, jobKey, loanFor, modelById, modelsFor, printGate, renderChecks, resolveOfferEnds,
  schemeById, schemeBadges, schemesFor, screenGenerated, screenText, seedCreativesFor, startersFor, type VehicleModel,
} from '../creatives';

const TODAY = '2026-11-28';
const L1 = '9800001111', L2 = '9800002222', L3 = '9800003333', HERO = '9800004444';
const M = (id: string) => modelById(id) as VehicleModel;
const TW = schemeById('TW-STD')!, FEST = schemeById('TW-FEST')!, CAR = schemeById('CAR-STD')!;

test('brand scope per login: 1111 three brands, 2222 Maruti, 3333 Tata, default Hero', () => {
  assert.deepEqual(creativeDealerFor(L1).authorisedBrands, ['HONDA', 'HERO', 'MARUTI']);
  assert.deepEqual(creativeDealerFor(L2).authorisedBrands, ['MARUTI']);
  assert.deepEqual(creativeDealerFor(L3).authorisedBrands, ['TATA']);
  assert.deepEqual(creativeDealerFor(HERO).authorisedBrands, ['HERO']);
  // Tata has no approved image → chip not ready ("Images coming soon").
  assert.deepEqual(brandOptions(creativeDealerFor(L3)).map((b) => [b.oemId, b.ready, b.reason]), [['TATA', false, 'Images coming soon']]);
  assert.equal(creativeDealerFor(L1, { noName: true }).name, null);
  assert.equal(creativeDealerFor(L1).instagram.state, 'connected');
  assert.equal(creativeDealerFor(L2).instagram.state, 'none');
  assert.equal(creativeDealerFor(HERO).instagram.state, 'reconnect');
});

test('hero pairs: top two ranked models with an image; picker is brand-only', () => {
  assert.deepEqual(heroPairFor('HONDA').map((m) => m.modelId), ['honda-activa-6g', 'honda-shine-125']);
  assert.deepEqual(heroPairFor('HERO').map((m) => m.modelId), ['hero-splendor-plus', 'hero-hf-deluxe']);
  assert.deepEqual(heroPairFor('MARUTI').map((m) => m.modelId), ['maruti-swift', 'maruti-brezza']);
  assert.equal(heroPairFor('TATA').length, 0);
  assert.ok(modelsFor('HERO').every((m) => m.oemId === 'HERO'));
  assert.equal(M('hero-passion-plus').image, null);
});

test('EMI equals emi() on the representative loan', () => {
  assert.equal(loanFor(M('honda-activa-6g')), 88_200);
  assert.equal(loanFor(M('honda-shine-125')), 94_500);
  assert.equal(emiFor(M('honda-activa-6g'), TW), 3123);
  assert.equal(emiFor(M('honda-shine-125'), TW), 3346);
  assert.equal(emiFor(M('honda-activa-6g'), FEST), 4340);
  assert.equal(loanFor(M('maruti-swift')), 663_000);
  assert.equal(loanFor(M('maruti-brezza')), 1_054_000);
  assert.equal(emiFor(M('maruti-swift'), CAR), 13_924);
  assert.equal(emiFor(M('maruti-brezza'), CAR), 22_136);
});

test('scheme feed: festive scheme drops out after 30 Nov', () => {
  assert.deepEqual(schemesFor('twoWheeler', TODAY).map((s) => s.id), ['TW-STD', 'TW-FEST']);
  assert.deepEqual(schemesFor('twoWheeler', '2026-12-01').map((s) => s.id), ['TW-STD']);
});

test('disclosure: one sentence for two vehicles on one scheme; general line with EMI off', () => {
  const t = disclosureText([{ model: M('honda-activa-6g'), scheme: TW }, { model: M('honda-shine-125'), scheme: TW }], true);
  assert.equal(t, 'EMI on loans of ₹88,200 (Activa 6G) and ₹94,500 (Shine 125) for 36 months at 16.50% p.a. (reducing). Processing fee 2% + GST. Subject to credit approval. T&C apply. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans');
  assert.match(disclosureText([{ model: M('honda-activa-6g'), scheme: TW }], true), /^EMI on a loan of ₹88,200 \(Activa 6G\)/);
  assert.equal(disclosureText([{ model: M('honda-activa-6g'), scheme: TW }], false), DISC_GENERAL);
  const two = disclosureText([{ model: M('honda-activa-6g'), scheme: TW }, { model: M('honda-shine-125'), scheme: FEST }], true);
  assert.equal((two.match(/EMI on/g) ?? []).length, 2);
});

test('screening: the blocked prompt names rate/%, claims and the phone number; nothing generated', () => {
  const hits = screenText('zero cost helmet, 0% EMI, guaranteed approval, call 9822011111', 'prompt', { brand: 'HONDA' });
  const reasons = new Set(hits.map((h) => h.reason));
  for (const r of ['PHONE', 'PERCENT', 'FINANCE', 'CLAIM'] as const) assert.ok(reasons.has(r), r);
  assert.ok(hits.some((h) => h.word.toLowerCase() === 'zero cost'));
  assert.ok(hits.some((h) => h.word === '9822011111'));
  assert.ok(hitCategories(hits).includes('Rates and EMI come from the bank-approved scheme.'));
});

test('screening: the free-helmet prompt and model names with digits pass', () => {
  assert.deepEqual(screenText('free helmet with every Activa this week', 'prompt', { brand: 'HONDA' }), []);
  const shown = [M('honda-activa-6g'), M('honda-shine-125')];
  assert.deepEqual(screenText('Free helmet with every Activa 6G', 'offerLine', { brand: 'HONDA', shown }), []);
  assert.deepEqual(screenText('Ride home a Honda this week', 'headline', { brand: 'HONDA' }), []);
});

test('screening: brand scope, Hero Activa, links, emoji, model not shown', () => {
  const hero = screenText('free helmet with every Activa', 'prompt', { brand: 'HERO' });
  assert.equal(hero[0]!.reason, 'OTHER_BRAND');
  assert.equal(hero[0]!.message, '“Activa” is not a Hero model. Your dealership is authorised for Hero only.');
  assert.equal(screenText('Hero Activa offer', 'prompt', { brand: 'HONDA' })[0]!.reason, 'MISBRAND');
  assert.equal(screenText('Visit shreeauto.com', 'subText', { brand: 'HONDA' })[0]!.reason, 'LINK');
  assert.equal(screenText('Great deal 🎉', 'headline', { brand: 'HONDA' })[0]!.reason, 'PLAIN');
  assert.equal(screenText('Better than HDFC', 'headline', { brand: 'HONDA' })[0]!.reason, 'LENDER');
  const nm = screenText('Free helmet with every Unicorn', 'offerLine', { brand: 'HONDA', shown: [M('honda-activa-6g')] });
  assert.equal(nm[0]!.reason, 'MODEL_NOT_SHOWN');
  assert.equal(nm[0]!.message, 'Add Unicorn to the vehicles, or reword');
  assert.equal(screenText('Hide the small print', 'subText', { brand: 'HONDA' })[0]!.reason, 'LOCKED');
  // Devanagari digits are numbers too.
  assert.equal(screenText('सिर्फ ५ दिन', 'headline', { brand: 'HONDA' })[0]!.reason, 'NUMBER');
});

test('generator: free-helmet example → headline, offer line, sub-text, helmet, mood, Sat 5 Dec 2026', () => {
  const ctx = { brand: 'HONDA' as const, vehicles: [M('honda-activa-6g'), M('honda-shine-125')], dealerName: 'Shree Auto Mall' };
  const g = generateCreative('free helmet with every Activa this week', ctx);
  assert.equal(g.headline, 'Ride home your Activa this week');
  assert.equal(g.offerLine, 'Free helmet with every Activa 6G');
  assert.equal(g.subText, 'This week only at Shree Auto Mall');
  assert.equal(g.visualId, 'VIS-HELMET-01');
  assert.deepEqual(g.mood, { palette: 'brandRed', music: 'upbeat', energy: 'medium' });
  const { out, blanked } = screenGenerated(g, { brand: 'HONDA', shown: ctx.vehicles });
  assert.deepEqual(blanked, []);
  assert.equal(out.offerLine, g.offerLine);
  const end = resolveOfferEnds(g.offerEnds.value, TODAY, TW.validTill);
  assert.equal(fmtDayLong(end.date), 'Sat 5 Dec 2026');
  assert.match(generateCreative('remove my name and free helmet', ctx).unsupported.join(' '), /cannot be changed/);
});

test('offer end: capped at the scheme end and 30 days', () => {
  assert.deepEqual(resolveOfferEnds('thisWeek', TODAY, '2026-11-30'), { date: '2026-11-30', capped: 'scheme' });
  assert.deepEqual(resolveOfferEnds('thisMonth', TODAY, null), { date: '2026-12-28', capped: null });
});

test('starters: ten, lucky draw hidden; badges validated; scheme badges from the feed', () => {
  const s = startersFor('MH');
  assert.equal(s.length, 10);
  assert.ok(!s.some((t) => t.luckyDraw));
  assert.ok(s.filter((t) => t.financeHook).map((t) => t.id).sort().join() === 'OFR-EMI,OFR-LOWDP');
  assert.deepEqual(badgeIssues([{ label: 'Down payment', kind: 'inr', value: '5999' }, { label: 'Down payment', kind: 'inr', value: '5%' }], TODAY), [null, 'Enter an amount in rupees']);
  assert.equal(badgeIssues([{ label: 'Delivery by', kind: 'date', value: '2026-11-20' }], TODAY)[0], 'Pick a date in the future');
  assert.equal(badgeIssues([{ label: 'Price protected till', kind: 'date', value: '2027-03-01' }], TODAY)[0], 'Pick a date within 60 days');
  const sb = schemeBadges([{ model: M('honda-activa-6g'), scheme: TW }, { model: M('honda-shine-125'), scheme: TW }]);
  assert.deepEqual(sb.map((b) => b.value), ['₹3,123', '36 months', '16.50% p.a.']);
  // Every starter's preset text passes screening for every brand with images.
  for (const t of s) for (const brand of ['HONDA', 'HERO', 'MARUTI'] as const) {
    const pair = heroPairFor(brand);
    const tx = t.text({ brand: brand === 'MARUTI' ? 'Maruti Suzuki' : brand === 'HERO' ? 'Hero' : 'Honda', lead: pair[0]!, dealerName: 'Shree Auto Mall' });
    for (const k of ['headline', 'offerLine', 'subText'] as const) assert.deepEqual(screenText(tx[k], k, { brand, shown: pair }), [], `${t.id} ${brand} ${k}: ${tx[k]}`);
  }
});

test('My creatives 1111: 7 rows, Home reads 2 ready to post · 1 blocked', () => {
  const d = creativeDealerFor(L1);
  const list = seedCreativesFor(L1, TODAY);
  assert.equal(list.length, 7);
  const s = creativesSummary(list, TODAY, d);
  assert.equal(s.readyJobs, 2);
  assert.equal(s.blocked, 1);
  assert.deepEqual(creativeCounts(list, 'all', TODAY, d), { all: 7, ready: 4, posted: 2, blocked: 1 });
  assert.equal(creativeCounts(list, 'print', TODAY, d).all, 1);
  assert.equal(seedCreativesFor(L3, TODAY).length, 0);
});

test('kill switch: offer end and brand de-authorisation block unposted creatives; posted stay posted', () => {
  const d = creativeDealerFor(L1);
  const helmet = seedCreativesFor(L1, TODAY).find((c) => c.id === 'CR-1111-02')!;
  assert.equal(effectiveStatus(helmet, TODAY, d).status, 'ready');
  assert.deepEqual(effectiveStatus(helmet, '2026-12-05', d), { status: 'blocked', reason: 'OFFER_ENDED' });
  assert.deepEqual(effectiveStatus(helmet, TODAY, { ...d, authorisedBrands: ['HERO'] }), { status: 'blocked', reason: 'BRAND_NOT_AUTHORISED' });
  const posted = seedCreativesFor(L1, TODAY).find((c) => c.id === 'CR-1111-06')!;
  assert.equal(effectiveStatus(posted, TODAY, d).status, 'posted');
  assert.equal(actionGate(helmet, '2026-12-05', d).ok, false);
  assert.equal(actionGate(helmet, TODAY, { ...d, name: null }).ok, false);
});

test('caption: locked brand line, dealer-offer line and disclosure; no dealer name → rejected', () => {
  const d = creativeDealerFor(L1);
  const helmet = seedCreativesFor(L1, TODAY).find((c) => c.id === 'CR-1111-02')!;
  const cap = buildCaption(helmet, d);
  assert.equal(cap.locked[0], 'Shree Auto Mall, Baner, Pune · Honda · Activa 6G, Shine 125');
  assert.equal(cap.locked[1], 'Dealer offer. T&C apply. Valid till 4 Dec 2026.');
  assert.match(cap.locked[2]!, /₹88,200 \(Activa 6G\) and ₹94,500 \(Shine 125\)/);
  assert.match(cap.editable, /#ShreeAutoMall #Honda #Activa6G #Shine125/);
  assert.throws(() => buildCaption(helmet, { ...d, name: null }), /DEALER_NAME_REQUIRED/);
});

test('print gate: web-size images stop A4+; Hero pair still prints A5', () => {
  assert.equal(printGate(heroPairFor('HONDA'), 'A5').ok, false);
  assert.equal(printGate(heroPairFor('HERO'), 'A5').ok, true);
  assert.equal(printGate(heroPairFor('HERO'), 'A4').ok, false);
  assert.match(printGate(heroPairFor('HERO'), 'A4').reason!, /too small for A4/);
});

test('render checks and idempotent job key', () => {
  const d = creativeDealerFor(HERO);
  const ok = renderChecks({ dealer: d, brand: 'HERO', vehicles: heroPairFor('HERO'), texts: { headline: 'Ride home a Hero this week', offerLine: '', subText: 'This week only' } });
  assert.deepEqual(ok, []);
  const bad = renderChecks({ dealer: { ...d, name: null }, brand: 'HONDA', vehicles: heroPairFor('HONDA'), texts: { headline: '0% interest', offerLine: '', subText: '' } });
  assert.ok(bad.includes('DEALER_NAME_REQUIRED') && bad.includes('BRAND_NOT_AUTHORISED') && bad.includes('SCREEN_headline'));
  assert.equal(jobKey('D', 'OFR-HELMET', 3, { a: 1 }), jobKey('D', 'OFR-HELMET', 3, { a: 1 }));
  assert.notEqual(jobKey('D', 'OFR-HELMET', 3, { a: 1 }), jobKey('D', 'OFR-HELMET', 3, { a: 2 }));
});
