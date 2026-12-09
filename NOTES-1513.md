# v1.5.13-demo: "Simulate successful scan" back on Scan QR, delivery video taken out of loan onboarding

Base: v1.5.12-demo (30e89ab). Branch `demo-mode-1513`. versionName `1.5.13-demo`, versionCode 40, iOS build 40.

## 1. Scan QR: "Simulate successful scan"

**RCA (checked against git).** Commit 6962b45 (demo-mode-159, v1.5.9-demo, "un-hide Scan QR journey for all demo
dealers") changed the footer of `src/screens/ScanQrScreen.tsx`. Before that commit the footer always drew
`<Button label="Simulate successful scan" variant="secondary" icon="qrcode-scan" onPress={() => resolve('MOCK_SIGNED_TOKEN')} />`.
The commit wrapped it in `{demoCameraFallback() ? <small underlined "Use demo QR" PressableScale> : <Simulate Button>}`.
`demoCameraFallback()` (`src/config/demo.ts`) returns `DEMO_MODE`, which is `true`. So every demo build from v1.5.9 on
showed only the small "Use demo QR" link (NOTES-159.md, "Scanner" paragraph). No commit from 1.5.10 to 1.5.12 touched
ScanQrScreen.tsx (`git log 6962b45..30e89ab -- src/screens/ScanQrScreen.tsx` is empty). The v1.5.12 glass pass did not
cause this.

**Fix.**
- The footer always draws a full-width `Button` labelled **"Simulate successful scan"** (icon `qrcode-scan`) under
  "Search by mobile instead". It sits outside the camera / permission branch, so it shows with the camera working,
  denied or absent ("Camera access is off" card, web export, emulator).
- It calls the same `resolve('MOCK_SIGNED_TOKEN')`. In the demo that gives the signed-in dealer's own QR customer
  (`demoQrOffer`): 4444 gets Elisha · Honda Activa 6G, 1111 gets Ramesh · Hero Splendor+. It then goes to OfferReveal and
  on to Vehicle & EMI.
- The small "Use demo QR" link is removed (it had the same handler). `demoCameraFallback` is unchanged:
  LivePhotoCapture's "Use demo photo" still uses it.
- Gate: `demoScanQrSimulate()` in `src/config/demo.ts`. Demo: `variant: 'primary'`, the gold glass CTA with an ink label.
  Full app: `'secondary'`, the same as before v1.5.9.
- Contrast on the dark scanner (`#0E0E10`): ink on gold glass is ≥ 4.5:1 and the gold button against the background is
  ≥ 3:1 at every sampled stop. This is asserted in `loanFlowNoVideo1513.test.ts`. The primary gold does not clash: it
  reads as the main action under the white frost "Search by mobile instead". No other variant was needed.

## 2. Delivery video taken out of loan onboarding (demo AND full app)

Gaurav: "let the make video functionality not come in loan on-boarding flow let it be separate from loan onboarding".

**What was in the loan flow (RCA):**
1. Disbursal success: a "Make delivery video" primary footer button and a delivery-video AlertCard (`disbursalCard`,
   tones success / warning). In the demo, `DEMO_DELIVERY_ENTRY.disbursalAlways` also recorded a demo consent so that the
   video was always offered (`ensureDemoDeliveryConsent` + `withDemoConsent`).
2. Docs: the "Asset delivery photo" row opened `DeliveryPhoto` (the live delivery camera). After the photo it went on to
   DeliveryCreative and the video. The voice `TAKE_DELIVERY_PHOTO` (Docs, filter `delivery_photo`) also opened the camera.
3. Search-by-mobile OTP step: a "Photo and video" consent box (`ConsentAtOtp`, ticked by default in the demo through
   `demoDeliveryConsentDefault`). Verify recorded a delivery consent (`recordDeliveryConsent`). Voice "consent sunao"
   (`dv_listen`) read it aloud.
4. Voice (`src/voice/deliveryVoice.ts`): "photo lo" on Docs and "delivery photo lo" from any screen opened DeliveryPhoto.
   The "anywhere" phrases ("Ramesh ka video", "meri videos dikhao") also worked on loan steps.
5. Context leaks: DeliveryPhoto marked the loan's Docs row done (`docs.deliveryPhoto = true`). DeliveryPhoto and
   DeliveryCreative used the Docs Zippy context (`assistant="docs"`, tips `DeliveryPhoto: 'docs'`) and the Documents
   tutorial short. Copy said "Take the delivery photo on the Docs step".
6. Not affected: `JOURNEY_STEPS` (StepProgress) has no video step. `applyCommand.ts` only lists the allowed routes. The
   only other route to DeliveryPhoto / DeliveryCreative outside the delivery screens is HomeScreen's pending-video nudge,
   and that is on Home and gated off in the demo.

**Changes:**
- `DisbursalScreen.tsx`: the video CTA, the video card, the demo consent and the `useDelivery` read are all removed. The
  footer is "Start next loan" (primary), plus "View cases done" in the demo or "View all applications" in the full app.
  The receipt, UTR copy, timeline and hero are unchanged. The `disbursalAlways` key is removed from `DemoDeliveryEntry`.
- `DocsScreen.tsx` + new `src/config/disbursalDocs.ts` (pure): every row, including "Asset delivery photo", is the same
  mock `disbursal.uploadDisbursalDoc`. Each row has the tray-arrow-up "Upload" control and the "Tap to upload" a11y label.
  The delivery photo subtitle is "Photo: customer with the vehicle" (no "Live photo"), with an image icon instead of a
  camera icon. The row and the "Don't release the vehicle yet" banner stay. Voice `TAKE_DELIVERY_PHOTO` now runs the
  plain upload.
- `SearchMobileScreen.tsx`: the ConsentAtOtp box, its save note, its Listen read-out, the `dv_listen` branch and
  `recordDeliveryConsent` at Verify are removed. OTP entry, the 6-digit Verify enable rule,
  `verifyConsentAndFetchOffer` and the `replace('OfferReveal')` are unchanged. Only the helper caption changed, from
  "…Tap Verify when they have chosen below." to "…Then tap Verify.". The separate video doors record their own demo
  consent (`ensureDemoDeliveryConsent` / `withDemoConsent`).
- `deliveryVoice.ts`: `shoot` ("photo lo" / "delivery photo lo") acts only on the open DeliveryPhoto camera. It never
  acts on Docs and has no "anywhere" scope. `listen` has no screen. A phrase said on any loan route (`LOAN_JOURNEY_ROUTES`:
  ScanQr, SearchMobile, Offer, OfferReveal, Asset, FaceKyc, Mandate, Esign, Docs, Disbursal) returns null and is left to
  the other voice paths. The exception is the separate-entry phrases ("delivery video" / "make delivery video" /
  "instagram video"), which still go to Home `dv_entry`.
- Back stack: `deliveryExit(stack)` in `services/deliveryEntry.ts` (pure) with the `useDeliveryExit()` hook in
  `components/DeliveryEntryCard.tsx`. DeliveryPhoto's Close and its "Use photo" without consent, DeliveryCreative's
  Back, and the player's Close all go back when the screen below is not a loan step (Home, Profile, My creatives,
  another video screen). Otherwise they `navigate('Home')`. DeliveryPhoto no longer touches the loan's Docs row.
- Context: the DeliveryPhoto / DeliveryCreative Zippy context is `creatives`. DeliveryPhoto has no tutorial short
  (`shortMap`). The copy in AssistantSheet, MyCreativesList and the Home empty state no longer points at the Docs step.
- Kept: `startQrDelivery` still records the demo QR consent as data only. No loan screen reads it. The separate doors
  may pick it up. `disbursalCard` stays in services because the tests use it for delivery-state logic.

**Separate doors (unchanged, verified):** the Home "Delivery video" card (`DeliveryEntryCard`, "Make a new one"), the
Profile → "Delivery videos" row, and the voice "delivery video" / "make delivery video" / "instagram video". All go
through `resolveDeliveryEntry` → `deliveryEntryRoute`. Checked on the web export:
- Home card → player → Close → Home.
- After starting a QR loan, Home → "Make a new one" → camera Close → Home (not Vehicle & EMI).
- Profile row → player → Close → Profile.

Full app (flag off): those doors are demo gates (`DEMO_DELIVERY_ENTRY`). With Disbursal and Docs no longer opening the
flow, the full app has no door into the delivery video until a non-demo door is added.

## 3. Tests

New: `src/voice/__tests__/loanFlowNoVideo1513.test.ts` (added to `tsconfig.voicetest.json`) covers:
- the Scan QR button, gate and contrast;
- Simulate → 1111 Ramesh / 4444 Elisha;
- no video entry on Disbursal;
- Docs delivery photo as a plain upload;
- no photo/video consent at the OTP step, with Verify unchanged;
- voice on loan steps;
- no video step in JOURNEY_STEPS;
- the separate doors still resolve;
- Back never lands on a loan step.

Changed assertions:
- `deliveryVoice.test.ts` scope test:
  - `photo lo` on Docs was `DeliveryPhoto/dv_shoot`, now `null`.
  - `delivery photo lo` on Disbursal was `DeliveryPhoto`, now `null`. On Home it is also `null`.
  - `consent sunao` on SearchMobile was `dv_listen`, now `null`.
  - `photo lo` on DeliveryPhoto is `dv_shoot` (new).
  - Reason: the camera and the OTP consent box are no longer in the loan journey.
- `demoMode.test.ts`:
  - The flag-off test builds its dv_shoot command on DeliveryPhoto instead of Docs, because Docs no longer yields one.
  - The v1.5.7 test was titled "photo lo opens the live camera" from Docs/Home. It now asserts null on Docs/Home and the
    shot on the open camera (not blocked, not rewritten).
- `demoQr.test.ts`:
  - The QR-journey test title / message no longer says "Disbursal CTA", because no loan screen shows that card. The
    state logic is unchanged.
  - The Search-by-mobile test was "box ticked by default records an agreed consent". It now asserts that nothing is
    recorded at the OTP and that `withDemoConsent` (the separate door) still makes the path reach the video.
- `deliveryEntry1512.test.ts`: comment and title only (Disbursal is no longer a door).

Results (DEMO_MODE true): `npx tsc --noEmit` passes. `npm run test:voice` 652/652 (the 'matcher is fast' flake did not
fire). The Honda 4444 walker ("NO string anywhere … /hero|splendor|xtreme|vida/i") passes with 0 hits.
Flag off (DEMO_MODE false, then restored): tsc passes. test:voice 650/652. The two failures are the deliberate "the
committed build is the demo build" and the known "matcher is fast" timing flake. `phases.ts` is unchanged in the commit.

## 4. Screenshots

`/workspace/demo-mode-1513/`: 01–15 as briefed plus `contact-sheet.png` (Pillow). Web export at 390x844, served on 8096
by `tools/spa_server_range.py` (started and stopped for this run).

## 5. How to turn things off

- Simulate button colour: `demoScanQrSimulate()` (demo `primary` → set it to `'secondary'` for the pre-v1.5.9 look). The
  button itself is shown in every build, as it was before v1.5.9.
- Delivery video in loan onboarding: removed in both builds on purpose, so there is no switch. To bring it back, revert
  the Disbursal / Docs / SearchMobile / deliveryVoice hunks of this commit.
- Separate doors: `demoDeliveryEntry()` (`homeCard`, `toolsRow`, `voice`, `demoPhoto`, `ensureConsent`), as in v1.5.12.
- Everything demo: `DEMO_MODE` in `src/config/phases.ts`.
