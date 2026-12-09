# v1.5.10-demo — the circular Scan QR button is back on Home, with a glass look

Gaurav: "Scan qr circular icon was there in bottom of the screen where is that", then "Make it glassy this time around".

Base: v1.5.9-demo (6962b45). versionName `1.5.10-demo`, versionCode 37, iOS build 37. Everything stays behind `DEMO_MODE`
(`src/config/phases.ts`). With the flag off, the full app's FAB is exactly as before.

## 1. Circular Scan QR FAB restored (all 4 demo dealers)

- Gate: `homeScanQrEntry(demo)` in `src/config/demo.ts` returns `{ fab, glass, inHero }`. In the demo it returns
  `{ fab: true, glass: true, inHero: false }`. In the full app it returns `{ fab: true, glass: false, inHero: false }`, the
  same as v1.5.9 flag off. The gate does not depend on the dealer, so 1111, 2222, 3333 and 4444 get the same Home.
- `HomeScreen.tsx`: the fixed bottom-centre FAB is in its original full-app position and size (72dp disc, `fabBottom`,
  `FAB_H`), with the "Scan QR" label pill under it and the cream fade behind it. Its tap does the same thing as before:
  haptic, then `ScanQr`. The QR journey itself is unchanged.
- **Overlap with TA / INF:** the scroll content already reserves `fabBottom + FAB_H + max(ZIPPY_SAFE_GUTTER, PAY_CLEAR)`
  at the bottom. That is the full-app padding, and it was kept in v1.5.9 too. So the "Get working capital" card scrolls
  fully clear above the button, its label and the fade (screenshots 02 / 04 / 07). At rest the card's top edge shows
  under the fade, the same pattern the full app uses for its last rows. No card was moved or shrunk.
- **Mic / Zippy:** the voice mic is still anchored with `alignedMicBottom(fabBottom, 72)`, so it sits level with the
  disc (same centre line), 16dp from the right edge. That leaves about 90dp between the FAB's right edge and the mic, so
  there is no overlap. Zippy rests docked in the header. Floating Zippy (full app) still gets the FAB zone as Home's
  footer (`reportFooterHeight`), and the tip slot and UTR toast still sit above `fabBottom + FAB_H`. None of this changed.

## 2. Hero "Scan customer QR" entry: dropped

With the circular button back, the hero's outlined **Scan customer QR · fastest** button started the same action a
second time, one thumb-length above it, so it was redundant. The hero now shows **Search by mobile** plus the full app's
one-line hint **"or tap Scan QR below · fastest"**, which points at the circular button and keeps the "fastest" cue.
The hero is shorter and tidy, with no gap left behind. The hero layout is otherwise unchanged.

## 3. Glass look (demo only; `GlassQrDisc` / `GlassQrLabel` in HomeScreen.tsx)

expo-blur is not in this build, so the frost is faked with expo-linear-gradient layers:
- Disc: a translucent maroon glass gradient (rgba 200,72,88 @0.74 → 158,24,36 @0.82 → 110,10,15 @0.90, top-left to
  bottom-right). The cream page and card edges show through a little.
- A thin white rim (1.5dp, white @0.80) and a faint inner rim (white @0.22, inset 3dp).
- A soft top sheen: a white @0.62 → 0.02 lens over the top half. A faint white glow at the bottom edge adds depth.
- The existing `elevation.raised` maroon shadow, on an unclipped wrapper so it also shows on iOS.
- The QR icon is crisp white, 32dp, the same glyph as before.
- Label pill: frosted white glass (white @0.92 → cream @0.80), a thin maroon hairline rim, maroon "Scan QR" text and the
  `elevation.card` shadow.
- No gold ring on the glass version: a thick gold ring made it look heavy rather than glass. The maroon / white palette
  matches the hero and the mic. Static, with no new animation (the press scale comes from the existing `PressableScale`).

Full app (flag off): the solid maroon disc with the 4dp gold ring and the maroon label pill, the same JSX as before.

## Tests

`src/voice/__tests__/demoQr.test.ts`: in the demo the FAB is shown with glass and no hero button, for all four dealer
suffixes. With the flag off the FAB is shown with no glass and no hero button. `npm run test:voice`: 624/624. Flag off:
tsc passes and 623/624; the only failure is the deliberate "committed build is the demo build" test. The Honda Hero-free
walker (`hondaDealer.test.ts`) still finds 0 hits.

## Screenshots (web static export, 390x844 @2x, `/workspace/demo-mode-1510/`)

01-home-honda-top, 02-home-honda-scrolled-tainf, 03-home-tw-top, 04-home-tw-scrolled-tainf, 05-fab-closeup (3x crop),
06-home-car-top, 07-home-car-scrolled-tainf, 08-home-cv-top.

## Turn it off

`DEMO_MODE = false` in `src/config/phases.ts`.
