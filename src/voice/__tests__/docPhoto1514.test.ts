/**
 * v1.5.14 (Gaurav, 10 Dec: "restore the live camera capture ... photo only"): the Docs step's "Asset delivery photo" is a
 * live camera photo again, on the loan's OWN document camera (route DocPhoto, LivePhotoCapture mode="doc"):
 *  - the Docs row (and "photo lo" / "take delivery photo" on Docs) opens DocPhoto, never DeliveryPhoto;
 *  - Use photo marks journey.docs.deliveryPhoto and goes back to Docs: no video step, no consent;
 *  - the delivery video routes stay unreachable from every loan step (DocPhoto included);
 *  - the separate video doors (Home card, Profile row, voice) still resolve and DeliveryPhoto still continues to
 *    DeliveryCreative;
 *  - demo: "Simulate photo" (demoDocPhotoSimulate) on the live view and on the camera-off card; full app: none.
 * Pure Node: screen wiring is checked on the source text (comments stripped), the logic on pure modules.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { demoBlocksCommand, demoDocPhotoSimulate, demoMaskLoginOtp, demoRewriteCommand, isDemoHiddenRoute, DEMO_HIDDEN_ROUTES } from '../../config/demo';
import { DEMO_DEALERS } from '../../config/demoDealers';
import { DISBURSAL_DOCS, DOC_PHOTO_LABEL, DOC_PHOTO_ROUTE, docAction, docControl } from '../../config/disbursalDocs';
import { seedDemoDeliveryState } from '../../services/deliveryCreatives';
import {
  DELIVERY_VIDEO_ROUTES, deliveryEntryRoute, deliveryExit, isLoanJourneyRoute, LOAN_JOURNEY_ROUTES, resolveDeliveryEntry,
} from '../../services/deliveryEntry';
import { deliveryLocalCommand, deliveryTarget, parseDeliveryQuery } from '../deliveryVoice';
import { COMMAND_CATALOG } from '../commandCatalog.generated';
import { matchCommand } from '../intentMatcher';

const ROOT = process.cwd();
const src = (p: string) => readFileSync(join(ROOT, 'src', p), 'utf8');
const code = (p: string) => src(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const ALL_PHRASES = ['photo lo', 'delivery photo lo', 'take delivery photo', 'take photo', 'photo lijiye', 'dobara lo', 'photo theek hai',
  'banner banao', 'meri videos dikhao', 'Ramesh ka video', 'Elisha ka video', 'post karo', 'share karo', 'consent sunao',
  'delivery video', 'make delivery video', 'instagram video', 'insta reel'];

/* ---------------- the Docs row ---------------- */

test('Docs row "Asset delivery photo" → the document camera (DocPhoto): live photo copy, camera icon, "Take photo"', () => {
  const dp = DISBURSAL_DOCS.find((d) => d.key === 'deliveryPhoto')!;
  assert.equal(dp.sub, 'Live photo: customer with the vehicle');
  assert.equal(dp.icon, 'camera-outline');
  assert.equal(docAction('deliveryPhoto'), 'camera');
  assert.deepEqual(docControl('deliveryPhoto'), { icon: 'camera', label: 'Take photo', a11y: 'Tap to take the live photo' });
  assert.deepEqual(docControl('invoice'), { icon: 'tray-arrow-up', label: 'Upload', a11y: 'Tap to upload' });
  const docs = code('screens/DocsScreen.tsx');
  assert.match(docs, /if \(docAction\(k\) === 'camera'\) \{ nav\.navigate\(DOC_PHOTO_ROUTE\); return; \}/);
  assert.match(docs, /accessibilityLabel=\{`\$\{d\.title\}\. \$\{done \? .*: ctl\.a11y\}`\}/);
  // A done photo row can be retaken (opens the camera again); a done upload row does nothing.
  assert.match(docs, /onPress=\{\(\) => \(!done \|\| docAction\(d\.key\) === 'camera'\) && upload\(d\.key\)\}/);
  assert.equal(DOC_PHOTO_ROUTE, 'DocPhoto');
  // Registered in every build (not behind shown()/a demo feature), a loan step, never hidden.
  const nav = code('navigation/RootNavigator.tsx');
  assert.match(nav, /\n\s*<Stack\.Screen name="DocPhoto" component=\{DocPhotoScreen\}/);
  assert.match(code('navigation/types.ts'), /DocPhoto: undefined;/);
  assert.equal(isDemoHiddenRoute('DocPhoto', true), false);
  assert.ok(!DEMO_HIDDEN_ROUTES.includes('DocPhoto'));
  assert.ok(LOAN_JOURNEY_ROUTES.includes('DocPhoto'));
  assert.ok(isLoanJourneyRoute('DocPhoto'));
  assert.ok(!DELIVERY_VIDEO_ROUTES.includes('DocPhoto'));
  // Zippy / tutorial context: the Docs step.
  assert.match(code('components/assistant/tips.ts'), /DocPhoto: 'docs'/);
  assert.match(code('tutorial/shortMap.ts'), /DocPhoto: 'docs-disbursal'/);
});

/* ---------------- Use photo / Close ---------------- */

test('DocPhoto: Use photo marks the Docs row done and returns to Docs; Close returns without marking; no video, no consent', () => {
  const s = code('screens/DocPhotoScreen.tsx');
  assert.match(s, /update\(\{ docs: \{ \.\.\.journey\.docs, deliveryPhoto: true \} \}\);/);
  assert.match(s, /haptic\.success\(\);\s*\n\s*toDocs\(\);/);
  assert.match(s, /if \(below === 'Docs'\) nav\.goBack\(\);\s*\n\s*else nav\.dispatch\(StackActions\.replace\('Docs'\)\);/);
  assert.match(s, /onClose=\{toDocs\}/);
  assert.match(s, /<LivePhotoCapture mode="doc" consent=\{\{ label: DOC_PHOTO_LABEL, tone: 'neutral' \}\}/);
  // The Close path never marks the doc (only `use` writes docs).
  assert.equal((s.match(/deliveryPhoto: true/g) ?? []).length, 1);
  for (const bad of ['DeliveryCreative', 'VideoPlayer', 'DeliveryPhoto\'', 'afterCapture', 'consentActive', 'consents', 'Customer agreed', 'withConsent', 'withFile', 'withDemoConsent',
    'ensureDemoDeliveryConsent', 'useDeliveryExit', 'Make delivery video', 'video']) {
    assert.ok(!s.includes(bad), bad);
  }
  // The photo is kept on the loan's delivery file only when that file exists (withPhoto is a no-op otherwise).
  assert.match(s, /updateDelivery\(session, \(s\) => withPhoto\(s, loanId, \{/);
  assert.equal(DOC_PHOTO_LABEL, 'Loan document photo');
  assert.doesNotMatch(DOC_PHOTO_LABEL, /consent|agree|video/i);
  // LivePhotoCapture's doc copy says nothing about consent / video / banner / poster.
  const lpc = code('components/library/LivePhotoCapture.tsx');
  for (const t of ["'Retake if it is dark or blurred.'", "'Keep the customer and the vehicle inside the yellow frame.'",
    "'The photo goes to the loan file as the asset delivery proof.'"]) {
    assert.ok(lpc.includes(t), t);
    assert.doesNotMatch(t, /consent|agree|video|banner|poster/i);
  }
  assert.match(lpc, /\{doc \? 'The photo goes to the loan file as the asset delivery proof\.' : 'By using this photo you confirm/);
  // The video flow's "Use demo photo" pill is not drawn on the document camera.
  assert.match(lpc, /DEMO_DELIVERY_ENTRY\.demoPhoto && !doc \? <DemoPhotoPill/);
  assert.match(lpc, /demoCameraFallback\(\) && !doc \?/);
});

/* ---------------- the video flow stays out of the loan journey ---------------- */

test('the delivery video routes stay unreachable from every loan step (DocPhoto included), by voice and by Back', () => {
  for (const screen of LOAN_JOURNEY_ROUTES) {
    for (const t of ALL_PHRASES) {
      const q = parseDeliveryQuery(t, true);
      if (!q) continue;
      const r = deliveryTarget(q, screen, true, true);
      if (r) {
        assert.ok(!DELIVERY_VIDEO_ROUTES.includes(r.route), `${t} on ${screen} → ${r.route}`);
        assert.ok(r.route !== 'Home' && r.filter !== 'dv_entry', `${t} on ${screen} → the video door`);
        assert.ok(['Docs', 'DocPhoto'].includes(screen), `${t} on ${screen} acts`);
      }
    }
  }
  // "make delivery video" on a loan step: nothing (v1.5.13 sent it Home → the video).
  for (const screen of ['Docs', 'DocPhoto', 'Disbursal', 'Esign', 'Asset']) {
    for (const t of ['delivery video', 'make delivery video', 'instagram video']) assert.equal(deliveryTarget(parseDeliveryQuery(t, true)!, screen, true, true), null, `${t} on ${screen}`);
  }
  // Back / Close from a video screen with the document camera below → Home, never DocPhoto / Docs.
  for (const v of DELIVERY_VIDEO_ROUTES) assert.equal(deliveryExit(['Home', 'Esign', 'Docs', 'DocPhoto', v]), 'Home', v);
  // Docs and DocPhoto never name a video route.
  for (const f of ['screens/DocsScreen.tsx', 'screens/DocPhotoScreen.tsx']) {
    const s = code(f);
    for (const r of DELIVERY_VIDEO_ROUTES) assert.ok(!s.includes(`'${r}'`), `${f}: ${r}`);
  }
});

/* ---------------- voice on Docs ---------------- */

test('voice on Docs: "photo lo" / "take delivery photo" open ONLY the document camera; shot / retake / use on DocPhoto', () => {
  for (const t of ['photo lo', 'take delivery photo', 'delivery photo lo', 'photo lijiye', 'take photo']) {
    const q = parseDeliveryQuery(t, true);
    assert.ok(q, t);
    assert.deepEqual(deliveryTarget(q, 'Docs', true, true), { route: 'Docs', filter: 'delivery_photo' }, t);
    const cmd = deliveryLocalCommand(t, deliveryTarget(q, 'Docs', true, true)!);
    assert.equal(demoBlocksCommand(cmd, 'Docs', true), false, t);
    assert.equal(demoRewriteCommand(cmd, 'Docs', true), cmd, t);
  }
  // The rest of the delivery phrases do nothing on Docs.
  for (const t of ['dobara lo', 'photo theek hai', 'meri videos dikhao', 'Ramesh ka video', 'post karo']) {
    assert.equal(deliveryTarget(parseDeliveryQuery(t, true)!, 'Docs', true, true), null, t);
  }
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('photo lo')!, 'DocPhoto'), { route: 'DocPhoto', filter: 'dv_shoot' });
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('dobara lo')!, 'DocPhoto'), { route: 'DocPhoto', filter: 'dv_retake' });
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('photo theek hai')!, 'DocPhoto'), { route: 'DocPhoto', filter: 'dv_use' });
  const use = deliveryLocalCommand('photo theek hai', deliveryTarget(parseDeliveryQuery('photo theek hai')!, 'DocPhoto')!);
  assert.equal(demoBlocksCommand(use, 'DocPhoto', true), false);
  // Off the document screens the shot phrases never reach DocPhoto.
  for (const screen of ['Home', 'Profile', 'Disbursal', 'DeliveryPhoto']) {
    const r = deliveryTarget(parseDeliveryQuery('photo lo')!, screen);
    assert.ok(!r || r.route !== 'DocPhoto', screen);
  }
  // The server's TAKE_DELIVERY_PHOTO still lands on Docs (filter delivery_photo) → the same upload() → DocPhoto.
  const cat = COMMAND_CATALOG as unknown as { actions: Record<string, { route?: string; filter?: string }> };
  assert.deepEqual(cat.actions.TAKE_DELIVERY_PHOTO, { type: 'navigate', route: 'Docs', filter: 'delivery_photo' });
  assert.match(code('screens/DocsScreen.tsx'), /draft\?\.filter !== 'delivery_photo'\) return;\s*\n\s*voiceDraft\.consume\(\);\s*\n\s*if \(!journey\.docs\.deliveryPhoto\) void upload\('deliveryPhoto'\);/);
  assert.match(code('voice/applyCommand.ts'), /'DocPhoto',/);
});

/* ---------------- the separate video doors ---------------- */

test('the separate video doors still resolve, and the video camera still continues to DeliveryCreative', () => {
  for (const d of DEMO_DEALERS) {
    const e = resolveDeliveryEntry(seedDemoDeliveryState(d));
    assert.ok(e, d.key);
    assert.ok(DELIVERY_VIDEO_ROUTES.includes(deliveryEntryRoute(e, 1).route), d.key);
  }
  for (const t of ['delivery video', 'make delivery video', 'instagram video']) {
    for (const screen of ['Home', 'Profile', 'Payouts', 'Cases']) {
      assert.deepEqual(deliveryTarget(parseDeliveryQuery(t, true)!, screen, true, true), { route: 'Home', filter: 'dv_entry' }, `${t} on ${screen}`);
    }
  }
  const photo = code('screens/DeliveryPhotoScreen.tsx');
  assert.match(photo, /if \(d\.kind === 'review'\) nav\.dispatch\(StackActions\.replace\('DeliveryCreative', \{ loanId \}\)\);/);
  assert.match(photo, /onClose=\{exit\}/);
  assert.doesNotMatch(photo, /mode="doc"/);
  assert.doesNotMatch(photo, /deliveryPhoto: true/);
});

/* ---------------- demo gate ---------------- */

test('gate: demo → "Simulate photo" on the document camera (live view + camera-off card); full app → none', () => {
  assert.deepEqual(demoDocPhotoSimulate(true), { simulate: true, label: 'Simulate photo' });
  assert.equal(demoDocPhotoSimulate(false).simulate, false);
  const s = code('screens/DocPhotoScreen.tsx');
  assert.match(s, /simulate=\{DEMO_DOC_PHOTO\.simulate \? \{ label: DEMO_DOC_PHOTO\.label \} : null\}/);
  const lpc = code('components/library/LivePhotoCapture.tsx');
  // Twice: the camera-off / denied card and the live view (under the shutter), both → simulateShot → the review.
  assert.equal((lpc.match(/<Button label=\{simulate\.label\} icon="image-outline" variant="secondary" onPress=\{simulateShot\}/g) ?? []).length, 2);
  assert.match(lpc, /const simulateShot = \(\) => \{ if \(busy\) return; setNoCam\(true\); setShot\(\{ \.\.\.PLACEHOLDER, capturedAtMs: Date\.now\(\) \}\); \};/);
  // The live-view button is outside any camera-works condition (shown whether the camera works or not).
  assert.match(lpc, /\{simulate \? <Button label=\{simulate\.label\}[^\n]*\n[^\n]*\/> : null\}/);
});

/* ---------------- v1.5.14 audit (A11): offline voice routing probes ---------------- */

test('audit A11: offline phrase routing — scan QR, search by mobile, payouts, cases, portfolio, RC, help, delivery video, doc photo', () => {
  const want: [string, string][] = [
    ['search by mobile', 'SEARCH_MOBILE_NUMBER'], ['open payouts', 'OPEN_PAYOUTS'], ['show cases', 'OPEN_CASES'],
    ['open portfolio', 'OPEN_PORTFOLIO'], ['open help', 'OPEN_HELP'],
  ];
  for (const [t, intent] of want) assert.equal(matchCommand(t).intent, intent, t);
  // "scan qr" is the catalogue's START_QR_JOURNEY phrase ("Scan QR" / "scan QR code" are SCAN_QR): both open ScanQr.
  const acts = (COMMAND_CATALOG as unknown as { actions: Record<string, { route?: string }> }).actions;
  for (const t of ['scan qr', 'scan qr code']) assert.equal(acts[matchCommand(t).intent]?.route, 'ScanQr', t);
  assert.equal(matchCommand('rc pendency').intent, 'SHOW_RC_PENDENCY');
  // Delivery video: the phone's own reading (Home / Profile → the door; a loan step → nothing).
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('delivery video', true)!, 'Home', true, true), { route: 'Home', filter: 'dv_entry' });
  assert.equal(deliveryTarget(parseDeliveryQuery('make delivery video', true)!, 'Disbursal', true, true), null);
  // Take delivery photo: Docs only.
  assert.deepEqual(deliveryTarget(parseDeliveryQuery('take delivery photo', true)!, 'Docs', true, true), { route: 'Docs', filter: 'delivery_photo' });
  assert.equal(deliveryTarget(parseDeliveryQuery('take delivery photo', true)!, 'Home', true, true), null);
});

/* ---------------- v1.5.14 audit fixes ---------------- */

test('audit fix A1: dealer login OTP drawn as dots in the demo (gate), digits in the full app; autofill / auto-verify unchanged', () => {
  assert.equal(demoMaskLoginOtp(true), true);
  assert.equal(demoMaskLoginOtp(false), false);
  assert.match(code('components/ui.tsx'), /\{value\[i\] \? \(mask \? '•' : value\[i\]\) : ''\}/);
  const otp = code('screens/DealerOtpScreen.tsx');
  assert.match(otp, /<OtpInput label="Dealer login OTP" mask=\{DEMO_MASK_LOGIN_OTP\} value=\{otp\}/);
  assert.match(otp, /if \(v\.length === 6\) verify\(v\);/);
  // Only the dealer login OTP is masked (customer OTP / e-sign OTP unchanged).
  assert.doesNotMatch(code('screens/SearchMobileScreen.tsx'), /mask=/);
  assert.doesNotMatch(code('screens/EsignScreen.tsx'), /mask=/);
});

test('audit fix A13: the camera\'s stamp + controls block is reported as the footer, so the voice mic never covers Use photo / Simulate photo', () => {
  const lpc = code('components/library/LivePhotoCapture.tsx');
  assert.match(lpc, /<View onLayout=\{\(e\) => reportFooterHeight\(routeName, e\.nativeEvent\.layout\.height\)\}>\s*\n\s*<GlassBox kind="dark"/);
});
