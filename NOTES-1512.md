# v1.5.12-demo — delivery video entry on Home for every demo dealer, glass on tiles and buttons, real Instagram icon

Base: v1.5.11-demo (e0c681f), branch `demo-mode-1512`. versionName `1.5.12-demo`, versionCode 39, iOS build 39.
Everything is behind `DEMO_MODE` (`src/config/phases.ts`) via named gates in `src/config/demo.ts`. With the flag off the
full app renders exactly as before (checked: `tsc` passes; `test:voice` 639/641 with the flag off, the two failures being
the deliberate "committed build is the demo build" test and the known "matcher is fast" timing flake).

Scope note: midway, Gaurav said "We can do glassy look later, whatever is done let's go ahead with that". The glass pass
stopped there. What is done is kept (it compiles, the tests pass, it looks right in the screenshots). What is left is
listed under "Glass work left for later".

## 1. Delivery video entry

**RCA.** In the demo the only door to the delivery Instagram video was the Disbursal success screen, and only when the
loan had an active, agreed consent. The Home creatives / delivery card was gated off by `DEMO_HIDE_CREATIVES`
(HomeScreen ~L129) and the pending-video nudge by `DEMO_HIDE_HOME_EXTRAS` (~L136). After a Search-by-mobile journey where
the consent box was unticked, Disbursal showed no CTA at all, so the feature looked missing.

**Gate.** `demoDeliveryEntry()` / `DEMO_DELIVERY_ENTRY`: `{ homeCard, toolsRow, disbursalAlways, demoPhoto, voice,
ensureConsent }`. All true in the demo, all false with the flag off (`deliveryEntry1512.test.ts`).

**Doors (demo only):**
- Home: a maroon glass card in the Actions section, under the full-width TA/INF card. Title "Make a delivery video",
  caption "Post the customer's delivery to Instagram". When a video already exists: "<Name>'s delivery video is ready" /
  "Watch it, then post to Instagram" (opens the player), plus a small "Make a new one" pill (opens DeliveryPhoto for that
  loan). It works with no loan done. If the latest journey loan has a pending video, the card leads there first.
- Profile → "Delivery videos" row: same target.
- Disbursal: always offers "Make delivery video". If the loan's consent was declined or missing, a demo consent is
  recorded first (like `demoTreatsQrAsConsented`).
- Voice: "delivery video", "make delivery video", "instagram video" and "insta reel" give a local `DELIVERY_CREATIVE`
  command → Home with filter `dv_entry` → the same target. Not blocked by `demoBlocksCommand`. No hidden route is opened:
  My creatives stays hidden, and the player's list button goes Home in the demo.
- Camera: "Use demo photo" is a visible frost pill under the shutter even when the camera works, and also on the
  permission-denied card. Make video now replaces the creative screen with the player, which shows "Making video…" for
  about 2.5 s and then the video.
- `ensureDemoDeliveryConsent` makes sure the entry target always has an active, agreed consent, so `checkGate` and
  `afterCapture` never block.

**Per dealer, no loan done** (the seeded delivery customer; the card shows the ready state and opens the player):

| Dealer | Loan | Customer · vehicle | Creative | Step |
|---|---|---|---|---|
| 4444 Demo Honda Dealer | TW-284392 | Elisha · Honda Activa 6G | DV-ELISHA (the exact Elisha MP4) | player |
| 1111 Shree Auto Mall | TW-184392 | Ramesh Kulkarni · Hero Splendor+ | DV-RAMESH (Hero v5) | player |
| 2222 Sai Motors | CR-20417 | Priya Deshmukh · Maruti Swift | DV-PRIYA (class C card) | player |
| 3333 Deccan CV | CV-30218 | Manoj Verma · Tata Ace Gold | DV-MANOJ (class C card) | player |

"Make a new one" → DeliveryPhoto → Use photo → DeliveryCreative → Make video → player (Instagram / Share / Download as in
v1.5.9, `deliveryExport.ts`).

**Native Android.** No web-only APIs were added. The path uses React Navigation, expo-linear-gradient, RN `Image`, RN
`Share`, expo-file-system (Download), `elishaVideoAsset.native.ts` for the Elisha MP4, and "Use demo photo" when the
camera permission is denied.

## 2. Glass on tiles and buttons (partial, see the scope note)

**Gate.** `demoGlass().controls` (also `GLASS_CONTROLS` in `components/ui.tsx`). Flag off: every converted component
takes its old code path unchanged.

**Recipe.** This is the v1.5.11 recipe applied centrally. `theme/glass.ts` `controlGlass(kind)` is pure, so it can be
tested. `components/Glass.tsx` `GlassFill` is an absolute layer drawn as the first child of an existing control, so the
size, padding and layout do not change. It draws a translucent gradient body, a top sheen (or a thin edge strip on
white-text glass), an inner rim, and an outer rim when the control has no border of its own.

Each control has an opaque cream base under the glass. This stops Android's elevation shadow from showing through the
glass, and it makes the on-screen colour match the colour the contrast test computes.

The kinds are: frost, gold (= the "Search by mobile" `GLASS_GOLD`), maroon (= the name plate's `GLASS_MAROON_TEXT`),
secondary (frost + maroon rim), success, dark, inverse, sheet, and `soft:<wash>`.

**Converted.**
- Shared components:
  - `Button`: primary = gold glass; brand = maroon glass; secondary = frost with a maroon rim; success = green glass;
    disabled stays solid grey; ghost gets a faint frost while pressed.
  - `PressableScale glass=` prop and `GlassBox`.
  - `Card`: frost; a tinted card keeps its tint as the glass tint.
  - `Badge`, `Pill`, `Banner`, `Field` (frost, with a maroon focus ring), `OtpInput`, `Segmented` (including the
    inverse track on the hero).
  - `Sheet`: frost surface and a glass handle.
  - `Toast`: ink glass.
  - Header Home button: a small FAB-style glass disc.
  - `StepProgress`: glass segments.
  - `Chip`, `StatCard`, date steppers, `AlertCard` (card variant), the amount `Slider` −/+ buttons.
- Delivery player: the `VideoActionBar` wells (gold glass Instagram, smoked glass Share / Download / Print).
- Screen tiles and rows:
  - Home: the action tile bodies and the avatar disc.
  - Login: the demo dealer tiles.
  - Asset: the vehicle and tenure options.
  - Face KYC: the method cards.
  - Docs: the document rows.
  - Payouts: the "Claim now" button.
  - RC: the rows and the RC share pill.
  - TA/INF: the form pill.
  - Assistant sheet: the buttons and chips.
  - Delivery creative: the name options and the Hero pair pill.

The v1.5.11 surfaces (FAB, mic, Zippy, tile chips, IDFC logo, name plate, OEM badges, Search by mobile) are unchanged
(glass1511 test).

**Contrast** (effective colours: glass over its base or background, body sampled at t = 0.3 / 0.5 / 0.7, plus the sheen
at the text's top edge; asserted in `src/voice/__tests__/glass1512.test.ts`):

| Glass | Background | Text | Worst | Centre |
|---|---|---|---|---|
| gold (primary button) | cream | ink | 8.84 | 10.00 |
| maroon (brand button, selected chip / segment) | cream | white | 6.58 | 7.57 |
| secondary | cream | maroon | 7.74 | 7.85 |
| success | cream | white | 5.05 | 5.41 |
| frost (card / tile / row / input) | cream | ink / secondary / muted | 18.22 / 7.14 / 5.06 | 18.48 / 7.25 / 5.14 |
| sheet | over the scrim, worst case black | ink / secondary | 18.05 / 7.08 | 18.34 / 7.19 |
| dark (toast) | ink | white | 13.73 | 15.70 |
| inverse (Segmented on the hero) | #9D1D27 / #6E0A0F | white | 5.40 / 7.68 | 5.82 / 8.44 |
| soft neutral / warning / danger / brand / info | cream | tone ink | 6.38 / 5.29 / 5.63 / 6.60 / 6.07 | — |
| soft success / cta | cream | deeper ink (`glassInk`) | 5.54 / 6.15 | — |

Icons are ≥ 3:1 everywhere: the header disc glyph is white on FAB glass, and chevrons are secondary ink on frost.

The full app's flat success pill (#2B8767 on #E3F5EF = 3.90) and gold-dark pill (#A26B00 on #FDF0D9 = 4.02) were already
under 4.5:1. On glass the demo uses one step deeper inks (#1E6B51, #7A5000). The full app is unchanged.

Performance: static gradients only, no blur, no per-frame animation.

Web-only fix: an input with no position was painted under the absolute glass layer on web (CSS paint order). Inputs on
glass get `position: 'relative'`, which is already the native default.

## Glass work left for later

- Profile rows; Payouts / Cases / Portfolio list rows. They sit inside a glass Card, but each row is not a glass tile of
  its own.
- Scan QR: the "Camera access is off" card body (its buttons are glass), and the "Use demo QR" link.
- e-Sign and Mandate screen bodies (cards and buttons are converted through `Card` / `Button`), the Disbursal timeline
  dots, the Docs "Don't release" strip, the RC-upload reminder strip.
- LivePhotoCapture: the close disc and the stamp panel. The shutter and "Use demo photo" are done.
- The delivery player's header close button and its Consent chip; DeliveryCreative's preview frame.
- AssistantSheet's text input row (not checked) and EmptyState / ErrorState icon circles.
- `AlertCard` row variant (Alerts inbox, hidden in the demo); features hidden in the demo (PromptComposer,
  TemplateGallery, VisualPicker, FestiveReadyCard, Help, dev phase switch).
- A full re-screenshot of every screen. Shots 06–26 were taken before the last two changes (the Instagram icon and the
  slider stepper glass); the `after-*` shots show the final player and sheet.

## 3. Instagram icon (addendum, Gaurav: "Use the insta logo from screenshot")

- Source: `/workspace/demo-mode-1512/assets-in/insta-screenshot.jpg` (1080x2340).
- Crop: Python PIL, the tight bounds of the icon by saturation, box (x 102–250, y 304–452), 148x148, native resolution,
  no resize.
- Mask: the icon's own corner shape is a squircle. The flat edge is only about 30 px long, so the corner radius is about
  38 %, not 22 %. It is masked with a rounded rectangle, radius 56 px, inset 1.5 px, 8x supersampled. 0 wallpaper-fringe
  pixels remain. No redraw, no recolour.
- Asset: `assets/brand/instagram-icon.png`. Preview: `/workspace/demo-mode-1512/instagram-icon-crop-preview.png`.
- Gate: `demoInstagramIcon()` / `DEMO_INSTAGRAM_ICON`. `components/InstagramMark.tsx` draws it as-is: square, no tint,
  dimmed when its button is disabled.
- Used on:
  - every `Button icon="instagram"`: "Post to Instagram", "Connect / Reconnect Instagram", "View on Instagram";
  - the player's Instagram well;
  - the Post to Instagram sheet header;
  - Profile → Delivery videos;
  - the Home card (when no video is ready).
- Flag off: the old glyph.

## Turn it off

`DEMO_MODE = false` in `src/config/phases.ts`.

## Tests

`glass1512.test.ts` (new): the gate and the contrast of every control glass kind. `deliveryEntry1512.test.ts` (new):
each dealer → a valid loanId + step, the gate never blocks, the gate on/off, and the voice route. `glass1511` (the
`controls` key was added to its deepEqual), demoQr, hondaDealer (Hero-free walker still 0) and demoMode all pass.

`npm run test:voice`: 641/641.
