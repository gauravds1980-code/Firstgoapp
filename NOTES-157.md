# v1.5.7-demo — one product per dealer, delivery video + Insta share, Zippy only when asked, TA / INF on

Gaurav (senior-management presentation): "Product can only be either new cv new cars and new tw per dealer also enable
insta feature make zippy suggestions less intrusive infact no suggestion on its own zippy should give".
"Insta feature" = the delivery video feature. Addendum: turn the TA / INF module back ON in the demo.

Base: v1.5.6-demo (d3a830c). versionName `1.5.7-demo`, versionCode 34, iOS build 34. Everything is behind the same
`DEMO_MODE` flag (`src/config/phases.ts`), read through `src/config/demo.ts` and `src/config/demoDealers.ts`.

## 1. Demo dealers: one product each

| Login | Dealer | Product (only) | Dealer type / OEM | Vehicles on the asset step |
|---|---|---|---|---|
| `9876501111` (any number ending **1111**) | Shree Auto Mall · Baner, Pune · DLR-PUN-0918 | **New two-wheeler** | Multi-brand | Unchanged v1.5.4 shelf: Hero Splendor+ ₹92k, Xtreme 125R, Vida V2, RE Bullet 350, Honda Activa 6G, TVS Apache, Bajaj Pulsar N250, Ather 450X |
| `9876502222` (ends **2222**) | Sai Motors · Kothrud, Pune · DLR-PUN-2214 | **New car** | Dealer · Maruti Suzuki | Swift VXi ₹7.80L, Baleno Zeta ₹8.90L, Brezza ZXi ₹12.40L, + demo Dzire ZXi ₹8.60L, Ertiga VXi ₹11.90L |
| `9876503333` (ends **3333**) | Deccan Commercial Vehicles · Chakan, Pune · DLR-PUN-3307 | **New commercial vehicle** | Dealer · Tata Motors | Ace Gold ₹6.20L, Intra V30 ₹8.90L, Yodha 2.0 pickup ₹10.40L, 407 Gold SFC ₹14.80L, Ultra T.7 ₹19.50L |

Prices are EXAMPLE on-road prices for the prototype. Default journeys keep the EMI under the ₹15,000 UPI AutoPay cap
(TW ₹82,000 / 24 m ≈ ₹4,035; car ₹6.6L / 60 m ≈ ₹13,861; CV ₹5.25L / 48 m ≈ ₹13,697), so every product completes.

**How to switch (chosen design):** the Dealer login screen shows a **"DEMO DEALERS · One product each · OTP 123456"**
row of three tiles — *Two-wheeler · Shree Auto Mall*, *Car · Sai Motors*, *CV · Deccan Commercial Vehicles*. Tapping a
tile fills that dealer's registered mobile and the normal OTP step follows (123456). To change dealer: **More → Log out**
→ pick another tile. Typing the numbers above works the same way. The developer "Demo: OTP 123456 · …" caption is not
shown in the demo build.

What follows the dealer's one product (demo only):
- Home hero: title is the product ("New two-wheeler loan" / "New car loan" / "New commercial vehicle loan") with one
  chip ("All brands" / "Maruti Suzuki only" / "Tata Motors only"); no Two Wheeler / Car switch, no New / Used switch.
- Journey: Search by mobile → offer → asset step offers only that product's new vehicles (OEM-filtered) → KYC →
  mandate → e-sign → docs → disbursal, all titled "<Product> loan".
- More → Dealer profile: "Products enabled" lists only the one product (no greyed-out lines); dealer type / OEM lines
  match it.
- Payout statement lines, cases and spoken status answers hold only that product.
- Voice: "two wheeler loan" at the car dealer, "used bike", "consumer durable loan" etc. answer
  **"<Dealer> deals in new <product> loans only."** and do not navigate; the dealer's own product (or no product named)
  goes through.

## 2. Delivery video ("insta feature") — re-enabled

`DEMO_SHOWN = ['delivery', 'taInf']` in `src/config/demo.ts`. Shown again in the demo:
- Photo / video consent at the customer OTP (Search by mobile) — needed for the customer photo on the end card.
- Docs: "Asset delivery photo" opens the live camera (DeliveryPhoto) again; with consent it leads into the creative.
- Disbursal success: **Make delivery video** (primary), **Start next loan** (secondary, strongly visible),
  **View cases done** (ghost); once made, a "<Name>'s delivery video is ready" row opens the player.
- DeliveryCreative, the delivery video player (VideoPlayer), and its **Post to Instagram** sheet. In the demo each demo
  dealer's Instagram is shown as connected (@shreeautomall.pune, @saimotors.kothrud, @deccancv.chakan); posting is
  simulated ("Demo: publishing is simulated, with no call to Meta"). No Connected-accounts row is needed.
- Voice: `TAKE_DELIVERY_PHOTO`, "photo lo" (live camera), "Ramesh ka video", make-video intents work.

Still hidden: My creatives list (incl. its Delivery videos list), offer videos, festive videos, creative cards on Home,
dealership branding. **Pending-delivery-video card on Home: left OFF** — Home stays the tiles; the video is reached from
the Disbursal success screen (a static Home card would read as a reminder / suggestion).

**Template per product:** the existing template selection is used. Hero vehicles (TW dealer) get the **Hero v5
delivery video** as in v1.5.4 (photo-remove-154: no face in the ride, no baked photo on the end card); the customer's
consented live photo renders on the end card, and without consent / photo it falls back to the text end card.
`assets/delivery` is byte-identical to v1.5.4 (no board-fix-155 assets). Car and CV dealers (and non-Hero two-wheelers)
get the generic animated class C delivery card ("Thank you for choosing <Dealer>", dealer block, OEM chip, bank line).
Nothing says "bike", "ride" or "helmet" for car / CV: their Instagram hashtag is #NewCar / #NewCommercialVehicle
(full app keeps #NewRide); the photo placeholder icon is a car / truck.

## 3. Zippy: no proactive suggestions (demo)

`DEMO_NO_PROACTIVE_ZIPPY` (= `demoHidden('proactiveZippy')`) with pure helpers `proactiveTip`, `proactiveNudge`,
`nudgeClockRuns`, `routeMood` (all take the flag; unit-tested both ways). Zippy answers only when the dealer taps it,
taps the mic or speaks. Silenced in the demo:

| Source | File |
|---|---|
| Once-per-screen tip bubble ("Ready when you are…" on Home, every screen tip / tip override) | `components/assistant/ZippyBubble.tsx` (+ `tips.ts` texts unused) |
| Tutorial nudges: first-visit, idle / stuck detection, validation-error nudge, web forced nudge | `tutorial/tutorialStore.ts`, `tutorial/useTutorialNudges.ts` (no 1 s idle clock at all) |
| Route celebration (Disbursal "cheer" hop + sparkles loop) → quiet idle mascot | `components/assistant/zippyStore.ts` |
| Floating Zippy wandering over content → rests docked in the header by default (a stored choice still wins) | `components/assistant/zippyStore.ts` |
| TA / INF typed-amount spoken error after a pause (typing is not asking) — the field still shows the error | `screens/TaInfScreen.tsx`, `components/TaInfForms.tsx` |
| Money in flight / alerts / help nudges | already hidden with their features (v1.5.6) |

Audited and kept (they answer the dealer): assistant sheet contents when opened, answers, "did you mean" chips shown as
the reply to a query, spoken validation for a value the dealer *spoke*, the consent "Listen" button, the player's
narration button, and the confirmation rules (destructive actions need Confirm; payments / final submit need a spoken
yes). No screen speaks a prompt on entry (checked Face KYC, OTP, mandate, e-sign, docs, TA).

## 4. TA / INF — ON (addendum)

`taInf` is in `DEMO_SHOWN`, so `DEMO_HIDE_TAINF` is false, the TaInf route is registered, the guard lets it through and
the TA voice intents (`OPEN_TA_INF`, `TA_REPAY`, `ENHANCE_TA_LIMIT`, `SET_DRAWDOWN_AMOUNT`, invoices-to-claim) work.
Home shows the 4 tiles plus the existing **Get working capital** tile as a full-width card under the 2x2 grid. The demo
dealers have no facility yet, so it opens "Avail a limit from IDFC FIRST" (TA vs INF comparison → Apply for TA / INF
form, prefilled with the dealer's name; example form, no credit check). The module names no vehicle, so the copy fits
all three dealers unchanged.

## Kept / hidden summary (demo)

- **ON:** login (+ demo dealer tiles), Home (one-product hero, Payouts, Portfolio, Cases done, RC pendency, **Get
  working capital (TA / INF)**), the loan journey, delivery video + Instagram share, Profile basics, Zippy on demand.
- **Hidden:** festive videos, My creatives, offer videos, creative cards, branding, help & tutorials, alerts, money in
  flight, upgrade leads, coming soon, scan QR, quick list, dev phase switch, Home extras (Today / Loans / second Payouts
  block / pending-video card), connected accounts row.

## Turn it off

Set `DEMO_MODE = false` in `src/config/phases.ts`: every helper above returns the full-app behaviour (v1.5.4): multi-
product mock dealers (1111 multi-brand TW + car etc.), proactive Zippy, the delivery flow and TA / INF as before. Checked:
`tsc` and `npm run test:voice` with the flag off (only the deliberate "committed build is the demo build" test fails).

## Tests

`src/voice/__tests__/demoDealers.test.ts` (three dealers, one product each; login mapping; catalogue per product; EMI
under the UPI cap; product-only payouts / status / delivery data; voice product guard; Zippy produces nothing by itself;
flag-off equivalents) and `demoMode.test.ts` (delivery and TA / INF shown, the rest hidden, guard and voice rules).

## Screenshots (web static export, 390x844, `/workspace/demo-mode-157/`)

01-home-tw / -cars / -cv, 02-product-step-tw / -cars / -cv, 03-insta-delivery-video, 03b-insta-share,
03c-end-card-customer-photo (web has no camera: a dummy "TEST PHOTO" image was injected into the throwaway web export
for this one shot only), 04-zippy-idle (+ 04-zippy-idle-asset), 04b-zippy-on-demand, 05-login-demo-dealers,
06-taInf-working-capital, 06b-taInf-apply-form.
