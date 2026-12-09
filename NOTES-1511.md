# v1.5.11-demo — glass mic, Zippy, Home tile icons, IDFC logo, OEM logo badges, dealer name plate, glassy Search by mobile

Gaurav liked the v1.5.10 glass Scan QR disc: "Can we have the same glassy look for speech zippy and all the icons namely
payout portfolio etc also make idfc icon glossy", "Idfc bank logo as well make it glassy", "Oem name needs to come with
logo and same should be glassy as well", "Dealer name also in better way with glassy look". After the preview: "Search by
mobile button also make it glassy and start build the apk".

Base: v1.5.10-demo (3cfaac1), branch `demo-mode-1511`. Everything is behind `DEMO_MODE` (`src/config/phases.ts`) via ONE
named gate. With the flag off, the full app renders exactly as before.

## Gate

`demoGlass(demo)` / `DEMO_GLASS` in `src/config/demo.ts` returns
`{ mic, zippy, tiles, logo, oemBadge, namePlate, taInfClear, searchCta }`. In the demo they are all true (`taInfClear` also needs the
Scan QR FAB). With the flag off they are all false. Every call site checks its own flag and otherwise keeps the old JSX
untouched. The v1.5.10 FAB still uses `homeScanQrEntry().glass`.

## One glass recipe

- `src/theme/glass.ts` (pure, so tests can compute contrast): the v1.5.10 maroon glass stops, unchanged
  (rgba 200,72,88 @0.74 → 158,24,36 @0.82 → 110,10,15 @0.90); a deeper `text` strength (@0.90 → 0.97) for glass that
  carries white text; `glassStops(tint)` for tile accent colours (tint lightened top-left, darkened bottom-right,
  @0.86 → 0.96); white rim 1.5 @0.80, inner rim @0.22, sheen lens, bottom glow; frost (white glass) stops; and the
  helpers behind the contrast table (`over`, `effectiveSamples`).
- `src/components/Glass.tsx`:
  - `GlassSurface`: the tinted glass body, rim, sheen (`lens` = FAB, `soft` = small chips, `edge` = a thin strip along
    the top rim for plates and bubbles so no sheen sits under text), glow, inner rim and shadow on an unclipped wrapper
    so iOS draws it.
  - `FrostSurface`: white glass, used for the Scan QR label, OEM badges and Zippy's bubbles.
  - `GlassSheenOverlay`: a diagonal highlight laid over a finished mark.
- The Scan QR FAB (`GlassQrDisc` / `GlassQrLabel` in HomeScreen) now renders through GlassSurface / FrostSurface with the
  same geometry and values (72dp, sheen 2/9/9/30 r27, glow 22, inner rim inset 3 r33). It looks the same as in 1.5.10.

## Where it is applied (demo only)

| Surface | File | Treatment |
|---|---|---|
| Voice mic (bottom-right, every screen) | `src/voice/VoiceMic.tsx` | Idle: FAB glass, white rim, no gold ring. Listening: deeper glass + the 3dp gold ring + the gold halo, so the state cue stays clear. Checking: gold dot, unchanged. |
| Zippy docked avatar (header) | `src/components/assistant/HeaderDockSlot.tsx` | 40dp maroon glass ring around a 33dp frosted window. Zippy is drawn as-is: uniform scale, bust zoom 1.3, a faint sheen over the top. Same tap / drag / long-press. |
| Zippy speech bubbles (assistant sheet) | `src/components/AssistantSheet.tsx` | Zippy's lines on frost glass with ink text. The dealer's lines on maroon `text` glass with white text. Tail corners kept. |
| Home tile icon chips (Payouts, Portfolio, Cases done, RC pendency, TA/INF "Get working capital") | `src/components/phosphor.tsx` `IconWell glass` and `HomeScreen` `ActionTile` | Same 40dp rounded square with the tile's accent colour as glass tint, 1.25dp white rim, soft sheen, card shadow. Glyph colour rule unchanged (`wellGlyph`: ink on mustard, white elsewhere). Tile sizes, layout and text unchanged. |
| IDFC FIRST mark (Home header, every screen header via `Screen`, login hero) | `src/components/BrandMarks.tsx` `IdfcMark` | The same SVG paths, size and white fill on a maroon `text`-glass tile, white rim, soft shadow, plus `GlassSheenOverlay` (soft top highlight @0.30, diagonal band @0.20, pointerEvents none). No redraw or recolour. The wordmark is untouched. On the login hero the glass tile also looks right, so it is kept there (no shadow on maroon). |
| Dealer name plate (Home) | `HomeScreen` `DealerNamePlate` | Maroon `text` glass, white rim, edge sheen, card shadow. Name in bold white (h3 / Inter 700). "type · city" as a caption in white @0.86. OEM badge trailing. Long names (> 18 chars, e.g. "Deccan Commercial Vehicles") keep one full-width line and the badge moves to the right of the secondary line. 1111 is multi-brand, so it has no badge and the line reads "Multi-brand dealer · Baner, Pune". Plate height: 56dp vs about 50 before (3333: 64dp). |
| OEM badge | `src/components/OemBadge.tsx` + `src/config/oemBrand.ts` | Frost glass pill with rim and sheen: [real logo at its own aspect ratio, or a bold text wordmark] + OEM name (+ suffix). Used on the Home hero chip ("Honda only" / "Maruti Suzuki only" / "Tata Motors only"; "All brands" keeps the old chip), the Home name plate, the login demo-dealer tiles, the product step ("Honda models"), and Profile → Manufacturer (OEM). |
| "Search by mobile" (Home hero primary CTA) | `HomeScreen` hero + `GLASS_GOLD` in `theme/glass.ts` | Bright GOLD glass in the same recipe: translucent gold body (honey rgba 255,208,118 @0.88 → CTA gold 239,168,52 @0.92 → amber 214,140,28 @0.95), 1.25dp white rim @0.80 + inner rim, top sheen lens, bottom glow, card shadow, ink icon + label. Same 56dp pill, position, width and shape; still the primary CTA. Flag off: the solid gold pill. |
| Login demo-dealer tiles | `src/screens/DealerLoginScreen.tsx` | Product icon on a 36dp maroon glass disc, plus the OEM badge under the dealer name (none for 1111). |

Payouts / Portfolio screens: their row icons are product glyph wells, not the Home tile chips, so they were left as they
were (per the brief).

## OEM logos (real files only, byte copies, unmodified)

| Dealer | OEM | Badge |
|---|---|---|
| 4444 | Honda | real logo: `assets/oem/honda-emb-red.png` (copy of `/workspace/dealer-research/video-samples/brands/_assets/honda-emb-red.png`, 443x310). The red variant is used on light frost glass. |
| 1111 | none (multi-brand, "All brands") | no badge: this dealer names no OEM anywhere (header line "Multi-brand dealer", chip "All brands", product step "All brands"). The resolver maps "Hero" / "Hero MotoCorp" → `assets/oem/hero-logo.png` (byte copy of `assets/delivery/hero-logo.png`), so a Hero badge would show the real logo, but no 1111 surface names Hero as its OEM. |
| 2222 | Maruti Suzuki | **text wordmark**: no real Maruti Suzuki logo file exists on the box (searched the repo, dealer-research, boom-brand, slides, decks and `find / -iname '*maruti*'`; only car photos turned up; the suzuki-* files are Suzuki motorcycles). |
| 3333 | Tata Motors | **text wordmark**: no real Tata Motors logo file exists on the box. |

## Contrast (effective colours, glass composited over its background; centre and worst of 3 samples along the gradient; asserted in `src/voice/__tests__/glass1511.test.ts`)

| Surface | Background | Glyph / text | Worst | Centre |
|---|---|---|---|---|
| Payouts chip (mustard #CE993E) | white card | ink | 6.69 | 8.14 |
| Portfolio chip (teal #155C7C) | white card | white | 4.88 | 5.81 |
| Cases chip (navy #1E2F5C) | white card | white | 7.62 | 9.70 |
| RC chip (maroon #8D2323) | white card | white | 5.93 | 7.05 |
| TA/INF chip (primaryDark #6E0A0F) | white card | white | 8.20 | 9.93 |
| Scan QR FAB / mic (v1.5.10 glass) | cream | white icon | 4.31 | 5.45 |
| IDFC mark tile / name plate / user bubble (`text` glass) | cream | white | 6.58 | 7.57 |
| Name plate secondary line (white @0.86) | plate glass | — | 5.27 | — |
| OEM badge name (primaryDark) / suffix (muted) | frost over maroon | — | 8.12 / 4.86 | — |
| Zippy bubble / frost on cream | — | ink | 17.6 | — |
| Search by mobile gold glass (label zone t=0.3–0.7) | maroon hero #9D1D27 / primaryDark #6E0A0F / hero top #B43140 | ink #121212 | 7.49 (over #6E0A0F) | 8.30–8.68 |
| Search by mobile gold glass, deepest corner (t=1) | same | ink | 6.34 | — |

All icons are ≥ 3:1 and all text is ≥ 4.5:1. White on the gold chip would fail, so the gold chip keeps the dark glyph.

## Spacing above "Get working capital"

At first open (390x844) the second tile row ends at y=746 and the Scan QR FAB region (disc, label pill and the cream fade)
starts at y=726, so the 136dp TA/INF card can never sit fully above the FAB, and getting it fully below the screen needs
~86dp of extra space (the preview build used ~108dp, which left a ~100dp empty band when scrolled). Final rule (demo
only): if the whole card fits above the FAB, no spacer; otherwise the SMALLEST gap that looks right, capped at 24dp (just
enough to slide the card off-screen if that takes ≤ 24dp). The spacer cancels its own grid gap, so 0 = the old position.
Result: card top 758 → 782 at first open (FAB region starts at 726, FAB label 800–824), so only the card's faded top edge
and the top of its icon chip peek under the cream fade; the title sits below the screen and is never cut by the button;
a short scroll (~120dp, within the unchanged bottom scroll padding) shows it whole above the FAB. Empty space above the
card when scrolled: 36dp (12dp grid gap + 24dp), vs ~120dp in the preview. The card itself is not moved within its row,
resized or shrunk. Measurements per dealer are in the final status.

## Turn it off

`DEMO_MODE = false` in `src/config/phases.ts` turns every flag in `demoGlass()` off.
