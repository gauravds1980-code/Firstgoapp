/**
 * v1.5.11-demo — the glass gate and recipe. Pure Node.
 *  - demoGlass(true): every glass surface on (mic, Zippy, tiles, logo, OEM badges, name plate, TA/INF gap, the gold
 *    "Search by mobile" CTA); demoGlass(false): all off, so the full app renders exactly as before.
 *  - OEM marks: Honda / Hero → real logo files; Maruti Suzuki / Tata Motors → text wordmark; multi-brand → no badge.
 *  - The Scan QR FAB glass stops are the v1.5.10 values; contrast: icons ≥ 3:1, text ≥ 4.5:1 (effective colours).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { demoGlass, DEMO_GLASS, homeScanQrEntry } from '../../config/demo';
import { DEMO_MODE } from '../../config/phases';
import { dealerOemMark, OEM_LOGO_FILE, OEM_LOGO_PX, oemMarkFor } from '../../config/oemBrand';
import { effectiveSamples, GLASS_FROST, GLASS_GOLD, GLASS_MAROON_TEXT, GLASS_MAROON_UI, glassStops, over, parseColor } from '../../theme/glass';

function lum(hex: string): number {
  const [r, g, b] = parseColor(hex);
  const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: string, b: string): number {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const worst = (fg: string, bgs: string[]) => Math.min(...bgs.map((b) => contrast(fg, b)));
const WHITE = '#FFFFFF', INK = '#121212', CREAM = '#FDF4EF';
const MAROON = '#9D1D27', MAROON_DARK = '#6E0A0F', HERO_TOP = '#B43140', GOLD = '#EFA834';

test('gate: demo → every glass surface on (incl. the gold Search by mobile CTA); flag off → all off', () => {
  const on = demoGlass(true);
  assert.deepEqual(on, { mic: true, zippy: true, tiles: true, logo: true, oemBadge: true, namePlate: true, taInfClear: homeScanQrEntry(true).fab, searchCta: true, controls: true });
  const off = demoGlass(false);
  for (const [k, v] of Object.entries(off)) assert.equal(v, false, k);
  assert.equal(DEMO_GLASS.searchCta, DEMO_MODE);
  assert.equal(DEMO_GLASS.mic, DEMO_MODE);
});

test('Search by mobile: gold glass is a bright gold (the CTA gold tint) and its ink label is ≥ 4.5:1 over the maroon hero', () => {
  assert.deepEqual(glassStops(GOLD), GLASS_GOLD);
  for (const s of GLASS_GOLD) { const [r, g, , a] = parseColor(s); assert.ok(r >= 200 && g >= 130 && a >= 0.88, s); }
  for (const bg of [HERO_TOP, MAROON, MAROON_DARK]) {
    const body = effectiveSamples(GLASS_GOLD, bg); // where the label sits
    assert.ok(worst(INK, body) >= 4.5, `${bg} ${worst(INK, body)}`);
    // even the deepest corner of the pill
    assert.ok(contrast(INK, over(GLASS_GOLD[2], bg)) >= 4.5);
  }
});

test('Scan QR FAB glass is the v1.5.10 recipe, unchanged', () => {
  assert.deepEqual([...GLASS_MAROON_UI], ['rgba(200,72,88,0.74)', 'rgba(158,24,36,0.82)', 'rgba(110,10,15,0.90)']);
  assert.deepEqual(glassStops(MAROON), GLASS_MAROON_UI);
  assert.deepEqual(glassStops(MAROON, 'text'), GLASS_MAROON_TEXT);
  assert.deepEqual([...GLASS_FROST], ['rgba(255,255,255,0.92)', 'rgba(255,246,240,0.80)']);
});

test('contrast: tile icons ≥ 3:1 on their glass chips over the white card; white text on text-glass ≥ 4.5:1', () => {
  const tiles: [string, string, string][] = [
    ['payouts', '#CE993E', INK], ['portfolio', '#155C7C', WHITE], ['cases', '#1E2F5C', WHITE], ['rc', '#8D2323', WHITE], ['tainf', MAROON_DARK, WHITE],
  ];
  for (const [name, tint, glyph] of tiles) {
    const r = worst(glyph, effectiveSamples(glassStops(tint), WHITE));
    assert.ok(r >= 3, `${name} ${r.toFixed(2)}`);
  }
  assert.ok(worst(WHITE, effectiveSamples(GLASS_MAROON_UI, CREAM)) >= 3); // FAB / mic glyph
  assert.ok(worst(WHITE, effectiveSamples(GLASS_MAROON_TEXT, CREAM)) >= 4.5); // name plate / logo tile / user bubble
  assert.ok(contrast(INK, over(GLASS_FROST[1], MAROON)) >= 4.5); // OEM badge / Zippy bubble text
});

test('OEM marks: Honda / Hero real logo files (aspect kept); Maruti Suzuki / Tata Motors text wordmarks; multi-brand none', () => {
  const h = oemMarkFor('Honda')!;
  assert.equal(h.logo, 'honda');
  assert.equal(h.aspect, OEM_LOGO_PX.honda.w / OEM_LOGO_PX.honda.h);
  assert.equal(oemMarkFor('Hero')!.logo, 'hero');
  assert.equal(oemMarkFor('Hero MotoCorp')!.logo, 'hero');
  for (const n of ['Maruti Suzuki', 'Tata Motors']) { const m = oemMarkFor(n)!; assert.equal(m.logo, null); assert.equal(m.name, n); assert.equal(m.aspect, 1); }
  assert.equal(oemMarkFor(''), null);
  assert.equal(dealerOemMark({ type: 'multiBrand', oem: 'Hero' }), null);
  assert.equal(dealerOemMark({ type: 'dealer', oem: 'Tata Motors' })!.logo, null);
  for (const f of Object.values(OEM_LOGO_FILE)) assert.ok(existsSync(join(process.cwd(), f)), f);
});
