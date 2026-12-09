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

/* ---------------- v1.5.12-demo: glass on every tile and button ---------------- */

/**
 * Gaurav: "Make every tile and button glassy". The SAME recipe as v1.5.11 (translucent gradient body, white rim, soft
 * sheen, soft shadow), applied centrally by components/Glass.tsx `GlassFill` (an absolute layer drawn under a control's
 * own content, so sizes / padding / layout never change). Gate: `demoGlass().controls` (config/demo.ts).
 *
 * Kinds (all pure values, so glass1512.test.ts can composite them and check contrast):
 * - `frost`: white glass for cards / tiles / rows / inputs (ink + secondary text).
 * - `gold`: bright gold glass for the primary CTA (`Button` primary), ink label — GLASS_GOLD, as "Search by mobile".
 * - `maroon`: deep maroon glass (`text` strength) for brand buttons, selected chips / segments; white label.
 * - `secondary`: frost body + a maroon-tinted rim; maroon label.
 * - `success`: deep green glass for a Button's success state; white label.
 * - `dark`: ink glass for toasts; white text.
 * - `inverse`: light white glass on the maroon hero (Segmented inverse track); white text.
 * - `sheet`: near-opaque frost for bottom sheets (sits over the dim scrim).
 * - `soft:<hex>`: a tinted frost from a soft tone wash (Pill / Banner / AlertCard / tone cards); the tone ink on top.
 * Disabled controls keep their solid grey (no glass) so "disabled" stays unmistakable.
 */
export type ControlGlassKind = 'frost' | 'gold' | 'maroon' | 'secondary' | 'success' | 'dark' | 'inverse' | 'clear' | 'sheet' | `soft:${string}`;
export type GlassSheenKind = 'top' | 'edge' | 'none';
export interface ControlGlass { stops: readonly [string, string, string]; rim: string; inner: string; sheen: GlassSheenKind }

export const GLASS_FROST_BODY = ['rgba(255,255,255,0.96)', 'rgba(255,255,255,0.84)', 'rgba(255,245,240,0.92)'] as const;
export const GLASS_SHEET_BODY = ['rgba(255,255,255,0.985)', 'rgba(255,252,250,0.96)', 'rgba(253,245,240,0.975)'] as const;
export const GLASS_SUCCESS = ['rgba(40,128,98,0.96)', 'rgba(32,114,86,0.97)', 'rgba(22,90,67,0.98)'] as const;
export const GLASS_DARK = ['rgba(60,60,66,0.95)', 'rgba(34,34,34,0.96)', 'rgba(18,18,18,0.97)'] as const;
export const GLASS_INVERSE = ['rgba(255,255,255,0.24)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0.10)'] as const;
/** v1.5.13-demo: a faint clear glass for tinted chips on the dark player (keeps the chip's own wash and its ink ≥ 4.5:1). */
export const GLASS_CLEAR = ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.03)'] as const;
/** Hairline outer rim for frost on the light canvas (a white rim alone vanishes on cream). */
export const FROST_EDGE = 'rgba(110,10,15,0.13)';
/** Maroon-tinted rim of the secondary button. */
export const SECONDARY_RIM = 'rgba(157,29,39,0.62)';
/** Top sheen ('top'): white from SHEEN_TOP_A at the top edge to 0 at SHEEN_TOP_H of the height. */
export const SHEEN_TOP_A = 0.5;
export const SHEEN_TOP_H = 0.5;

/** A tinted frost from a soft tone wash (e.g. #E3F5EF success wash): lighter top, the wash, a touch deeper bottom. */
export function softGlassStops(tint: string): readonly [string, string, string] {
  const c = hexRgb(tint);
  return [rgba(mix(c, [255, 255, 255], 0.45), 0.94), rgba(c, 0.9), rgba(mix(c, [0, 0, 0], 0.04), 0.95)];
}

export function controlGlass(kind: ControlGlassKind): ControlGlass {
  const white = (a: number) => `rgba(255,255,255,${a})`;
  switch (kind) {
    case 'frost': return { stops: GLASS_FROST_BODY, rim: FROST_EDGE, inner: white(0.95), sheen: 'top' };
    case 'gold': return { stops: GLASS_GOLD, rim: GLASS_RIM, inner: GLASS_INNER_RIM, sheen: 'top' };
    case 'maroon': return { stops: GLASS_MAROON_TEXT, rim: GLASS_RIM, inner: GLASS_INNER_RIM, sheen: 'edge' };
    case 'secondary': return { stops: GLASS_FROST_BODY, rim: SECONDARY_RIM, inner: white(0.95), sheen: 'top' };
    case 'success': return { stops: GLASS_SUCCESS, rim: GLASS_RIM, inner: GLASS_INNER_RIM, sheen: 'edge' };
    case 'dark': return { stops: GLASS_DARK, rim: white(0.22), inner: white(0.08), sheen: 'edge' };
    case 'inverse': return { stops: GLASS_INVERSE, rim: white(0.45), inner: white(0.12), sheen: 'edge' };
    case 'clear': return { stops: GLASS_CLEAR, rim: white(0.4), inner: white(0.14), sheen: 'edge' };
    case 'sheet': return { stops: GLASS_SHEET_BODY, rim: white(0.9), inner: white(0.9), sheen: 'top' };
    default: return { stops: softGlassStops(kind.slice(5)), rim: white(0.9), inner: white(0.7), sheen: 'top' };
  }
}

/**
 * Effective colours behind text on a control glass over `bg`: the body at t = 0.3 / 0.5 / 0.7 plus, for a 'top' sheen,
 * the sheen alpha left at the text's top edge (≈ 30 % down the control → SHEEN_TOP_A × 0.4). 'edge' sheens never sit
 * under text. Used by glass1512.test.ts and the NOTES-1512.md contrast table.
 */
export function controlSamples(kind: ControlGlassKind, bg: string): string[] {
  const g = controlGlass(kind);
  return effectiveSamples(g.stops, bg, g.sheen === 'top' ? SHEEN_TOP_A * (1 - 0.3 / SHEEN_TOP_H) : 0);
}

/** Opaque base under a control's glass (so Android's elevation shadow never shows through the translucent body, and
 * the effective colour is the one the contrast test composites: glass over the cream canvas). Dark / inverse glass sits
 * over its own dark or maroon surface (transparent base). */
export const GLASS_CREAM = '#FDF4EF';
export const glassBase = (kind: ControlGlassKind): string => (kind === 'dark' || kind === 'inverse' || kind === 'clear' ? 'transparent' : GLASS_CREAM);
/** A soft tint as a glass kind, or plain frost when the colour is not a #RRGGBB wash (or is white). */
export function softKind(bg: unknown): ControlGlassKind {
  return typeof bg === 'string' && /^#[0-9a-f]{6}$/i.test(bg) && bg.toUpperCase() !== '#FFFFFF' ? `soft:${bg}` : 'frost';
}

/**
 * Tone inks that were under 4.5:1 on their flat washes in the full app (success #2B8767 on #E3F5EF = 3.90, gold-dark
 * #A26B00 on #FDF0D9 = 4.02): on soft glass (demo) they are drawn one step deeper so every glass text is ≥ 4.5:1.
 */
export const GLASS_INK_FIX: Readonly<Record<string, string>> = { '#2B8767': '#1E6B51', '#A26B00': '#7A5000' };
export const glassInk = (fg: string): string => GLASS_INK_FIX[fg.toUpperCase()] ?? fg;
