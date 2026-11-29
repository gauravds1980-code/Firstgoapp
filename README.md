# Firstgoapp

Dealer first go app.

**Current version: v1.5.1** (versionCode 28, ios.buildNumber 28). [Release](https://github.com/gauravds1980-code/Firstgoapp/releases/tag/v1.5.1). No new Android APK has been built for v1.5.1; the latest signed APK is [v1.4.5](https://github.com/gauravds1980-code/Firstgoapp/releases/tag/v1.4.5).

FIRSTgo is the IDFC FIRST Bank dealer-side vehicle loan origination prototype for the bank's wheels business (two-wheeler, car and commercial vehicle). Dealers log in, pull a pre-qualified offer (scan the customer’s QR or search by mobile), and walk a new-vehicle journey through KYC, mandate, agreement, and disbursal. All data is mock. There are no real bank APIs — the integrations in `src/services/` are typed stubs.

## Download the Android APK

Latest signed APK: [FIRSTgo v1.4.5 release](https://github.com/gauravds1980-code/Firstgoapp/releases/tag/v1.4.5) · [FIRSTgo-v1.4.5.apk](https://github.com/gauravds1980-code/Firstgoapp/releases/download/v1.4.5/FIRSTgo-v1.4.5.apk) (arm64, v1.4.5, versionCode 22). v1.5.1 ([release](https://github.com/gauravds1980-code/Firstgoapp/releases/tag/v1.5.1)) is source + Metro only; no new APK.

Direct link: https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.4.5.apk

What's new in v1.5.1:

- **Offer creatives:** three-step flow (brand scope, top-two hero models, live scheme and per-model EMI), starter templates or a prompt, screened text, and locked dealer name / OEM mark / bank text. Player with Post / Share / Download / Print, My creatives, Dealership branding, a Home Creatives card, and an Instagram connect row. Render, downloads and Instagram publishing are simulated. The on-phone video is the template drawn live, five scenes over 20 seconds, with no audio.
- **Festive videos:** festival calendar (pan-India 2027 plus a 2026 tail, state filter, T-21 / T-14 unlock), customise (Video | Banner, style, background, language and voice, locked lockup), and a player. The Home Creatives card shows Ready for {festival} / next-festival rows.
- **Pre-approved upgrade leads:** per-dealer lead feed with consent states and masking, unlocked-only search, chip counts, a Home summary card, share captions, and on-device Hinglish voice. Locked leads are never name-addressable.
- **Delivery celebration videos:** consent at the customer OTP step (unticked by default, touch only), a live delivery photo with no gallery picker, and a check-delivery-creative flow. Creatives can be posted, shared, downloaded or printed, with a consent gate and a demo withdrawal.

versionCode 28. ios.buildNumber is "28". No new native iOS plugins. No new APK.

What's new in v1.4.9 (v1.4.6–v1.4.9):

- **Money in flight** (v1.4.6): track sanctioned loans until the amount is credited to the dealer's account, with stage, named blocker, ageing (on time 0–1 day, ageing 2–3, overdue 4+), a Raise a query ticket, and voice ("mera paisa kahan hai", "Ramesh ka paisa aaya?", "kaunsi file atki hai"). Shown only for new/used car, new/used CV and used two-wheeler dealers. Hidden for new two-wheeler-only dealers (default Hero login), who keep the old Home Payouts loan-credit block. Login 1111 uses used-TW and car files (₹22.9L, 5 files, 2 overdue). Today's loan credits move under Money in flight; Payouts is commission only.
- **Credit and payout alerts** (v1.4.7): in-app inbox, Home bell badge, notification settings, Zippy + Piper readout. Quiet hours 9:00 PM–8:00 AM IST hold every alert until 8:00 AM (no breakthrough). One inbox per dealer id. Promo consent is an in-app checkbox with a stored timestamp. New two-wheeler dealers get commission alerts only. No native push in this version.
- **Payout statement** (v1.4.8): commission statement defaulting to This month, short-pay flagged only when the difference is ₹100 or more, expected deductions (for example a ₹4,200 advance recovery) itemised rather than marked short-pay, and one genuine October ₹1,150 scheme-cap short-pay on login 1111. Payout queries use a PAY- ticket prefix (Money in flight stays QRY-). PDF download is visible but disabled.
- **Hinglish voice status checks** (v1.4.9): "Ramesh ka loan kahan tak pahuncha", "aaj kitne approve hue", "aaj kitna disburse hua", "mera commission kab aayega" (Hinglish, English and Devanagari). Status answers are always spoken with Piper. Count questions only speak and stay on Home. No notice for the Google STT fallback. Google TTS is never used.

versionCode 26. ios.buildNumber is "26". No new native iOS plugins. No new APK.

What's new in v1.4.5:

Hands-off voice and the five voice fixes

- Loan amount by voice on the vehicle screen ("loan amount 1 lakh", "1 lakh ka loan", "dedh lakh"), with Undo; a bare amount confirms first; above or below the limit offers the allowed value; an amount never jumps to another screen. "1.2 lakh" and "1,10,000" now read correctly.
- E-sign OTP is hands-off: say the 6 digits and the app fills and verifies by itself, saying only "OTP entered, verifying". The OTP is never shown, logged or stored in clear. A failed OTP clears and asks again.
- Trade Advance repay by voice ("pay 80000", "repay 80k", "pay full"): a confirm, then a pre-filled repay sheet, and a spoken yes pays. "Pay <amount>" never offers Auto pay. "Enhance my limit" opens the Enhance sheet and can fill the new limit ("I need an enhancement of 15 lakhs").
- RC pendency: say a customer's name to open their row ("update Vikram Rao"), with fuzzy names, "which Vikram?" and "not in pending RCs". RC numbers can be spoken letter by letter (incl. BH series), are checked against state codes, read back and voice-confirmed before submit.
- The "Listening…" bubble now always matches the mic button; quick re-presses no longer lose the turn; pressing during a read-out stops it and listens.
- "Proceed / continue / next / aage chaliye / आगे चलिए" advance the current step everywhere; payments and final submits ask for a spoken yes. Drawdown Continue and "send OTP" after a valid 10-digit number happen by themselves (buttons stay). Cases and Portfolio rows open a detail sheet, by tap or by name.
- Steadier voice connection: the app retries once, can switch between voice routes and reads an updated route list from the server, keeps failed voice logs and resends them later (OTP never kept in clear), and shows "No connection — try again or tap it" instead of a wrong guess.

versionCode 22. ios.buildNumber stays "1". No new native iOS plugins.

Previous builds: [FIRSTgo-v1.4.4.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.4.4.apk), [FIRSTgo-v1.4.3.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.4.3.apk), [FIRSTgo-v1.4.2.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.4.2.apk), [FIRSTgo-v1.4.1.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.4.1.apk), [FIRSTgo-v1.4.0.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.4.0.apk), [FIRSTgo-v1.3.1-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.3.1-arm64.apk), [FIRSTgo-v1.3.0-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.3.0-arm64.apk), [FIRSTgo-v1.2.9-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.9-arm64.apk), [FIRSTgo-v1.2.8-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.8-arm64.apk), [FIRSTgo-v1.2.7-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.7-arm64.apk), [FIRSTgo-v1.2.6-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.6-arm64.apk), [FIRSTgo-v1.2.5-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.5-arm64.apk), [FIRSTgo-v1.2.4-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.4-arm64.apk), [FIRSTgo-v1.2.2-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.2-arm64.apk), [FIRSTgo-v1.2.1-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.1-arm64.apk), and [FIRSTgo-v1.2.0-arm64.apk](https://github.com/gauravds1980-code/Firstgoapp/raw/main/releases/FIRSTgo-v1.2.0-arm64.apk).

## Features in v1.2

- Dealer login and OTP
- Dealer profile with type, OEM, and enabled products
- Single-scroll home with a floating Scan QR button
- New-vehicle journeys (two-wheeler, car or commercial vehicle, depending on the dealer)
- ETB KYC and mandate waivers, with animations when a step is already on file
- Face KYC, UPI AutoPay mandate, and e-sign mocks
- Payouts and invoices
- Advance payout (Payouts screen): up to 3× the average monthly payout of the last 3 months, from a ₹30,000 minimum, with a slider and Transfer funds
- Portfolio
- Cases done
- RC pendency
- TA / INF (Trade Advance and Inventory Funding)
- Zippy assistant (floats on screen by default, always fully in view; drag it into the header to dock, drag the docked face down to float; tap for the help sheet)
- Voice commands: a standalone hold-to-talk mic at the bottom-right, separate from Zippy (see [VOICE.md](VOICE.md))

## Test credentials

OTP is **123456** (dealer login). Customer consent OTP accepts any 6-digit code except `000000`, which is treated as incorrect.

Dealer mobile (10 digits, starting 6–9):

| Number | Result |
| --- | --- |
| Any other number (e.g. `9820012345`) | Hero MotoCorp dealer (ABC Motors) — new two-wheeler, **Trade Advance** (disburse + repay) |
| Ends in `1111` (e.g. `9820011111`) | Multi-brand dealer (Shree Auto Mall) — new two-wheeler and new car, **Trade Advance** (larger limit) |
| Ends in `2222` (e.g. `9820012222`) | Maruti Suzuki sub-dealer (Sai Motors) — new car only, no TA / INF: Home shows **Get working capital** (compare TA vs INF, apply) |
| Ends in `3333` (e.g. `9820013333`) | Tata Motors CV dealer (Tata CV Hub) — new commercial vehicle only, **Inventory Funding** (OEM-drawn, repay only) |
| Ends in `0000` | Not a registered dealer |
| Ends in `9999` | Network error |

A dealer has either Trade Advance or Inventory Funding, never both. TA / INF balances and tranches (drawdowns, repayments), a pending "Enhance my limit" request, and a no-facility dealer's working-capital application all persist per dealer on the device (example data; one pending request or application at a time).

Customer mobile (search, or a QR payload that contains the number):

| Number | Result |
| --- | --- |
| Ends in `5555` | KYC on file (KYC step waived) |
| Ends in `6666` | Mandate on file (mandate step waived) |
| Ends in `7777` | Both KYC and mandate on file |
| Ends in `0000` | No offer |
| Ends in `9999` | Network error on the consent OTP |

Other demo hooks: a UPI ID starting with `fail` declines the mandate. Home → avatar (Profile) → Developer toggles the rollout phase.

## Run

```bash
npm install
npx expo start
```

Scan the QR with Expo Go (Android or iOS), or press `w` for web. `npx tsc --noEmit` typechecks the project.

Web deep links (handy for demos): `/`, `/search/enter|otp|none`, `/scan`, `/offer`, `/offer-reveal`, `/asset`, `/kyc`, `/mandate`, `/kfs`, `/esign`, `/docs`, `/disbursal`, `/profile`, `/list/{reports|dashboard|rc|tainf|loans|payouts}`.

v1.2.8 journey notes: a pre-approved offer found by QR scan (including "Simulate successful scan") or by mobile search plays a ~1.6 s automatic celebration (`OfferReveal`, tap to skip) and then replaces itself with Vehicle & EMI, so back never replays it. Face KYC opens the front camera on arrival. The UPI Scan & Setup QR has a "Simulate successful mandate" button in every build. UTRs on Home, Payouts and Disbursal copy on tap ("UTR copied").

## Build the APK

Generate the native Android project, then assemble a release APK:

```bash
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

The published arm64 build for this version is checked in at `releases/FIRSTgo-v1.4.5.apk`. `android/` and `ios/` are generated and gitignored.

## iOS

The iOS app uses bundle id `com.idfcfirst.firstgo.dealer`. Producing an installable build needs EAS Build and an Apple Developer account, or a Mac with Xcode. Setup, permissions, and the build profiles are in [IOS_BUILD.md](IOS_BUILD.md).

The iOS changes were produced with Claude Code.

## Structure

- `src/theme/tokens.ts` — design tokens
- `src/config/phases.ts` — MVP feature flags and the ₹15,000 UPI EMI cap
- `src/config/products.ts` — journey config per product (catalogue, price range, LTV, tenures, rate, charges)
- `src/services/` — dealer auth, offers, e-KYC, mandate, e-sign, disbursal, payouts, portfolio (all mocks)
- `src/screens/` — login, home, profile, scan, search, offer, asset, face KYC, mandate, KFS, e-sign, docs, disbursal, payouts, portfolio, cases, RC pendency, TA/INF
- `src/components/` — UI kit, journey scaffold, waiver and disbursal motion, Zippy assistant
