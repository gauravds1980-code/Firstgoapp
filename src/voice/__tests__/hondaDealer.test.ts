/**
 * v1.5.8-demo — the Honda demo dealer (login ends 4444) with the exact Elisha video. Pure Node; both flag states:
 *  - demo ON: 4444 signs in as "Demo Honda Dealer · Bengaluru", one product (new two-wheeler), OEM Honda, Honda-only
 *    shelf / cases / payouts / status answers (Elisha's Honda Activa 6G is the disbursed demo case), and its delivery
 *    video is the bundled Elisha MP4, byte-identical to the source. NOTHING resolved for this dealer says Hero.
 *  - dealers 1111 / 2222 / 3333 are unchanged (config, shelf, statement keys, delivery template).
 *  - demo OFF: 4444 is the full app's default dealer again (v1.5.4 behaviour).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEMO_DEALERS, demoCustomerFor, demoDealerFor, demoDealerProfile, demoOnlyProductReply, demoProductReply, demoQrCustomerFor, HONDA_DEMO_DEALER_IDENTITY,
  HONDA_DEMO_DEALER_LABEL, HONDA_DEMO_DEALER_SENTENCE, isHondaDemoMobile, type DemoDealer,
} from '../../config/demoDealers';
import { catalogueFor, demoCatalogue, PRODUCTS } from '../../config/products';
import { UPI_MANDATE_EMI_CAP } from '../../config/phases';
import { dealerMasterFor, dealerTagline, enabledCategories, enabledConditions, mockDealerProfile } from '../../services/dealer';
import { casesFor, rcCasesFor } from '../../services/business';
import { statementInvoicesFor, statementKeyFor } from '../../services/payoutStatement';
import { statusFilesFor, statusKeyFor } from '../../services/loanStatus';
import { creativeTitle, disbursalCard, fileCategory, instagramCaption, oemFor, qrDeliveryState, seedDemoDeliveryState, voiceOver } from '../../services/deliveryCreatives';
import { deliveryAsCreative } from '../../services/deliveryLibrary';
import { usesHeroTemplate } from '../../services/heroDeliveryTemplate';
import { ELISHA_VIDEO, prerenderedVideoFor } from '../../services/elishaVideo';
import { creativeDealerFor, seedCreativesFor } from '../../services/creatives';
import { festiveDealerFor } from '../../services/festive';
import { leadsFor } from '../../services/upgradeLeads';
import { alertsKeyFor } from '../../services/alerts';
import { demoQrOffer, mockOffer } from '../../services/offers';
import { emi, maxLoan } from '../../utils/finance';
import { localCommand, matchCommand } from '../intentMatcher';
import { dealerOemMark, OEM_LOGO_FILE } from '../../config/oemBrand';

const ON = true;
const OFF = false;
const HERO_WORDS = /hero|splendor|xtreme|vida/i;
const ROOT = process.cwd();
const SOURCE_MP4 = '/workspace/slides/nofos-deck-2PgGO9/assets/unboxing/gaurav-video-8dec.mp4';
const sha256 = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
const said = (t: string) => localCommand(t, matchCommand(t), 1);

const honda = DEMO_DEALERS.find((d) => d.key === 'honda') as DemoDealer;
const MOBILE = '9876504444';

/** Everything the demo resolves for the Honda dealer (config, master, catalogue and every mock keyed by dealer). */
export function resolvedHondaDealer() {
  const master = dealerMasterFor(MOBILE, ON);
  const p = master.profile;
  const cases = casesFor(p);
  const delivery = seedDemoDeliveryState(honda, master.name);
  const files = Object.values(delivery.files);
  return {
    config: honda,
    identity: HONDA_DEMO_DEALER_IDENTITY,
    labels: [HONDA_DEMO_DEALER_LABEL, HONDA_DEMO_DEALER_SENTENCE, dealerTagline(p)],
    master,
    profile: demoDealerProfile(honda),
    shelf: catalogueFor('twoWheeler', 'new', p.oem, ON),
    cases,
    rc: rcCasesFor(cases),
    statement: statementInvoicesFor(MOBILE, p, undefined, ON),
    status: statusFilesFor(MOBILE, p, undefined, ON),
    delivery,
    captions: files.map((f) => instagramCaption({ name: 'Elisha', vehicle: f.vehicle, dealer: delivery.dealer, oem: oemFor(f.vehicle, delivery.dealer), category: fileCategory(f) }, ON)),
    titles: delivery.creatives.map((c) => creativeTitle(delivery, c)),
    library: delivery.creatives.map((c) => deliveryAsCreative(delivery, c)),
    voiceOver: files.map((f) => voiceOver(f.applicant, f.vehicle)),
    video: prerenderedVideoFor(delivery.dealer),
    creativeDealer: creativeDealerFor(MOBILE, {}, ON),
    creatives: seedCreativesFor(MOBILE, '2026-11-24', ON),
    festiveDealer: festiveDealerFor(MOBILE, master.name, p, ON),
    leads: leadsFor(MOBILE, p, ON),
    alertsKey: alertsKeyFor(MOBILE, p, ON),
    customer: demoCustomerFor(honda),
    // v1.5.9-demo: the Honda dealer's QR journey (demo QR customer, offer, default vehicle, QR consent + delivery card).
    qrCustomer: demoQrCustomerFor(honda),
    qrOffer: demoQrOffer('MOCK_SIGNED_TOKEN', honda, ON),
    qrVehicle: catalogueFor('twoWheeler', 'new', p.oem, ON)[0],
    qrDelivery: (() => { const s = qrDeliveryState(delivery, '90039765432', true, '2026-12-09T10:30:00+05:30'); return { s, card: disbursalCard(s, '90039765432') }; })(),
    onlyReply: demoOnlyProductReply(honda),
    guard: ['car loan', 'new bike loan', 'commercial vehicle loan'].map((t) => demoProductReply(said(t), honda, ON)),
    // v1.5.11-demo: the glass OEM badge resolved for 4444 (name + logo file) on every surface that shows it.
    oemBadge: (() => { const m = dealerOemMark(p); return { mark: m, file: m?.logo ? OEM_LOGO_FILE[m.logo] : null }; })(),
  };
}

/** Every string (keys and values) in a resolved object, with its path. */
function strings(x: unknown, path = '$', out: [string, string][] = []): [string, string][] {
  if (typeof x === 'string') out.push([path, x]);
  else if (x instanceof Date || x == null || typeof x !== 'object') return out;
  else if (Array.isArray(x)) x.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else for (const [k, v] of Object.entries(x)) { out.push([`${path}.<key>`, k]); strings(v, `${path}.${k}`, out); }
  return out;
}

/* ---------------- Login, identity, one product ---------------- */

test('honda: 9876504444 (any mobile ending 4444) signs in as the Honda demo dealer; flag off it is the default dealer', () => {
  assert.equal(honda.mobile, MOBILE);
  assert.equal(honda.suffix, '4444');
  assert.equal(demoDealerFor(MOBILE, ON)?.key, 'honda');
  assert.equal(demoDealerFor('9000004444', ON)?.key, 'honda');
  assert.equal(isHondaDemoMobile('9000004444', ON), true);
  assert.equal(demoDealerFor(MOBILE, OFF), null);
  assert.equal(isHondaDemoMobile(MOBILE, OFF), false);
  assert.deepEqual(dealerMasterFor(MOBILE, OFF), mockDealerProfile(MOBILE));
});

test('honda: the fictional identity lives in one constant; display strings read "Demo Honda Dealer · Bengaluru"', () => {
  assert.equal(HONDA_DEMO_DEALER_IDENTITY.name, 'Demo Honda Dealer');
  assert.equal(HONDA_DEMO_DEALER_IDENTITY.branch, 'Bengaluru');
  assert.equal(HONDA_DEMO_DEALER_LABEL, 'Demo Honda Dealer · Bengaluru');
  assert.equal(HONDA_DEMO_DEALER_SENTENCE, 'Demo Honda Dealer, Bengaluru');
  assert.equal(honda.name, HONDA_DEMO_DEALER_IDENTITY.name);
  assert.equal(honda.branch, HONDA_DEMO_DEALER_IDENTITY.branch);
  assert.equal(honda.dealerId, HONDA_DEMO_DEALER_IDENTITY.dealerId);
  assert.equal(honda.delivery.instagramHandle, HONDA_DEMO_DEALER_IDENTITY.instagramHandle);
  const m = dealerMasterFor(MOBILE, ON);
  assert.equal(m.name, 'Demo Honda Dealer');
  assert.equal(m.dealerId, 'DLR-BLR-0000');
});

test('honda: one product (new two-wheeler), dealer type "dealer", OEM Honda, authorised brands [Honda]', () => {
  const p = dealerMasterFor(MOBILE, ON).profile;
  assert.equal(honda.product, 'twoWheeler');
  assert.equal(honda.dealerProduct, 'newTw');
  assert.equal(honda.segment, 'NEW_TW');
  assert.deepEqual(p.products, ['newTw']);
  assert.deepEqual(enabledCategories(p), ['twoWheeler']);
  assert.deepEqual(enabledConditions(p, 'twoWheeler'), ['new']);
  assert.deepEqual(p.segments, ['NEW_TW']);
  assert.equal(p.type, 'dealer');
  assert.equal(p.oem, 'Honda');
  assert.equal(p.branch, 'Bengaluru');
  assert.equal(p.stateCode, 'KA');
  assert.equal(dealerTagline(p), 'Dealer · Honda');
  assert.deepEqual(honda.delivery.authorisedBrands, ['Honda']);
  assert.equal(demoProductReply(said('car loan'), honda, ON), 'Demo Honda Dealer deals in new two-wheeler loans only.');
  assert.equal(demoProductReply(said('two wheeler loan'), honda, ON), null);
  assert.equal(demoProductReply(said('start new loan'), honda, ON), null);
});

/* ---------------- Honda-only shelf and data ---------------- */

test('honda: the asset step offers Honda two-wheelers only; the default journey EMI is under the UPI cap', () => {
  const shelf = catalogueFor('twoWheeler', 'new', 'Honda', ON);
  assert.ok(shelf.length >= 6, String(shelf.length));
  for (const a of shelf) assert.equal(a.brand, 'Honda', a.id);
  assert.equal(shelf[0]!.model, 'Activa 6G');
  for (const m of ['Activa 6G', 'Activa 125', 'Dio', 'Shine 125', 'SP 125', 'Unicorn']) assert.ok(shelf.some((a) => a.model === m), m);
  const loan = maxLoan('twoWheeler', mockOffer('twoWheeler').amount, shelf[0]!.onRoadPrice);
  const e = emi(loan, PRODUCTS.twoWheeler.annualRate, PRODUCTS.twoWheeler.defaultTenure);
  assert.ok(loan >= PRODUCTS.twoWheeler.minLoan && e <= UPI_MANDATE_EMI_CAP, `loan ${loan} EMI ${Math.round(e)}`);
});

test('honda: cases, RC pendency, payouts and status answers are Honda two-wheelers only, with Elisha\'s Activa 6G', () => {
  const r = resolvedHondaDealer();
  for (const c of r.cases) { assert.equal(c.product, 'twoWheeler'); assert.match(c.vehicle, /^Honda /, c.lan); }
  assert.equal(r.cases[0]!.customer, 'Elisha');
  assert.equal(r.cases[0]!.vehicle, 'Honda Activa 6G');
  for (const c of r.rc) assert.match(c.vehicle, /^Honda /, c.lan);
  const lines = r.statement.flatMap((i) => i.lines);
  assert.ok(lines.length > 0);
  for (const l of lines) { assert.equal(l.product, 'twoWheeler', l.lan); assert.match(l.vehicle ?? '', /^Honda /, l.lan); }
  assert.ok(lines.some((l) => l.customer === 'Elisha' && l.vehicle === 'Honda Activa 6G'));
  assert.equal(statementKeyFor(MOBILE, ON), '4444');
  assert.equal(statusKeyFor(MOBILE, ON), '4444');
  for (const f of r.status) assert.equal(f.segment, 'NEW_TW', f.lan);
  assert.ok(r.status.some((f) => f.customer === 'Elisha'));
  assert.deepEqual(r.customer, { name: 'Elisha', addressLine: 'Koramangala, Bengaluru 560034' });
});

/* ---------------- The Elisha video ---------------- */

test('honda: the delivery video is the bundled Elisha MP4, byte-identical to the source, never the Hero template', () => {
  const r = resolvedHondaDealer();
  assert.equal(r.delivery.dealer.prerenderedVideo, 'elisha');
  assert.equal(r.video, ELISHA_VIDEO);
  const files = Object.values(r.delivery.files);
  assert.equal(files.length, 1);
  const f = files[0]!;
  assert.equal(f.applicant.name, 'Elisha');
  assert.deepEqual(f.vehicle, { make: 'Honda', model: 'Activa 6G', condition: 'new' });
  assert.equal(usesHeroTemplate(f.vehicle, 'video'), false);
  assert.equal(r.delivery.creatives.filter((c) => c.status === 'ready' && c.format === 'video').length, 1);
  assert.deepEqual(r.titles, ['Elisha · Activa 6G delivery']);
  assert.equal(r.delivery.dealer.instagram.handle, '@demohondadealer.blr');
  // Byte-for-byte: the native asset and the web copy hash to the recorded sha256 (and to the source when present).
  const native = join(ROOT, 'assets/delivery', ELISHA_VIDEO.file);
  const web = join(ROOT, 'public/delivery', ELISHA_VIDEO.file);
  for (const p of [native, web]) {
    assert.ok(existsSync(p), p);
    assert.equal(readFileSync(p).length, ELISHA_VIDEO.bytes, p);
    assert.equal(sha256(p), ELISHA_VIDEO.sha256, p);
  }
  if (existsSync(SOURCE_MP4)) assert.equal(sha256(SOURCE_MP4), ELISHA_VIDEO.sha256);
  assert.match(readFileSync(join(ROOT, 'src/components/library/elishaVideoAsset.native.ts'), 'utf8'), /require\('\.\.\/\.\.\/\.\.\/assets\/delivery\/elisha-activa-honda\.mp4'\)/);
  assert.equal(ELISHA_VIDEO.webUri, '/delivery/elisha-activa-honda.mp4');
  assert.ok(ELISHA_VIDEO.durationSec > 58 && ELISHA_VIDEO.durationSec < 59);
});

test('honda: Instagram caption and hashtags are Honda-appropriate, with the dealer handle', () => {
  const [cap] = resolvedHondaDealer().captions;
  assert.ok(cap);
  assert.match(cap.opening, /Congratulations Elisha on your new Honda Activa 6G!/);
  assert.match(cap.hashtags, /#NewRide/);
  assert.match(cap.hashtags, /#HondaActiva/);
  assert.match(cap.hashtags, /#DemoHondaDealer/);
  assert.equal(cap.locked[0], 'Demo Honda Dealer, Bengaluru · Honda');
});

/* ---------------- No Hero anywhere ---------------- */

test('honda: NO string anywhere in the resolved config / catalogue / mock data matches /hero|splendor|xtreme|vida/i', () => {
  const all = strings(resolvedHondaDealer());
  assert.ok(all.length > 500, String(all.length));
  const hits = all.filter(([, v]) => HERO_WORDS.test(v));
  assert.deepEqual(hits, []);
  // Flag off, the same login IS the Hero default dealer (proves the walk would catch it).
  const off = strings({ m: dealerMasterFor(MOBILE, OFF), s: statementInvoicesFor(MOBILE, mockDealerProfile(MOBILE).profile, undefined, OFF) });
  assert.ok(off.some(([, v]) => HERO_WORDS.test(v)));
});

test('honda (v1.5.11): the OEM badge is Honda only, with the real Honda logo file, never a Hero asset', () => {
  const r = resolvedHondaDealer().oemBadge;
  assert.equal(r.mark?.name, 'Honda');
  assert.equal(r.mark?.logo, 'honda');
  assert.equal(r.file, 'assets/oem/honda-emb-red.png');
  assert.ok(existsSync(join(ROOT, r.file!)));
  assert.deepEqual(strings(r).filter(([, v]) => HERO_WORDS.test(v) || /hero-logo/i.test(v)), []);
  // The Honda logo is a byte copy of the brand-work source, not a redraw.
  const src = '/workspace/dealer-research/video-samples/brands/_assets/honda-emb-red.png';
  if (existsSync(src)) assert.equal(sha256(join(ROOT, r.file!)), sha256(src));
});

/* ---------------- The other three dealers: unchanged ---------------- */

test('dealers 1111 / 2222 / 3333 are unchanged (v1.5.7 config, shelf, keys, Hero v5 video for 1111)', () => {
  const [tw, car, cv] = DEMO_DEALERS;
  assert.deepEqual(tw, {
    key: 'tw', mobile: '9876501111', suffix: '1111', chip: 'Two-wheeler dealer', product: 'twoWheeler', dealerProduct: 'newTw', segment: 'NEW_TW',
    loanTitle: 'New two-wheeler loan', productNoun: 'two-wheeler', vehicleNoun: 'two-wheeler', dealerId: 'DLR-PUN-0918', name: 'Shree Auto Mall', branch: 'Baner, Pune', type: 'multiBrand',
    delivery: { authorisedBrands: ['Hero MotoCorp', 'Honda', 'TVS', 'Bajaj', 'Royal Enfield', 'Ather'], phones: ['020 4567 8900'], branches: ['Baner', 'Wakad'], instagramHandle: 'shreeautomall.pune' },
  });
  assert.deepEqual(car, {
    key: 'car', mobile: '9876502222', suffix: '2222', chip: 'Car dealer', product: 'car', dealerProduct: 'newCar', segment: 'NEW_CAR',
    loanTitle: 'New car loan', productNoun: 'car', vehicleNoun: 'car', dealerId: 'DLR-PUN-2214', name: 'Sai Motors', branch: 'Kothrud, Pune', type: 'dealer', oem: 'Maruti Suzuki',
    delivery: { authorisedBrands: ['Maruti Suzuki'], phones: ['020 2545 2214'], branches: ['Kothrud'], instagramHandle: 'saimotors.kothrud' },
  });
  assert.deepEqual(cv, {
    key: 'cv', mobile: '9876503333', suffix: '3333', chip: 'CV dealer', product: 'cv', dealerProduct: 'newCv', segment: 'NEW_CV',
    loanTitle: 'New commercial vehicle loan', productNoun: 'commercial vehicle', vehicleNoun: 'commercial vehicle', dealerId: 'DLR-PUN-3307', name: 'Deccan Commercial Vehicles', branch: 'Chakan, Pune', type: 'dealer', oem: 'Tata Motors',
    delivery: { authorisedBrands: ['Tata Motors'], phones: ['02135 661 200'], branches: ['Chakan'], instagramHandle: 'deccancv.chakan' },
  });
  for (const d of [tw!, car!, cv!]) {
    assert.equal(demoDealerProfile(d).stateCode, 'MH', d.key);
    assert.equal(demoCustomerFor(d), null, d.key);
    assert.equal(statementKeyFor(d.mobile, ON), d.suffix, d.key);
    assert.equal(statusKeyFor(d.mobile, ON), d.suffix, d.key);
    const s = seedDemoDeliveryState(d, d.name);
    assert.equal(s.dealer.prerenderedVideo, undefined, d.key);
    assert.equal(prerenderedVideoFor(s.dealer), null, d.key);
  }
  // 1111: the v1.5.4 multi-brand shelf (Hero first) and the Hero v5 delivery video for its Hero Splendor+ case.
  assert.deepEqual(catalogueFor('twoWheeler', 'new', undefined, ON), PRODUCTS.twoWheeler.catalogue);
  assert.deepEqual(demoCatalogue('twoWheeler'), PRODUCTS.twoWheeler.catalogue);
  const s1 = seedDemoDeliveryState(tw!, tw!.name);
  const f1 = s1.files['TW-184392']!;
  assert.equal(f1.vehicle.make, 'Hero MotoCorp');
  assert.equal(usesHeroTemplate(f1.vehicle, 'video'), true);
  assert.equal(creativeDealerFor('9876501111', {}, ON).name, 'Shree Auto Mall');
  assert.deepEqual(catalogueFor('car', 'new', 'Maruti Suzuki', ON).map((a) => a.model), ['Swift', 'Baleno', 'Brezza', 'Dzire', 'Ertiga']);
  assert.deepEqual(catalogueFor('cv', 'new', 'Tata Motors', ON), PRODUCTS.cv.catalogue);
});

test('flag off: 4444 is the v1.5.4 default (Hero) dealer everywhere', () => {
  assert.equal(statementKeyFor(MOBILE, OFF), 'default');
  assert.equal(statusKeyFor(MOBILE, OFF), 'default');
  assert.equal(creativeDealerFor(MOBILE, {}, OFF).name, 'ABC Motors');
  assert.ok(seedCreativesFor(MOBILE, '2026-11-24', OFF).length > 0);
  assert.equal(festiveDealerFor(MOBILE, 'ABC Motors', mockDealerProfile(MOBILE).profile, OFF).brands.length, 1);
  assert.equal(alertsKeyFor(MOBILE, mockDealerProfile(MOBILE).profile, OFF), 'default');
  // The OEM shelf exists only in the demo: flag off, OEM Honda is the v1.5.4 catalogue filtered to Honda.
  assert.deepEqual(catalogueFor('twoWheeler', 'new', 'Honda', OFF), PRODUCTS.twoWheeler.catalogue.filter((a) => a.brand === 'Honda'));
});
