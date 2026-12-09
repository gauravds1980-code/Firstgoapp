# v1.5.9-demo — Scan QR journey back (demo QR per dealer) + delivery video / Instagram path reachable on the phone

Gaurav: "Qr scan journey itself is missing" (the No-FOS pitch is QR-led) and, after testing the v1.5.8 APK on his phone,
"Delivery insta functionality also missing". TA / INF is already there and was not touched.

Base: v1.5.8-demo (7efee2e). versionName `1.5.9-demo`, versionCode 36, iOS build 36. Everything stays behind `DEMO_MODE`
(`src/config/phases.ts`), read through `src/config/demo.ts` / `src/config/demoDealers.ts`.

## Root causes

| # | What | Root cause |
|---|---|---|
| QR | Scan QR missing | `'scanQr'` was a hidden demo feature since v1.5.6 (not in `DEMO_SHOWN`): `DEMO_HIDE_SCAN_QR` removed the Home FAB and hint, the `ScanQr` route was not registered and the router guard sent it Home, the Cases / Payouts "Start a new loan" links went to Search by mobile, and the voice intents `SCAN_QR` / `START_QR_JOURNEY` answered "That isn't available in this demo." |
| 1 | `connectedAccounts` / `homeExtras` | **Not the cause.** `connectedAccounts` only hides the Profile "Connected accounts" row; the publish sheet's Instagram account comes from `creativesStore.useCreativeDealer`, which marks every demo dealer as connected (`@demohondadealer.blr` etc.) on every platform, so no connect row is needed. `homeExtras` hides the pending-delivery-video card, but that card lists only loans *with* active consent and no video, so it would not have helped (same consent gate). Both stay hidden. Side effect that matters: with My creatives and that card hidden, the Disbursal success screen is the *only* door to the delivery video in the demo. |
| 2 | Reaching the video after disbursal | `disbursalCard` offers **Make delivery video** only when the loan has an *active, agreed* photo / video consent. (a) Search by mobile: the consent box under the customer OTP starts **unticked**; if the presenter does not tick it (easy to miss), the consent is recorded as declined and Disbursal shows only "No video for this delivery. The customer did not agree." with no CTA, and the Docs photo goes to the loan file only. With the other doors hidden (1), the feature looks missing. (b) QR path: `startQrDelivery` deletes any consent (no OTP screen), so a QR journey always dead-ends the same way. (c) DeliveryPhoto on a phone needs the CAMERA permission (it is in the manifest via the expo-camera plugin); if the phone said no, the permission card had no way forward. |
| 3 | On-device vs web | **Share and Download in the Option B player did nothing on the phone**: both only showed a toast ("Shared." / "Saved to your phone."). There was no share sheet and no file, which reads as broken on a device. The project has no expo-sharing / expo-media-library (no new packages allowed). Not causes: the Elisha video resolves natively (`elishaVideoAsset.native.ts` `require()` → `res/raw`, expo-video `assetId`, verified in v1.5.8); Hero clips the same way; the Instagram button and `InstagramPublishSheet` connected mock are not web-only; RN `Share` needs no manifest `<queries>` (it uses the system chooser). |
| 4 | Release vs web export | No `__DEV__` / `DEFAULT_PHASE` gate on this path; `DEMO_MODE` and the `DEMO_HIDE_*` flags are build-time constants, the same in both builds. The `Platform.OS` difference that matters is `LivePhotoCapture`: web always uses a placeholder photo (no permission), while the phone needs the camera permission (see 2c). Download now also differs: a real copy on the phone, a toast on web. |

## 1. Scan QR is shown in the demo (all 4 dealers)

`DEMO_SHOWN = ['delivery', 'taInf', 'scanQr']`. Back in the demo: the `ScanQr` route (registered, guard lets it through),
the Cases / Payouts empty-state **Start a new loan** link (QR), the Disbursal **Start next loan** QR icon, the voice
intents `SCAN_QR` / `START_QR_JOURNEY` ("scan qr"), did-you-mean chips, and the Home FAQ / section help / assistant copy,
which reads `DEMO_HIDE_SCAN_QR` and so shows the Scan QR wording again. Search by mobile stays.

**Home entry (demo):** the demo Home is the 2x2 tiles plus the full-width TA / INF card, so the full app's fixed
bottom-centre FAB covered the TA / INF card at rest. In the demo the entry sits **inside the hero card** instead:
**Scan customer QR · fastest** (outlined gold, same size) under **Search by mobile**. Nothing overlaps (tiles, TA / INF
card, Zippy dock, mic). The full app (flag off) keeps the FAB exactly as before.

**Scanner:** in the demo the big "Simulate successful scan" button is replaced by a small underlined **Use demo QR**
link under "Search by mobile instead". It is always visible, including when the camera is denied or unavailable (web
export, emulator: "Camera access is off" card). Any real QR the camera reads also works: in the demo every QR resolves
to the dealer's demo customer.

## 2. How the demo QR resolves per dealer

`offers.resolveOfferFromQr` → `demoQrOffer(payload, demoSession.dealer)`: the signed-in demo dealer's ONE product, new,
and its own QR customer (`demoQrCustomerFor`, `src/config/demoDealers.ts`). Each customer is that dealer's existing
delivery customer (`seedDemoDeliveryState`). The vehicle is the dealer's default (first) vehicle on the asset step.
e-KYC / Face KYC return the same customer (`demoJourneyCustomer`). A Search-by-mobile offer clears it, so that path is
unchanged.

| Dealer | QR customer | Product · vehicle (default) | Loan / EMI | Variant |
|---|---|---|---|---|
| 4444 Demo Honda Dealer, Bengaluru | **Elisha**, Koramangala, Bengaluru | New TW · **Honda Activa 6G DLX** ₹98,000 (Honda-only shelf) | ₹88,000 / 24 m · ₹4,330 | NTB-style: Face KYC + UPI mandate shown |
| 1111 Shree Auto Mall, Baner | **Ramesh Kulkarni**, Baner, Pune | New TW · Hero Splendor+ XTEC 2.0 ₹92,000 (multi-brand shelf, unchanged) | ₹82,000 · ≈ ₹4,035 | NTB-style |
| 2222 Sai Motors, Kothrud | **Priya Deshmukh**, Kothrud, Pune | New car · Maruti Suzuki Swift VXi ₹7.80L | ₹6.6L / 60 m ≈ ₹13,861 | NTB-style |
| 3333 Deccan CV, Chakan | **Manoj Verma**, Chakan, Pune | New CV · Tata Ace Gold Petrol CX ₹6.20L | ₹5.25L / 48 m ≈ ₹13,697 | NTB-style |

Every EMI is under the ₹15,000 UPI AutoPay cap, so every dealer reaches disbursal. NTB / ETB: the offer model is
`segment: 'ETB'` (MVP 1 is ETB pre-approved only); the existing waiver variant (a QR / mobile ending …5555 KYC on file,
…6666 mandate on file, …7777 both) is kept as is. The demo QR carries no such number, so **KYC and the mandate are in
the flow** (KYC → mandate → e-sign → docs → disbursal) for all four.

## 3. Delivery video after either journey (all 4 dealers)

- **QR journey (demo only):** `startQrDelivery` records a QR consent for the demo customer (agreed; name first name /
  initial only; `otpTxnId QR-DEMO-<loan>`), via `demoTreatsQrAsConsented()`. Disbursal therefore offers **Make delivery
  video**. Full app: no consent, as before.
- **Search by mobile (demo only):** the photo / video consent box starts **ticked** (`demoDeliveryConsentDefault()`).
  The presenter can untick it to show the "did not agree" path. Full app: unticked.
- **Camera fallback (demo only):** if the phone's camera permission is off, the delivery photo permission card offers
  a small **Use demo photo** link (placeholder frame), so Docs and the video can still be finished.
- **Share (demo):** opens the phone's own share sheet (React Native `Share`) with the Instagram caption + locked bank
  lines; Android offers Instagram, WhatsApp etc. Attaching the MP4 itself needs expo-sharing, which is not in this build;
  the toast says so. If the share sheet is closed, no ledger row is written.
- **Download (demo):** the Honda dealer's Elisha video is copied byte for byte out of the APK (expo-asset → cache,
  expo-file-system → the app's documents folder, `FIRSTgo-delivery-<loan>.mp4`), with the toast "Video saved in
  FIRSTgo's files… (Demo: Gallery needs expo-media-library.)". Template videos (Hero v5 / generic) are drawn live on the
  phone, and their MP4 comes from a server render, so Download shows a clear demo toast. A failure shows an error toast
  and is never silent. The player's toast now sits above the voice mic (it was drawn under the mic disc).
- **Instagram:** unchanged. The bottom-bar **Instagram** opens the Post to Instagram sheet with the dealer's connected
  handle; publishing is simulated (no Meta call).
- Path: Disbursal **Make delivery video** → delivery photo → Check delivery creative → Make video → "<Name>'s delivery
  video is ready" → player (Instagram / Share / Download) → Post to Instagram sheet. Walked in the web export for 4444
  after QR and after Search by mobile, and for 1111 / 2222 / 3333 after QR.
- Videos: Honda = the exact Elisha MP4 (byte-identical, not touched); 1111 = Hero v5; 2222 / 3333 = generic class C card.

Un-hidden for this: **only** `scanQr`. `connectedAccounts`, `homeExtras` (pending-video card), `creatives`
(My creatives) and the rest stay hidden.

## 4. Audit (read-only) — deck features in the demo, 4 dealers

| Feature | Visible & reachable? |
|---|---|
| Dashboards: Payouts / Portfolio / Cases done / RC pendency | Yes, the 4 Home tiles for every dealer (Honda: Honda-only data, Elisha's Activa 6G newest). No change. |
| TA / INF | Yes: the "Get working capital" card → "Avail a limit from IDFC FIRST" (TA vs INF, apply). **Untouched.** |
| Advance payout | Yes: Home Payouts tile line "₹53,220 advance" (Honda) and the Payouts screen **ADVANCE PAYOUT** card (3 × average limit, slider, Transfer funds). No change. |
| Delivery video + Instagram | Was effectively unreachable (root causes 2, 3). Fixed above. |
| QR scan journey | Was hidden. Fixed above. |

## 5. Unchanged

Dealer data for 1111 / 2222 / 3333 / 4444 (config, shelves, cases, statements, status answers, delivery seeds), the
Elisha video (byte-identical) and the Option B player, Hero assets, TA / INF, festive / My creatives / offer videos /
alerts / money in flight / help / branding / quick list / connected accounts / Home extras (still hidden), Zippy
(no proactive suggestions), the Search-by-mobile journey (except the consent box starting ticked in the demo).

## Turn it off

`DEMO_MODE = false` in `src/config/phases.ts`. With the flag off, Scan QR is the FAB again, the scanner's
"Simulate successful scan" button is back, the QR gives the mock offer, a QR journey has no delivery consent, the OTP
consent box starts unticked, there is no camera fallback, and Share / Download / toast position are as in v1.5.8.
Checked: `tsc` passes and `npm run test:voice` gives 621/622 with the flag off. The one failure is the deliberate
"committed build is the demo build" test.

## Tests

- `src/voice/__tests__/demoQr.test.ts` (new): scanQr shown (route, guard, FAB / hero gate, SCAN_QR / START_QR_JOURNEY,
  "scan qr"); only delivery / taInf / scanQr shown; the demo QR per dealer (customer, product, default vehicle, EMI cap,
  no waivers); Honda = Elisha / Activa 6G, Honda-only shelf; ETB waiver QR kept; `resolveOfferFromQr` + e-KYC use the
  QR customer and Search by mobile clears it; QR → Make delivery video → photo → video → Post / Share / Download gates OK
  for all 4 dealers; the same after Search by mobile; flag off: no consent / no CTA / unticked box / no fallback; the fix
  does not open My creatives / Home extras / connected accounts.
- `hondaDealer.test.ts`: the resolved Honda dealer now includes the QR customer, the QR offer, the QR default vehicle
  and the QR delivery card; the walker still finds no `/hero|splendor|xtreme|vida/i` (44.6 KB JSON dump: 0 hits).
- `demoMode.test.ts`: ScanQr moved from hidden to kept; START_QR_JOURNEY chip now visible.

## Screenshots (web static export, 390x844, `/workspace/demo-mode-159/`)

01-home-honda-scanqr, 02-scanner-honda (camera off + Use demo QR), 03-post-scan-offer-honda (Elisha), 04-next-vehicle-emi-honda,
05-next-kyc-honda, 06-next-mandate-honda, 07-esign-honda, 08-disbursed-honda (Make delivery video), 09-home-tw-scanqr,
10-dashboards-payouts-honda, 11-portfolio-honda, 12-cases-honda, 13-taInf-honda, 14-advance-payout-honda,
15-disbursal-make-video-honda, 16-delivery-photo-honda, 17-player-instagram-share-download-honda,
18-instagram-sheet-honda, 19-delivery-after-qr-honda.
