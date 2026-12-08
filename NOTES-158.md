# v1.5.8-demo — Honda demo dealer (4444) with the exact Elisha video

Gaurav: "Can we create a honda dealer credentials the same one which is in Elisha video and use this exact video in the
app". No new image or video generation: the Elisha video file is used as-is.

Base: v1.5.7-demo (2a6b339). versionName `1.5.8-demo`, versionCode 35, iOS build 35. Everything stays behind
`DEMO_MODE` (`src/config/phases.ts`); with the flag off the app is v1.5.4 / v1.5.7 flag-off behaviour (4444 is the full
app's default dealer again).

## 1. The Honda dealer

| Login | Dealer | Product (only) | Dealer type / OEM |
|---|---|---|---|
| `9876504444` (any number ending **4444**), OTP 123456 | **Demo Honda Dealer · Bengaluru** · DLR-BLR-0000 | **New two-wheeler** (`twoWheeler` / `newTw` / `NEW_TW`) | Dealer · Honda (authorised brands: Honda) |

**Identity constant (swap the name here):** `HONDA_DEMO_DEALER_IDENTITY` in `src/config/demoDealers.ts`
(`name`, `branch`, `dealerId`, `instagramHandle`, `phone`). It is a CLEARLY FICTIONAL placeholder — the Elisha video
shows no dealer name. Every Honda surface (login tile, Home, profile, delivery data, Instagram sheet, caption hashtag,
voice "… deals in new two-wheeler loans only.") reads it; `HONDA_DEMO_DEALER_LABEL` = "Demo Honda Dealer · Bengaluru",
`HONDA_DEMO_DEALER_SENTENCE` = "Demo Honda Dealer, Bengaluru". When the real dealer is known, edit that one constant.

Login screen: the DEMO DEALERS row is now a **2x2 grid** (Two-wheeler · Shree Auto Mall, Car · Sai Motors, CV · Deccan
Commercial Vehicles, **Honda two-wheeler · Demo Honda Dealer**); the other three tiles are unchanged.

## 2. Honda catalogue and data (demo only)

- Asset step: `DEMO_OEM_CATALOGUE.Honda` (`src/config/products.ts`), Honda only — Activa 6G DLX ₹98,000 (default),
  Activa 125 ₹1,08,000, Dio ₹86,000, Shine 100 ₹78,000, Shine 125 ₹96,000, SP 125 ₹1,05,000, Unicorn ₹1,28,000,
  Hornet 2.0 ₹1,68,000 (EXAMPLE on-road prices). Default journey: ₹88,000 / 24 m ≈ **₹4,330 EMI**, under the ₹15,000
  UPI AutoPay cap. Used only for OEM Honda in the demo, so dealer 1111's multi-brand shelf is untouched.
- Disbursed demo case: **Elisha, Honda Activa 6G, TW-284392, Bengaluru** (one vehicle name everywhere: "Activa 6G").
  The journey customer (offer, e-KYC) for this dealer is Elisha, Koramangala, Bengaluru (`demoCustomerFor`).
- Cases done / Portfolio / RC pendency (`casesFor`, Honda models + Bengaluru names, Elisha newest), Payouts statement
  (`'4444'` in `payoutStatement.ts`), status answers (`'4444'` in `loanStatus.ts`): Honda two-wheelers only.
- Shared mocks that defaulted to the Hero dealer for an unknown login now resolve per demo dealer via
  `isHondaDemoMobile`: `creativeDealerFor` / `seedCreativesFor` (Honda / none), `festiveDealerFor` (Honda),
  `leadsFor` (none), `alertsKeyFor` (none). Festive, creatives, leads and alerts are hidden in the demo anyway.

## 3. The Elisha video (as-is)

- Source `/workspace/slides/nofos-deck-2PgGO9/assets/unboxing/gaurav-video-8dec.mp4` → byte copies
  `assets/delivery/elisha-activa-honda.mp4` (native bundle) and `public/delivery/elisha-activa-honda.mp4` (web).
  7,093,033 bytes, sha256 `8a75ed8ad26c50c9e1706ab9e9bcf1202e06980601c1cb39f87359be3dfde0f4`, H.264 480x854 + AAC,
  58.69 s. No re-encode / trim / resize / re-mux; the unit test hashes both copies.
- `src/services/elishaVideo.ts` (`ELISHA_VIDEO`, `prerenderedVideoFor`), `src/components/library/elishaVideoAsset.native.ts`
  (`require()` of the MP4; Metro bundles mp4 like the Hero clips) / `.web.ts` (streams `/delivery/…`, not in the JS bundle).
- Wiring: `demoDeliveryDealer` sets `DeliveryDealer.prerenderedVideo = 'elisha'` for the Honda dealer →
  `creativePropsFor` adds `prerendered` (and never Hero copy) → `DeliveryVideoFrame` draws `PrerenderedVideoFrame`
  (expo-video, full-frame 9:16, `contain`, slaved to the Option B player clock: play / pause / seek / mute). Nothing is
  composed or overlaid (no template, no chrome, no customer photo). The player runs 0:58, uses the video's own audio
  (no Piper voice-over). The "Make delivery video" flow (Disbursal → delivery photo → Check delivery creative → Make
  video) yields this same file whatever the customer name; the review screen shows a still of the video and a
  "Ready-made delivery video" note instead of the name / slot controls.
- Instagram sheet: `@demohondadealer.blr`, "Reel · 0:58", caption "Congratulations Elisha on your new Honda Activa 6G!
  Welcome to the family." + `#NewRide #HondaActiva #Honda #DemoHondaDealer`; locked line "Demo Honda Dealer, Bengaluru ·
  Honda" + bank line. Posting is simulated.
- Small fix: the player's seek bar ignores a press without a finite `locationX` (web gave `NaN:NaN`).

## 4. Hero-free audit (Honda dealer)

Checked: login tile, Home hero + "Honda only" chip, Search by mobile, offer, asset step, KYC, mandate, e-sign, docs
(asset delivery photo), disbursal success, delivery creative review, player, Instagram sheet, Cases done, Payouts,
Portfolio, RC pendency, TA / INF (brand-free copy), More → Dealer profile (Dealer · Honda · New Two-Wheeler loans),
voice product guard, Zippy (no brand in tips / section help; replies use the dealer's name), all mocks keyed by dealer.
Unit test `src/voice/__tests__/hondaDealer.test.ts` walks every resolved object for the dealer (config, master, shelf,
cases, RC, statement, status, delivery state, caption, creatives / festive / leads / alerts) and asserts no string
matches `/hero|splendor|xtreme|vida/i`; a JSON dump of the same (40 KB) greps to 0 hits.

## 5. Unchanged

Dealers 1111 (Shree Auto Mall, multi-brand shelf with Hero first, Hero v5 delivery video), 2222 and 3333: config,
shelf, statements, status, delivery data — asserted field by field in `hondaDealer.test.ts`. `assets/delivery` Hero
files untouched. Flag off: 4444 = ABC Motors (Hero) default dealer. Tests that used a `…4444` number for the full-app
default (Hero) dealer now use `…4567` (same default dealer; 4444 is the Honda demo login in the demo build).

## Screenshots (`/workspace/demo-mode-158/`, web static export, 390x844)

01-login-honda-dealer, 02-home-honda, 03-product-step-honda, 04-delivery-video-elisha (real playback paused at 0:10 on
the billboard; served with HTTP Range so the video can seek), 04b-insta-share-honda, 05-profile-honda,
06-cases-or-payouts-honda, 07-home-tw-unchanged, 07b-product-step-tw-hero-unchanged. No dummy photo was needed (the
seeded ready Elisha creative was opened directly).
