/**
 * v1.5.13 — (1) "Simulate successful scan" is back on Scan QR (the small "Use demo QR" link is gone);
 * (2) the delivery video flow is out of loan onboarding (Gaurav: "let the make video functionality not come in loan
 * on-boarding flow let it be separate from loan onboarding"), demo AND full app:
 *  - Disbursal: no "Make delivery video" CTA, no delivery-video card;
 *  - Docs: "Asset delivery photo" is a plain upload like Invoice / Insurance (no live camera);
 *  - Search-by-mobile OTP step: no "Photo and video" consent box; OTP submit unchanged;
 *  - voice: no phrase said on a loan step opens the video flow;
 *  - the separate doors (Home card, Profile row, voice "delivery video") still resolve, and Back from the video flow
 *    never lands on a loan step.
 * Pure Node: the screens are React Native, so their wiring is checked on the source text; the logic on pure modules.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { demoCameraFallback, demoDeliveryEntry, demoScanQrSimulate } from '../../config/demo';
import { DEMO_MODE } from '../../config/phases';
import { DEMO_DEALERS, demoSession } from '../../config/demoDealers';
import { DISBURSAL_DOCS, DOC_PHOTO_ROUTE, DOC_TAKE, DOC_UPLOAD, docAction } from '../../config/disbursalDocs';
import { seedDemoDeliveryState } from '../../services/deliveryCreatives';
import {
  DELIVERY_VIDEO_ROUTES, deliveryEntryRoute, deliveryExit, isLoanJourneyRoute, LOAN_JOURNEY_ROUTES, resolveDeliveryEntry,
} from '../../services/deliveryEntry';
import { resolveOfferFromQr } from '../../services/offers';
import { controlSamples, glassBase, parseColor } from '../../theme/glass';
import { deliveryTarget, parseDeliveryQuery } from '../deliveryVoice';

const ROOT = process.cwd();
const src = (p: string) => readFileSync(join(ROOT, 'src', p), 'utf8');
/** Source without comments (so a "was: …" note never satisfies / breaks an assertion). */
const code = (p: string) => src(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

function lum(hex: string): number {
  const [r, g, b] = parseColor(hex);
  const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const INK = '#121212', SCANNER_BG = '#0E0E10';

/* ---------------- Task 1: Scan QR ---------------- */

test('Scan QR: one full-width "Simulate successful scan" Button, no "Use demo QR" link, same handler', () => {
  const s = code('screens/ScanQrScreen.tsx');
  assert.match(s, /<Button label="Simulate successful scan" variant=\{demoScanQrSimulate\(\)\.variant\} icon="qrcode-scan" onPress=\{\(\) => resolve\('MOCK_SIGNED_TOKEN'\)\}/);
  assert.doesNotMatch(s, /Use demo QR/);
  assert.doesNotMatch(s, /demoCameraFallback/);
  // Drawn in the footer, after "Search by mobile instead", outside the camera / permission branch (always visible).
  const footer = s.slice(s.indexOf('reportFooterHeight(route'));
  assert.ok(footer.indexOf('Search by mobile instead') < footer.indexOf('Simulate successful scan'));
  assert.ok(s.indexOf('<PermissionCard') < s.indexOf('Simulate successful scan'));
});

test('Scan QR gate: demo → gold primary, full app → secondary (as before v1.5.9); demoCameraFallback unchanged', () => {
  assert.equal(demoScanQrSimulate(true).variant, 'primary');
  assert.equal(demoScanQrSimulate(false).variant, 'secondary');
  assert.equal(demoCameraFallback(true), true);
  assert.equal(demoCameraFallback(false), false);
  assert.match(code('components/library/LivePhotoCapture.tsx'), /demoCameraFallback/, '"Use demo photo" still uses it');
});

test('Scan QR contrast: gold glass on the dark scanner — ink label ≥ 4.5:1, button vs background ≥ 3:1', () => {
  const samples = controlSamples('gold', glassBase('gold'));
  for (const c of samples) {
    assert.ok(contrast(INK, c) >= 4.5, `ink on ${c}: ${contrast(INK, c).toFixed(2)}`);
    assert.ok(contrast(c, SCANNER_BG) >= 3, `${c} vs scanner: ${contrast(c, SCANNER_BG).toFixed(2)}`);
  }
});

test('Simulate → the signed-in demo dealer\'s own QR customer (4444 Elisha · Honda, 1111 Ramesh · Hero)', async () => {
  const want: Record<string, string> = { honda: 'Elisha', tw: 'Ramesh Kulkarni' };
  for (const d of DEMO_DEALERS.filter((x) => want[x.key])) {
    demoSession.set(d.mobile);
    const r = await resolveOfferFromQr('MOCK_SIGNED_TOKEN', d.product);
    assert.ok(r.ok, d.key);
    if (DEMO_MODE) assert.equal(r.ok && r.data.customerName, want[d.key], d.key);
  }
  demoSession.set(null);
  // Success continues to OfferReveal (then Vehicle & EMI), replacing the scanner.
  assert.match(code('screens/ScanQrScreen.tsx'), /startJourney\(r\.data\); nav\.dispatch\(StackActions\.replace\('OfferReveal'\)\)/);
});

/* ---------------- Task 2a: Disbursal ---------------- */

test('Disbursal: no video entry (no "Make delivery video", no video card, no demo consent), footer = Start next loan + cases', () => {
  const s = code('screens/DisbursalScreen.tsx');
  for (const bad of ['Make delivery video', 'DeliveryPhoto', 'DeliveryCreative', 'VideoPlayer', 'disbursalCard', 'AlertCard',
    'ensureDemoDeliveryConsent', 'withDemoConsent', 'useDelivery', 'movie-open-play', 'disbursalAlways']) {
    assert.ok(!s.includes(bad), bad);
  }
  // "Start next loan" is the primary (no variant) again; Cases done / all applications as ghost.
  assert.match(s, /<Button label="Start next loan" icon=\{DEMO_HIDE_SCAN_QR \? 'plus' : 'qrcode-scan'\} onPress=\{\(\) => nav\.navigate\('Home'\)\} \/>/);
  assert.match(s, /label="View cases done" variant="ghost"/);
  assert.match(s, /label="View all applications" variant="ghost"/);
  // Receipt, UTR copy and timeline untouched.
  for (const keep of ['CREDITED TO DEALER', 'copyUtr(d.utr', 'STEPS.map', 'DisbursalHero']) assert.ok(s.includes(keep), keep);
  assert.equal('disbursalAlways' in demoDeliveryEntry(true), false);
});

/* ---------------- Task 2b: Docs ---------------- */

test('Docs: "Asset delivery photo" opens the loan document camera (v1.5.14), never the video camera; the rest upload', () => {
  assert.deepEqual(DISBURSAL_DOCS.map((d) => d.key), ['invoice', 'insurance', 'deliveryPhoto']);
  const dp = DISBURSAL_DOCS.find((d) => d.key === 'deliveryPhoto')!;
  assert.equal(dp.title, 'Asset delivery photo');
  // v1.5.14: "Live photo: customer with the vehicle", camera icon, "Take photo" (v1.5.13: plain upload, no camera).
  assert.equal(dp.sub, 'Live photo: customer with the vehicle');
  assert.equal(dp.icon, 'camera-outline');
  assert.equal(docAction('deliveryPhoto'), 'camera');
  assert.equal(docAction('invoice'), 'upload');
  assert.equal(docAction('insurance'), 'upload');
  assert.equal(DOC_PHOTO_ROUTE, 'DocPhoto');
  assert.deepEqual(DOC_TAKE, { icon: 'camera', label: 'Take photo', a11y: 'Tap to take the live photo' });
  assert.deepEqual(DOC_UPLOAD, { icon: 'tray-arrow-up', label: 'Upload', a11y: 'Tap to upload' });
  const s = code('screens/DocsScreen.tsx');
  // Never the video flow's camera / creative / player, and no hidden-delivery switch.
  for (const bad of ['DeliveryPhoto', 'DeliveryCreative', 'VideoPlayer', 'LIVE_PHOTO', 'DEMO_HIDE_DELIVERY']) assert.ok(!s.includes(bad), bad);
  assert.match(s, /if \(docAction\(k\) === 'camera'\) \{ nav\.navigate\(DOC_PHOTO_ROUTE\); return; \}/);
  // The voice TAKE_DELIVERY_PHOTO (filter delivery_photo) goes through the same upload(), i.e. the document camera.
  assert.match(s, /if \(!journey\.docs\.deliveryPhoto\) void upload\('deliveryPhoto'\);/);
  assert.match(s, /disbursal\.uploadDisbursalDoc\(k\)/);
  // The row and the "don't release" banner stay.
  assert.match(s, /Upload invoice, insurance and delivery photo first/);
});

/* ---------------- Task 2c: OTP step ---------------- */

test('Search-by-mobile OTP step: no "Photo and video" consent box; Verify unchanged', () => {
  const s = code('screens/SearchMobileScreen.tsx');
  for (const bad of ['ConsentAtOtp', 'Photo and video', 'recordDeliveryConsent', 'demoDeliveryConsentDefault', 'dvAgree', 'dv_listen', 'CONSENT_SAVE_NOTE']) {
    assert.ok(!s.includes(bad), bad);
  }
  assert.match(s, /<Button label="Verify OTP & check offer" iconRight="arrow-right" onPress=\{\(\) => verify\(\)\} loading=\{loading\} disabled=\{otp\.length !== 6\} \/>/);
  assert.match(s, /offers\.verifyConsentAndFetchOffer\(mobile, code, product, condition\)/);
  assert.match(s, /startJourney\(r\.data\);\s*\n?\s*nav\.dispatch\(StackActions\.replace\('OfferReveal'\)\)/);
});

/* ---------------- Task 2c: voice / journey ---------------- */

test('voice: no delivery phrase said on a loan step opens the video flow; the shot works on the open camera only', () => {
  const phrases = ['photo lo', 'delivery photo lo', 'take delivery photo', 'dobara lo', 'photo theek hai', 'banner banao', 'meri videos dikhao',
    'Ramesh ka video', 'Elisha ka video', 'post karo', 'consent sunao'];
  for (const screen of LOAN_JOURNEY_ROUTES) {
    for (const t of phrases) {
      const q = parseDeliveryQuery(t, true);
      if (!q) continue;
      // v1.5.14: on Docs / DocPhoto the shot phrases open / drive the loan's own document camera; every other loan step:
      // null (v1.5.13: null everywhere). Never a delivery video route.
      const r = deliveryTarget(q, screen, true, true);
      if (r) {
        assert.ok(['Docs', 'DocPhoto'].includes(screen) && ['Docs', 'DocPhoto'].includes(r.route), `${t} on ${screen} → ${r.route}`);
        assert.ok(!DELIVERY_VIDEO_ROUTES.includes(r.route), `${t} on ${screen}`);
      }
    }
  }
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('photo lo')!, 'DeliveryPhoto'), { route: 'DeliveryPhoto', filter: 'dv_shoot' });
  assert.equal(deliveryTarget(parseDeliveryQuery('delivery photo lo')!, 'Home'), null);
});

test('journey: no video step in the step list; Docs / Disbursal are loan routes, the video screens are not', () => {
  const types = code('navigation/types.ts');
  const steps = types.slice(types.indexOf('export const JOURNEY_STEPS'), types.indexOf('export const FINAL_STEP_NEXT'));
  assert.doesNotMatch(steps, /video|delivery|creative/i);
  for (const r of ['ScanQr', 'SearchMobile', 'OfferReveal', 'Asset', 'FaceKyc', 'Mandate', 'Esign', 'Docs', 'Disbursal']) assert.ok(isLoanJourneyRoute(r), r);
  for (const r of [...DELIVERY_VIDEO_ROUTES, 'Home', 'Profile', 'MyCreatives']) assert.ok(!isLoanJourneyRoute(r), r);
  // Zippy / tutorial context of the video camera is not the loan's Docs step any more.
  assert.match(code('components/assistant/tips.ts'), /DeliveryPhoto: 'creatives'/);
  assert.match(code('tutorial/shortMap.ts'), /DeliveryPhoto: null/);
});

/* ---------------- Task 2d: the separate doors ---------------- */

test('separate doors still resolve: every demo dealer → a video route; Home card, Profile row and voice wired', () => {
  for (const d of DEMO_DEALERS) {
    const e = resolveDeliveryEntry(seedDemoDeliveryState(d));
    assert.ok(e, d.key);
    const r = deliveryEntryRoute(e, 1);
    assert.ok(DELIVERY_VIDEO_ROUTES.includes(r.route), `${d.key} → ${r.route}`);
  }
  assert.match(code('screens/HomeScreen.tsx'), /<DeliveryEntryCard entry=\{dvEntry\.entry\} onOpen=\{dvEntry\.open\} onMakeNew=\{dvEntry\.makeNew\} \/>/);
  assert.match(code('screens/ProfileScreen.tsx'), /label: 'Delivery videos', go: dvEntry\.open/);
  for (const t of ['delivery video', 'make delivery video', 'instagram video']) {
    assert.deepEqual(deliveryTarget(parseDeliveryQuery(t, true)!, 'Home', true, true), { route: 'Home', filter: 'dv_entry' }, t);
    assert.deepEqual(deliveryTarget(parseDeliveryQuery(t, true)!, 'Profile', true, true), { route: 'Home', filter: 'dv_entry' }, t);
  }
});

test('Back / Close from the video flow: back to Home / Profile, never a loan step', () => {
  assert.equal(deliveryExit(['Home', 'VideoPlayer']), 'back');
  assert.equal(deliveryExit(['Home', 'Profile', 'VideoPlayer']), 'back');
  assert.equal(deliveryExit(['Home', 'DeliveryPhoto']), 'back');
  assert.equal(deliveryExit(['Home', 'Profile', 'DeliveryCreative']), 'back');
  assert.equal(deliveryExit(['Home', 'VideoPlayer', 'DeliveryPhoto']), 'back'); // "Make a new one" from the player
  for (const loan of LOAN_JOURNEY_ROUTES) {
    for (const v of DELIVERY_VIDEO_ROUTES) assert.equal(deliveryExit(['Home', 'Asset', loan, v]), 'Home', `${loan} → ${v}`);
  }
  assert.equal(deliveryExit(['VideoPlayer']), 'Home');
  // The video screens leave through useDeliveryExit (DeliveryPhoto's close and "Use photo" without consent included).
  const photo = code('screens/DeliveryPhotoScreen.tsx');
  assert.ok(!photo.includes('nav.goBack()'), 'DeliveryPhoto: no raw goBack');
  assert.match(photo, /else exit\(\);/);
  assert.match(photo, /onClose=\{exit\}/);
  assert.ok(!photo.includes('deliveryPhoto: true'), 'the video camera no longer marks the loan Docs row');
  const creative = code('screens/DeliveryCreativeScreen.tsx');
  assert.ok(!creative.includes('nav.goBack()'), 'DeliveryCreative: no raw goBack');
  assert.ok(!creative.includes('assistant="docs"'));
  assert.match(code('screens/DeliveryPlayer.tsx'), /const back = \(\) => \{ if \(nav\.canGoBack\(\)\) exit\(\); else toList\(\); \};/);
});
