# v1.5.4 — remove the owner's photo from the Hero v5 delivery video; keep the live customer photo on the end card

Builds on v1.5.3 (hero-template-153, 68a88e1). versionName 1.5.4, versionCode 31, iOS buildNumber 31.

Local branch `photo-remove-154` (not pushed). A bundle on top of GitHub main (f520708) is in
`public/firstgo-v154.gitbundle`; the APK is `public/FIRSTgo-v1.5.4.apk`.

## What was wrong
The owner's own photo was in the Hero v5 delivery video, in two places:
- **Rear-view mirror shot (~9.4/9.6–11.6 s).** `v5-mirror.mp4` in the Remotion project
  (`dealer-research/video-samples/src`) had a real face composited into the mirror glass. The app's ride bases
  (`assets/delivery/hero-v5-ride-{4x5,9x16}.mp4`, plus the `public/delivery/` copies) were window crops of those
  masters, so the face shipped in the app's ride for every customer.
- **Sample end card (11.6–14.5 s).** `DeliveryRideV5.tsx` composited `img/dride4/end-photo-{45,916}.png`, a framed
  selfie of the owner, into the sample masters `05-delivery-ride-v5-{4x5,9x16}.mp4`. The app never drew this; its
  end card is drawn at runtime.

The app itself held no bundled or seeded person photo: every seeded `LivePhoto` has a hash but no `uri`.

## What changed
- **Mirror shot cut.** The Honda no-face mirror (`hv5h-nf-mirror.mp4`) is a scooter point-of-view on a hill road and
  does not fit the Hero Splendor look, so it was not used. The mirror shot is dropped and the other shots run longer,
  so the ride still ends at 11.6 s (total 14.5 s):
  4:5 studio 0–2.7 · along 2.7–5.3 · showroom 5.3–8.75 · billboard chase 8.75–11.6;
  9:16 0–2.75 · 2.75–5.3 · 5.3–8.6 · 8.6–11.6.
- **No rider face anywhere (Hero rider rule).** Checking every frame showed that the showroom clip `v5-sign` had the
  visor up, with a visible (AI-generated) face, and that `v5-along` had a clear visor through which the eyes showed.
  Both had been in the ride since v1.5.3. The showroom shot is now `v4-sign` / `v4-sign-v` (same Hero showroom,
  rider and bike, visor down), and the visor in it and in `v5-along` is tinted to smoked glass:
  `v4-nf-sign*.mp4` and `v5-nf-along.mp4`, made with OpenCV helmet tracking and a feathered dark tint
  (`video-samples/src/scripts/visor_tint.py`). This edits existing footage only; nothing was generated.
- **Sample end card.** The `end-photo-*` layer is removed. The "Happy riding, Ramesh K.!" card is centred in the window,
  matching what the app draws when there is no photo. `end-photo-*.png` stays on disk but is no longer referenced.
  The old masters are kept as `05-delivery-ride-v5-*.WITH-FACE.mp4.bak`.
- **App ride bases** re-exported from the new masters: window crop (LAYOUT.win), first 11.67 s (350 frames at 30 fps),
  H.264 + AAC, with the opening bars and the "DEMO DRAFT" badge removed by delogo. Sizes are 2.17 MB (4:5) and
  3.60 MB (9:16). Posters are taken at t = 3.2 s (along shot, smoked visor, no face).

## Live customer photo on the end card (kept, verified)
- Capture → creative → end card is unchanged and covered by tests. DeliveryPhotoScreen `use()` calls
  `withPhoto(..., { uri: p.uri, ... })`, which sets `files[loanId].photo.uri`. The new helper
  `creativePhoto(state, loanId)` returns `{ photoUri, consentActive }`. `creativePropsFor` passes it to
  DeliveryPlayer / VideoPlayer, then `DeliveryVideoFrame`, then `HeroDeliveryFrame p.photoUri`, then
  `EndCard <Image source={{ uri: photoUri }} />`.
- `heroEndCardKind`: active consent plus a photo URI gives the photo card. No photo, or declined or withdrawn consent,
  gives the congratulations card alone.
- Seeds: no photo URI (the card alone). No owner photo and no other real person's face is bundled or seeded.
- Verified with a synthetic, non-person "TEST PHOTO" image in an HTML replica of the EndCard geometry, screenshotted in
  headless Chrome for 4:5 and 9:16 (outside the repo, under `/tmp/photo-remove-154/test/`).

## Tests
- `heroDeliveryTemplate.test.ts` has two new tests:
  - Every seed has no photo URI, so its end card is the card alone. Captured `file:///test.jpg` with agreed consent
    gives `{ photoUri: 'file:///test.jpg', consentActive: true }` and the photo card. Declined or withdrawn consent
    gives the card alone.
  - Source checks: `creativePropsFor` takes `photoUri` from `creativePhoto`, VideoPlayer passes
    `photoUri` / `consentActive` to HeroDeliveryFrame, and EndCard renders `{ uri: photoUri }`.
- `npx tsc --noEmit` and `npm run test:voice`.
