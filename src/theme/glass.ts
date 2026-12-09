/**
 * v1.5.11-demo: the ONE glass recipe (pure: no React Native imports, so node tests can check its contrast).
 *
 * expo-blur is not in this build, so the frost is faked with translucent expo-linear-gradient layers, exactly as the
 * v1.5.10 Scan QR FAB did: a translucent tinted gradient body (alpha ~0.74 → 0.90), a 1.5dp white rim @0.80 + a faint
 * inner rim, a white top-sheen lens + a faint bottom glow, and a soft raised shadow. Rendered by components/Glass.tsx.
 *
 * Variants:
 * - `ui`   (icons / discs): the FAB recipe. For maroon it is byte-for-byte the v1.5.10 FAB gradient.
 * - `text` (plates / bubbles carrying white text): the same look with a deeper, less transparent body so white text
 *   keeps ≥ 4.5:1 over the cream canvas.
 * - frost: translucent WHITE glass (the Scan QR label pill, OEM badges, Zippy's speech bubble) with dark text.
 */

export type GlassStrength = 'ui' | 'text';

/** The v1.5.10 FAB maroon glass (unchanged). */
export const GLASS_MAROON_UI = ['rgba(200,72,88,0.74)', 'rgba(158,24,36,0.82)', 'rgba(110,10,15,0.90)'] as const;
/** Deeper maroon glass for plates that carry white text. */
export const GLASS_MAROON_TEXT = ['rgba(176,44,58,0.90)', 'rgba(150,22,34,0.94)', 'rgba(104,9,14,0.97)'] as const;
export const GLASS_LOCATIONS = [0, 0.55, 1] as const;
/**
 * Gold glass for the Home hero's primary CTA ("Search by mobile"): the app CTA gold (#EFA834) as a translucent glass
 * body (a lighter honey top-left, the CTA gold, a deeper amber bottom-right). It sits on the maroon hero, so the alphas
 * stay high (0.88 → 0.95) to keep it a clearly BRIGHT gold glass and the dark ink label ≥ 4.5:1 even over primaryDark.
 */
export const GLASS_GOLD = ['rgba(255,208,118,0.88)', 'rgba(239,168,52,0.92)', 'rgba(214,140,28,0.95)'] as const;
/** White frosted glass (the v1.5.10 Scan QR label pill). */
export const GLASS_FROST = ['rgba(255,255,255,0.92)', 'rgba(255,246,240,0.80)'] as const;

export const GLASS_RIM = 'rgba(255,255,255,0.80)';
export const GLASS_RIM_W = 1.5;
export const GLASS_INNER_RIM = 'rgba(255,255,255,0.22)';
/** Top sheen lens (FAB values) and the softer one used on small chips so a white glyph keeps its contrast. */
export const GLASS_SHEEN = ['rgba(255,255,255,0.62)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)'] as const;
export const GLASS_SHEEN_SOFT = ['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)'] as const;
export const GLASS_GLOW = ['rgba(255,255,255,0)', 'rgba(255,255,255,0.18)'] as const;
/** Hairline rim for frost glass on light backgrounds (Scan QR label pill). */
export const FROST_RIM = 'rgba(110,10,15,0.22)';

type RGB = [number, number, number];
function hexRgb(hex: string): RGB {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)) as RGB;
const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/**
 * Glass body stops for a tint colour (tile accent colours). Mirrors the maroon recipe: a lighter top-left
 * (tint toward white), the tint itself, a darker bottom-right (tint toward black). Tile chips use the deeper
 * alphas (0.86 → 0.96) because a 40dp chip sits on a WHITE card: the FAB's 0.74 would wash a teal / navy chip out.
 */
export function glassStops(tint: string, strength: GlassStrength = 'ui'): readonly [string, string, string] {
  if (tint.toUpperCase() === '#9D1D27') return strength === 'text' ? GLASS_MAROON_TEXT : GLASS_MAROON_UI;
  if (tint.toUpperCase() === '#EFA834') return GLASS_GOLD;
  const c = hexRgb(tint);
  const a = strength === 'text' ? [0.9, 0.94, 0.97] : [0.86, 0.92, 0.96];
  return [rgba(mix(c, [255, 255, 255], 0.16), a[0]!), rgba(c, a[1]!), rgba(mix(c, [0, 0, 0], 0.28), a[2]!)];
}

/** 'rgba(r,g,b,a)' or '#RRGGBB' → [r,g,b,a]. */
export function parseColor(s: string): [number, number, number, number] {
  const m = /rgba?\(([^)]+)\)/.exec(s);
  if (!m) { const [r, g, b] = hexRgb(s); return [r, g, b, 1]; }
  const p = m[1]!.split(',').map((x) => parseFloat(x));
  return [p[0]!, p[1]!, p[2]!, p[3] ?? 1];
}

/** Composite `top` (rgba) over an opaque `bg` (#hex / rgba) → '#RRGGBB'. */
export function over(top: string, bg: string): string {
  const [r, g, b, a] = parseColor(top);
  const [R, G, B] = parseColor(bg);
  const o = [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)].map((v) => Math.round(v).toString(16).padStart(2, '0'));
  return `#${o.join('')}`.toUpperCase();
}

/** Linear interpolation inside a 3-stop gradient at t (0..1), with GLASS_LOCATIONS. */
export function stopAt(stops: readonly string[], t: number): string {
  const loc = [0, 0.55, 1];
  const i = t <= loc[1]! ? 0 : 1;
  const u = (t - loc[i]!) / (loc[i + 1]! - loc[i]!);
  const a = parseColor(stops[i]!), b = parseColor(stops[i + 1]!);
  const c = a.map((v, k) => v + (b[k]! - v) * u);
  return `rgba(${Math.round(c[0]!)},${Math.round(c[1]!)},${Math.round(c[2]!)},${c[3]!.toFixed(3)})`;
}

/**
 * Effective (composited) colours behind a centred glyph / text on the glass over `bg`: the body sampled where the
 * glyph sits (t = 0.3, 0.5, 0.7 along the diagonal), plus the sheen at the glyph's top edge (`sheenTop`: the
 * sheen alpha that remains there). Used for the contrast table in NOTES-1511.md and the tests.
 */
export function effectiveSamples(stops: readonly string[], bg: string, sheenTop = 0): string[] {
  const body = [0.3, 0.5, 0.7].map((t) => over(stopAt(stops, t), bg));
  return sheenTop > 0 ? [...body, over(`rgba(255,255,255,${sheenTop})`, body[0]!)] : body;
}
