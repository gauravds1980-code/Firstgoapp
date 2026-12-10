# v1.5.14-demo: live camera photo for the Docs "Asset delivery photo" (photo only) + feature audit fixes

Base: v1.5.13-demo (de2fdcd). Branch `demo-mode-1514`. versionName `1.5.14-demo`, versionCode 41, iOS build 41.
APK not built in this run (Gaurav reviews the audit first).

## 1. Docs "Asset delivery photo" is a live camera photo again (Gaurav, 10 Dec: "restore the live camera capture ... photo only")

**RCA.** From v1.5.0 to v1.5.12, the Docs row opened `DeliveryPhoto`, which is the delivery video flow's camera. "Use photo" then went
on to DeliveryCreative and the video. v1.5.13 took the video out of onboarding by turning the row into a plain mock
upload (`config/disbursalDocs.ts`, `DocsScreen.tsx`), and that also removed the live camera.

**Fix: a separate route for the loan document's own camera.** The new route is `DocPhoto` (`screens/DocPhotoScreen.tsx`). It reuses
`LivePhotoCapture` with a new `mode="doc"`:
- The screen has the back camera, the guide frame, the stamp strip (time / place / accuracy), the glass shutter, close disc and stamp panel (the v1.5.13
  glass is kept), then Retake / Use photo.
- **Photo only.** A neutral "Loan document photo" pill replaces the consent pill. The doc-mode copy says nothing about consent,
  video, banner or poster ("Keep the customer and the vehicle inside the yellow frame.", "Retake if it is dark or
  blurred.", "The photo goes to the loan file as the asset delivery proof."). The video flow's "Use demo photo" pill is
  not drawn here.
- **Use photo** sets `journey.docs.deliveryPhoto = true` and then goes back to Docs: `goBack()` when Docs is the screen below,
  otherwise `replace('Docs')`. The photo is also attached to the loan's delivery file through `withPhoto`, but only when
  that file already exists. `withPhoto` is a no-op otherwise, and this screen never creates a file or a consent. It never
  opens DeliveryCreative / VideoPlayer and never asks for consent.
- **Close (X)** goes back to Docs and leaves the row not done.
- **Docs row:** "Live photo: customer with the vehicle", a camera icon, and a trailing camera "Take photo" control (a11y
  "Tap to take the live photo"). When the photo is done, the row shows a tick with "Retake" (tapping it opens the camera again). The
  trailing column is now 112 dp wide (was 96) so that "Take photo" fits. Invoice / Insurance are unchanged.
- `DocPhoto` is registered in every build (not a demo feature) and is in `LOAN_JOURNEY_ROUTES`. Its Zippy context is `docs`
  and its tutorial short is the Documents short.
- **Voice.** On Docs, "photo lo", "take delivery photo" and "delivery photo lo" go to Docs with filter `delivery_photo`, which opens `DocPhoto`. This is
  the same path the server's TAKE_DELIVERY_PHOTO uses. On an open DocPhoto, shot / retake / use work. On every other loan step they
  do nothing. `demoBlockedFeature` never blocks the document-photo commands.
- **The video flow stays out of onboarding.**
  - DeliveryPhoto / DeliveryCreative / VideoPlayer are never named by Docs or DocPhoto.
  - `deliveryExit` treats DocPhoto as a loan step.
  - New: "delivery video" / "make delivery video" / "instagram video" said on a loan step now do nothing. v1.5.13 sent
    them Home and then to the video.
  - The separate doors are unchanged: the Home card, the Profile row, and voice from Home / Profile / any other non-loan screen. In
    the video flow, DeliveryPhoto's "Use photo" still continues to DeliveryCreative.

**Demo with no camera.** The gate is `demoDocPhotoSimulate()` in `config/demo.ts`: `{ simulate: DEMO_MODE, label: 'Simulate photo' }`.
- In the demo, a full-width "Simulate photo" Button sits under the shutter. It shows whether the camera works or not.
- The same button is on the camera-off / denied card.
- Either one gives the stand-in frame and goes straight to the Retake / Use photo review.
- The shutter itself also uses the stand-in frame when there is no camera (web / emulator), as before.
- Full app: no simulate button, real camera only. Camera permission flow as before. No web-only APIs.

### Changed v1.5.13 assertions (they pinned "plain upload, no camera")
- `loanFlowNoVideo1513.test.ts`
  - "Docs: … plain upload" is now "Docs: … opens the loan document camera". The test checks:
    - the sub is "Live photo: customer with the vehicle" and the icon is `camera-outline`;
    - `docAction('deliveryPhoto') === 'camera'`, and invoice / insurance stay 'upload';
    - `DOC_TAKE` = camera / "Take photo" / "Tap to take the live photo";
    - DocsScreen navigates to `DOC_PHOTO_ROUTE` and still never names DeliveryPhoto / DeliveryCreative / VideoPlayer.
  - The loan-step voice loop no longer requires null everywhere. A target is allowed only on Docs / DocPhoto, only to
    Docs / DocPhoto, and never to a video route.
- `deliveryVoice.test.ts`: `photo lo` on Docs was `null`. It is now `{ route: 'Docs', filter: 'delivery_photo' }`. New:
  `photo lo` on DocPhoto gives `dv_shoot`.
- `demoMode.test.ts`: `photo lo` on Docs was `null`. It is now the Docs / delivery_photo command, not blocked and not rewritten.
- `shortMap.test.ts`: `DocPhoto` is added to the exhaustive route list.

### New tests: `src/voice/__tests__/docPhoto1514.test.ts` (9 tests)
- The Docs row opens DocPhoto (copy, icon, control, a11y, route registered in every build, loan route, not hidden).
- Use photo marks the doc done and returns to Docs. Close does not mark the doc. No video / consent strings. Neutral label.
- The video routes are unreachable from every loan step (voice and Back), and "make delivery video" on a loan step does nothing.
- Voice on Docs opens only the doc photo. Shot / retake / use work on DocPhoto. TAKE_DELIVERY_PHOTO still lands on Docs.
- The separate doors still resolve. DeliveryPhoto still continues to DeliveryCreative.
- Gate on / off. "Simulate photo" is on the live view and on the camera-off card.
- Audit A11: offline voice probes (scan QR, search by mobile, payouts, cases, portfolio, RC, help, delivery video, doc photo).
- The two audit fixes below.

## 2. Audit fixes
- **A1: dealer login OTP drawn as dots.** `OtpInput mask`. Gate `demoMaskLoginOtp()` / `DEMO_MASK_LOGIN_OTP` (demo on,
  full app off). It covers the dealer login OTP only. The hidden input, SMS autofill / paste and the auto-verify at the 6th digit are
  unchanged. Before this fix the boxes showed the typed digits (they had in every version).
- **A13: the voice mic covered "Use photo" / "Simulate photo" on the camera.** LivePhotoCapture now reports its stamp +
  controls block as the screen's sticky footer (`reportFooterHeight`), so the mic floats above it. This applies to both camera
  modes.

## 3. Checks
- `npx tsc --noEmit`: pass.
- `npm run test:voice`: 664/664. The first final run hit the known "matcher is fast" timing flake (p95 5.46 ms vs 5 ms); the rerun passed 664/664.
- Flag off (DEMO_MODE=false, then restored): tsc passes. test:voice 663/664; the only failure is the deliberate "the committed
  build is the demo build". `phases.ts` is unchanged in the commit.
- Lint: not run. `expo lint` auto-installs eslint in this worktree setup.
- The full audit is in `/workspace/demo-mode-1514/AUDIT-1514.md`.

## 4. How to turn off
- Simulate photo: `demoDocPhotoSimulate()`. Return `simulate: false` and the camera is real-only.
- The live document photo itself is in both builds. To go back to the v1.5.13 plain upload, set `docAction` to 'upload' for
  every key in `config/disbursalDocs.ts`.
- OTP dots: `demoMaskLoginOtp()`.
- Everything demo: `DEMO_MODE` in `src/config/phases.ts`.
