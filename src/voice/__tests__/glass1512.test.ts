/**
 * v1.5.12-demo — glass on every tile and button. Pure Node.
 *  - gate: demoGlass(true).controls on; demoGlass(false).controls off (full app: the old flat controls).
 *  - every control glass kind: text ≥ 4.5:1 and icons ≥ 3:1 on its EFFECTIVE colours (glass composited over its base /
 *    background, body sampled at t = 0.3 / 0.5 / 0.7 + the sheen left at the text's top edge).
 *  - the v1.5.11 surfaces are untouched (FAB / gold CTA / frost stops).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoGlass, DEMO_GLASS } from '../../config/demo';
import { DEMO_MODE } from '../../config/phases';
import {
  controlGlass, controlSamples, glassInk, GLASS_CREAM, GLASS_GOLD, GLASS_MAROON_TEXT, GLASS_MAROON_UI, glassBase, over, parseColor, softGlassStops, softKind, type ControlGlassKind,
} from '../../theme/glass';

function lum(hex: string): number {
  const [r, g, b] = parseColor(hex);
  const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const worst = (fg: string, bgs: string[]) => Math.min(...bgs.map((b) => contrast(fg, b)));

const INK = '#121212', WHITE = '#FFFFFF', MUTED = '#54565B', MUTED2 = '#6B6C76', MAROON = '#9D1D27', HERO = '#9D1D27', HERO_DARK = '#6E0A0F', BLACK = '#000000';
// Soft washes and their inks (Pill / Banner / AlertCard / tone cards).
// Success and gold-dark inks are deepened on glass (glassInk): their flat pairs were 3.90 / 4.02 in the full app.
const SOFT: [string, string, string][] = [
  ['neutral', '#F5F1EE', MUTED], ['success', '#E3F5EF', glassInk('#2B8767')], ['warning', '#FFF4DB', '#8A5A00'], ['danger', '#FDECEA', '#B42318'],
  ['brand', '#F9E8E9', MAROON], ['brandWash', '#FCF1F1', MAROON], ['info', '#E7F3F8', '#1A5E86'], ['cta', '#FDF0D9', glassInk('#A26B00')],
];

/** [label, kind, background under the base, text colours, min ratio]. */
export const CONTRAST_CASES: [string, ControlGlassKind, string, string[], number][] = [
  ['Button primary (gold glass) · ink label', 'gold', GLASS_CREAM, [INK], 4.5],
  ['Button brand (maroon glass) · white label', 'maroon', GLASS_CREAM, [WHITE], 4.5],
  ['Button secondary (frost, maroon rim) · maroon label', 'secondary', GLASS_CREAM, [MAROON], 4.5],
  ['Button success (green glass) · white label', 'success', GLASS_CREAM, [WHITE], 4.5],
  ['Card / tile / row / input (frost) · ink, secondary, muted', 'frost', GLASS_CREAM, [INK, MUTED, MUTED2, MAROON], 4.5],
  ['Sheet (frost over the scrim, worst case black) · ink, secondary', 'sheet', BLACK, [INK, MUTED], 4.5],
  ['Toast (ink glass) · white', 'dark', '#121212', [WHITE], 4.5],
  ['Segmented inverse track on the hero · white', 'inverse', HERO, [WHITE], 4.5],
  ['Segmented inverse track on primaryDark · white', 'inverse', HERO_DARK, [WHITE], 4.5],
  ['Selected chip / segment (maroon glass) · white', 'maroon', GLASS_CREAM, [WHITE], 4.5],
  ...SOFT.map(([n, wash, ink]) => [`Soft ${n} glass · its ink`, `soft:${wash}` as ControlGlassKind, GLASS_CREAM, [ink], 4.5] as [string, ControlGlassKind, string, string[], number]),
];

const base = (k: ControlGlassKind, bg: string) => (glassBase(k) === 'transparent' ? bg : glassBase(k));

test('gate: controls on in the demo, off in the full app; the old v1.5.11 keys unchanged', () => {
  assert.equal(demoGlass(true).controls, true);
  assert.equal(demoGlass(false).controls, false);
  assert.equal(DEMO_GLASS.controls, DEMO_MODE);
  for (const [k, v] of Object.entries(demoGlass(false))) assert.equal(v, false, k);
});

test('contrast: every control glass keeps text ≥ 4.5:1 on its effective colours', () => {
  for (const [label, kind, bg, fgs, min] of CONTRAST_CASES) {
    const samples = controlSamples(kind, base(kind, bg));
    for (const fg of fgs) assert.ok(worst(fg, samples) >= min, `${label}: ${fg} ${worst(fg, samples).toFixed(2)}`);
  }
});

test('contrast: icons ≥ 3:1 (header Home disc = FAB glass, player bar wells, chevrons on frost)', () => {
  // Header Home disc: white glyph on the v1.5.10 FAB glass over the white header.
  assert.ok(worst(WHITE, controlSamples('maroon', WHITE)) >= 3);
  assert.ok(contrast(WHITE, over(GLASS_MAROON_UI[1], WHITE)) >= 3);
  // Player bar: ink on gold well, white on the dark well (over the player's ink background).
  assert.ok(worst(INK, controlSamples('gold', '#121212')) >= 3);
  // Chevrons / glyphs in secondary ink on frost.
  assert.ok(worst(MUTED, controlSamples('frost', GLASS_CREAM)) >= 3);
});

test('soft glass keeps the wash as its tint (darkest stop within 4 % of the wash); white or non-hex → plain frost', () => {
  for (const [, wash] of SOFT) {
    const [r, g, b, a] = parseColor(softGlassStops(wash)[1]);
    const [R, G, B] = parseColor(wash);
    assert.deepEqual([r, g, b], [R, G, B]);
    assert.ok(a >= 0.9);
  }
  assert.equal(softKind('#FFFFFF'), 'frost');
  assert.equal(softKind('rgba(1,2,3,0.4)'), 'frost');
  assert.equal(softKind(undefined), 'frost');
  assert.equal(softKind('#E3F5EF'), 'soft:#E3F5EF');
});

test('primary button glass IS the Search-by-mobile gold glass; brand IS the name-plate text glass; v1.5.10 FAB stops unchanged', () => {
  assert.deepEqual(controlGlass('gold').stops, GLASS_GOLD);
  assert.deepEqual(controlGlass('maroon').stops, GLASS_MAROON_TEXT);
  assert.deepEqual([...GLASS_MAROON_UI], ['rgba(200,72,88,0.74)', 'rgba(158,24,36,0.82)', 'rgba(110,10,15,0.90)']);
  // White-text glass never puts a full sheen under the text.
  for (const k of ['maroon', 'success', 'dark', 'inverse'] as const) assert.notEqual(controlGlass(k).sheen, 'top', k);
});
