/**
 * v1.5.7-demo — "Product can only be either new CV, new cars and new TW per dealer", the delivery video ("insta feature")
 * per product, and "no suggestion on its own Zippy should give". Pure Node; both flag states:
 *  - demo ON: four demo dealers (v1.5.8: + Honda, see hondaDealer.test.ts), exactly one product each, every journey default inside the UPI cap, per-dealer data
 *    holds only that product, voice answers "<Dealer> deals in new <product> loans only." for another product, and the
 *    tip / nudge / idle clock / celebration logic produces nothing by itself.
 *  - demo OFF (the full app): the dealer master, catalogue, statements, hashtags and Zippy behave as in v1.5.4.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_DEALERS, demoDealerFor, demoProductReply, spokenProductOf } from '../../config/demoDealers';
import { nudgeClockRuns, proactiveNudge, proactiveTip, routeMood } from '../../config/demo';
import { catalogueFor, PRODUCTS, type ProductId } from '../../config/products';
import { UPI_MANDATE_EMI_CAP } from '../../config/phases';
import { dealerMasterFor, enabledCategories, enabledConditions, mockDealerProfile } from '../../services/dealer';
import { mockOffer } from '../../services/offers';
import { emi, maxLoan } from '../../utils/finance';
import { statementInvoicesFor } from '../../services/payoutStatement';
import { statusFilesFor } from '../../services/loanStatus';
import { casesFor } from '../../services/business';
import {
  fileCategory, headline, instagramCaption, modelLine, newVehicleTag, oemFor, seedDemoDeliveryState, seedDeliveryState, vehicleLabel,
} from '../../services/deliveryCreatives';
import { usesHeroTemplate } from '../../services/heroDeliveryTemplate';
import { localCommand, matchCommand } from '../intentMatcher';
import { StuckDetector } from '../../tutorial/stuckDetector';
import { screenToShort } from '../../tutorial/shortMap';

const ON = true;
const OFF = false;
const NOT_TW_WORDS = /\bbike|\bride\b|riding|helmet|scooter|two[- ]?wheeler|#NewRide/i;

/* ---------------- One product per dealer ---------------- */

test('demo: four demo dealers, one product each (new TW, new car, new CV, v1.5.8: Honda new TW)', () => {
  assert.equal(DEMO_DEALERS.length, 4);
  assert.deepEqual(DEMO_DEALERS.map((d) => d.product).sort(), ['car', 'cv', 'twoWheeler', 'twoWheeler']);
  for (const d of DEMO_DEALERS) {
    const m = dealerMasterFor(d.mobile, ON);
    assert.deepEqual(m.profile.products, [d.dealerProduct], d.key);
    assert.deepEqual(enabledCategories(m.profile), [d.product], d.key);
    assert.deepEqual(enabledConditions(m.profile, d.product), ['new'], d.key);
    assert.deepEqual(m.profile.segments, [d.segment], d.key);
    assert.equal(m.name, d.name);
    assert.equal(m.dealerId, d.dealerId);
    // Dealer type / OEM consistent with the product: an OEM dealer's OEM makes that product.
    if (m.profile.type !== 'multiBrand') assert.ok(PRODUCTS[d.product].catalogue.some((a) => a.brand === m.profile.oem), d.key);
  }
  assert.equal(DEMO_DEALERS[0]!.name, 'Shree Auto Mall');
  assert.equal(DEMO_DEALERS[0]!.branch, 'Baner, Pune');
  assert.equal(new Set(DEMO_DEALERS.map((d) => d.dealerId)).size, 4);
  assert.equal(new Set(DEMO_DEALERS.map((d) => d.mobile.slice(-4))).size, 4);
});

test('demo: the login mobile picks the dealer (any number ending 1111 / 2222 / 3333)', () => {
  assert.equal(demoDealerFor('9876501111', ON)?.key, 'tw');
  assert.equal(demoDealerFor('9822012222', ON)?.key, 'car');
  assert.equal(demoDealerFor('9000003333', ON)?.key, 'cv');
  assert.equal(demoDealerFor('9876543210', ON), null);
  assert.equal(demoDealerFor(undefined, ON), null);
});

test('flag off: the dealer master is the v1.5.4 mock (multi-product 1111 etc.), no demo dealer', () => {
  for (const m of ['9876501111', '9876502222', '9876503333', '9876543210']) {
    assert.equal(demoDealerFor(m, OFF), null, m);
    assert.deepEqual(dealerMasterFor(m, OFF), mockDealerProfile(m), m);
  }
  assert.deepEqual(mockDealerProfile('9876501111').profile.products, ['newTw', 'newCar']);
});

test('demo: the vehicle step offers only the dealer\'s product (OEM filter + demo shelf); flag off = v1.5.4 catalogue', () => {
  for (const d of DEMO_DEALERS) {
    const p = dealerMasterFor(d.mobile, ON).profile;
    const oem = p.type !== 'multiBrand' ? p.oem : undefined;
    const shelf = catalogueFor(d.product, 'new', oem, ON);
    assert.ok(shelf.length >= 5, `${d.key} ${shelf.length}`);
    const ids = new Set(PRODUCTS[d.product].catalogue.map((a) => a.id));
    const others = (Object.keys(PRODUCTS) as ProductId[]).filter((x) => x !== d.product).flatMap((x) => PRODUCTS[x].catalogue.map((a) => a.id));
    for (const a of shelf) assert.ok(!others.includes(a.id) || ids.has(a.id), `${d.key} ${a.id}`);
    if (oem) for (const a of shelf) assert.equal(a.brand, oem, `${d.key} ${a.id}`);
  }
  // The car dealer (Maruti Suzuki) has hatch, sedan, SUV and MPV.
  assert.deepEqual(catalogueFor('car', 'new', 'Maruti Suzuki', ON).map((a) => a.model), ['Swift', 'Baleno', 'Brezza', 'Dzire', 'Ertiga']);
  for (const p of ['twoWheeler', 'car', 'cv'] as ProductId[]) assert.deepEqual(catalogueFor(p, 'new', undefined, OFF), PRODUCTS[p].catalogue, p);
});

test('demo: every dealer\'s default journey keeps the EMI under the UPI AutoPay cap (no dead end)', () => {
  for (const d of DEMO_DEALERS) {
    const p = dealerMasterFor(d.mobile, ON).profile;
    const asset = catalogueFor(d.product, 'new', p.type !== 'multiBrand' ? p.oem : undefined, ON)[0]!;
    const offer = mockOffer(d.product);
    const loan = maxLoan(d.product, offer.amount, asset.onRoadPrice);
    const e = emi(loan, PRODUCTS[d.product].annualRate, PRODUCTS[d.product].defaultTenure);
    assert.ok(loan >= PRODUCTS[d.product].minLoan, `${d.key} loan ${loan}`);
    assert.ok(e <= UPI_MANDATE_EMI_CAP, `${d.key} ${asset.model} loan ${loan} EMI ${Math.round(e)}`);
  }
});

test('demo: payouts, cases and status answers hold only the dealer\'s product', () => {
  for (const d of DEMO_DEALERS) {
    const p = dealerMasterFor(d.mobile, ON).profile;
    const lines = statementInvoicesFor(d.mobile, p, undefined, ON).flatMap((i) => i.lines);
    assert.ok(lines.length > 0, d.key);
    for (const l of lines) assert.equal(l.product ?? d.product, d.product, `${d.key} ${l.lan}`);
    for (const c of casesFor(p)) assert.equal(c.product, d.product, `${d.key} ${c.lan}`);
    for (const f of statusFilesFor(d.mobile, p, undefined, ON)) assert.equal(f.segment, d.segment, `${d.key} ${f.lan}`);
  }
  // Flag off: the full-app statement is unchanged (1111 keeps its car lines).
  const full = mockDealerProfile('9876501111').profile;
  assert.deepEqual(statementInvoicesFor('9876501111', full, undefined, OFF), statementInvoicesFor('9876501111', full, undefined, ON));
  assert.ok(statementInvoicesFor('9876501111', full, undefined, OFF).some((i) => i.lines.some((l) => l.product === 'car')));
});

/* ---------------- Delivery video ("insta feature") per product ---------------- */

test('demo: delivery data per dealer is that product only; Hero v5 ride for the TW dealer, the class C card for car / CV, Elisha video for Honda', () => {
  for (const d of DEMO_DEALERS) {
    const s = seedDemoDeliveryState(d, d.name);
    assert.equal(s.dealer.name, d.name);
    assert.equal(s.dealer.place, d.branch);
    assert.equal(s.dealer.instagram.status, 'connected');
    const files = Object.values(s.files);
    assert.equal(files.length, 1);
    for (const f of files) {
      assert.equal(fileCategory(f), d.product, d.key);
      assert.equal(f.vehicle.condition, 'new');
      // v1.5.8: the Honda dealer's vehicle is a Honda (its video is the pre-rendered Elisha video, never the Hero ride).
      assert.equal(usesHeroTemplate(f.vehicle, 'video'), d.key === 'tw', d.key);
      const cap = instagramCaption({ name: 'Priya D.', vehicle: f.vehicle, dealer: s.dealer, oem: oemFor(f.vehicle, s.dealer), category: fileCategory(f) }, ON);
      const text = [cap.opening, cap.hashtags, ...cap.locked].join(' ');
      if (d.product !== 'twoWheeler') assert.doesNotMatch(text, NOT_TW_WORDS, `${d.key}: ${text}`);
      assert.ok(oemFor(f.vehicle, s.dealer).kind !== 'blocked', d.key);
      if (d.product !== 'twoWheeler') for (const line of [headline(null, f.vehicle), modelLine(f.vehicle), vehicleLabel(f.vehicle)]) assert.doesNotMatch(line, NOT_TW_WORDS, line);
    }
    assert.equal(s.creatives.filter((c) => c.status === 'ready').length, 1);
  }
  assert.equal(newVehicleTag('car', ON), '#NewCar');
  assert.equal(newVehicleTag('cv', ON), '#NewCommercialVehicle');
  assert.equal(newVehicleTag('twoWheeler', ON), '#NewRide');
});

test('flag off: delivery hashtags and seeds are the v1.5.4 ones', () => {
  for (const c of ['twoWheeler', 'car', 'cv', undefined] as const) assert.equal(newVehicleTag(c, OFF), '#NewRide');
  const s = seedDeliveryState('9876502222');
  const f = s.files['CR-20417']!;
  assert.match(instagramCaption({ name: null, vehicle: f.vehicle, dealer: s.dealer, oem: oemFor(f.vehicle, s.dealer), category: 'car' }, OFF).hashtags, /^#NewRide /);
  assert.equal(s.dealer.name, 'Sai Motors');
  assert.equal(s.dealer.place, 'Thane West');
});

/* ---------------- Voice: the dealer's one product ---------------- */

const said = (t: string) => localCommand(t, matchCommand(t), 1);

test('demo voice: another product is answered "<Dealer> deals in new <product> loans only."; the dealer\'s own goes through', () => {
  const [tw, car, cv] = DEMO_DEALERS as [typeof DEMO_DEALERS[0], typeof DEMO_DEALERS[0], typeof DEMO_DEALERS[0]];
  assert.equal(demoProductReply(said('car loan'), tw, ON), 'Shree Auto Mall deals in new two-wheeler loans only.');
  assert.equal(demoProductReply(said('two wheeler loan'), car, ON), 'Sai Motors deals in new car loans only.');
  assert.equal(demoProductReply(said('new bike loan'), cv, ON), 'Deccan Commercial Vehicles deals in new commercial vehicle loans only.');
  assert.equal(demoProductReply(said('car loan'), cv, ON), 'Deccan Commercial Vehicles deals in new commercial vehicle loans only.');
  assert.equal(demoProductReply(said('two wheeler loan'), tw, ON), null);
  assert.equal(demoProductReply(said('car loan'), car, ON), null);
  for (const d of DEMO_DEALERS) assert.equal(demoProductReply(said('start new loan'), d, ON), null, d.key);
  // A truck / commercial vehicle loan named in words.
  assert.equal(spokenProductOf({ intent: 'START_NEW_LOAN', transcript: 'new truck loan' }), 'cv');
  assert.equal(demoProductReply({ intent: 'START_NEW_LOAN', transcript: 'new truck loan' }, car, ON), 'Sai Motors deals in new car loans only.');
  assert.equal(demoProductReply({ intent: 'START_NEW_LOAN', transcript: 'new commercial vehicle loan' }, cv, ON), null);
  // Not a loan start: a status question naming a product is never blocked.
  assert.equal(demoProductReply({ intent: 'SHOW_FILE_STATUS', transcript: 'car loan status' }, tw, ON), null);
});

test('flag off: no product guard', () => {
  for (const d of DEMO_DEALERS) for (const t of ['car loan', 'two wheeler loan', 'new bike loan']) assert.equal(demoProductReply(said(t), d, OFF), null);
});

/* ---------------- Zippy: no suggestion on its own ---------------- */

/** A detector that would offer shorts on first visits, idle time and validation errors (the full app's nudges). */
function triggers() {
  const d = new StuckDetector({ shortFor: screenToShort, onIntroduced: () => {} });
  d.setIntroduced([]);
  const out: unknown[] = [];
  out.push(d.navigate('Asset', 0, false));
  for (let t = 1000; t <= 120000; t += 1000) out.push(d.tick(t));
  out.push(d.validationError(121000, 'Asset'), d.validationError(122000, 'Asset'));
  return out.filter(Boolean);
}

test('demo: Zippy produces nothing by itself (no tip, no nudge, no idle clock, no celebration)', () => {
  const t = triggers();
  assert.ok(t.length > 0, 'the full-app detector does fire');
  for (const x of t) assert.equal(proactiveNudge(x, ON), null);
  assert.equal(proactiveTip('Ready when you are. Search by mobile starts a new loan in seconds.', ON), null);
  assert.equal(nudgeClockRuns(ON), false);
  assert.equal(routeMood('cheer', ON), 'idle');
  assert.equal(routeMood('happy', ON), 'idle');
});

test('flag off: Zippy keeps its proactive tips, nudges, idle clock and route moods', () => {
  const t = triggers();
  for (const x of t) assert.equal(proactiveNudge(x, OFF), x);
  assert.equal(proactiveTip('Ready when you are.', OFF), 'Ready when you are.');
  assert.equal(proactiveTip(null, OFF), null);
  assert.equal(nudgeClockRuns(OFF), true);
  assert.equal(routeMood('cheer', OFF), 'cheer');
  assert.equal(routeMood(undefined, OFF), undefined);
});
