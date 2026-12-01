/**
 * hero-template-153: Hero v5 dynamic delivery-video template (pure rules, no React Native; unit-tested in Node by
 * services/__tests__/heroDeliveryTemplate.test.ts).
 *
 * A Hero delivery VIDEO is the prepared v5 ride clip (assets/delivery/hero-v5-ride-*.mp4, the inner window only) inside
 * the Hero chrome PNG, with every variable line drawn on top in React Native (HeroDeliveryFrame): the script line, the
 * black ticker, the dealer's red block, the gold phone pill, the opening line over the ride (0.45–4.2 s) and the end
 * card after the ride (11.6–14.5 s). Other brands, banners and posters keep the class C DeliveryFrame card.
 *
 * The ride has no rear-view mirror shot (photo-remove-154: it carried a real face) and the rider shows no face. The
 * customer's live photo appears only on the END CARD, and only with active consent and a live photo on file.
 * Never shown: loan amount, EMI, rate, tenure or loan number.
 */
import type { CreativeFormat, DeliveryDealer, DeliveryVehicle } from './deliveryCreatives';

/* ---------------- Which vehicles ---------------- */

/** Hero MotoCorp (or any make that says Hero). Decided per vehicle, never per dealer (multi-brand dealers). */
export const isHeroVehicle = (v: Pick<DeliveryVehicle, 'make'> | null | undefined): boolean => !!v && /hero/i.test(v.make);

/** The ride template is for the Hero delivery VIDEO only; banners and posters stay on the class C card. */
export const usesHeroTemplate = (v: Pick<DeliveryVehicle, 'make'> | null | undefined, format: CreativeFormat): boolean =>
  format === 'video' && isHeroVehicle(v);

/* ---------------- Layout (mirror of assets/delivery/layout.json) ---------------- */

export type HeroAspect = '4x5' | '9x16';
/** A box as fractions: x / w of the frame width, y / h of the frame height (window boxes: of the window). */
export interface FracBox { x: number; y: number; w: number; h: number }
export interface HeroLayout {
  aspect: number;
  win: FracBox; script: FracBox; ticker: FracBox; dealerRed: FracBox; phonePill: FracBox; navyBar: FracBox; endCardBox: FracBox;
  /** Opening-line bars, in WINDOW (ride clip) fractions. */
  openingBars: { phaseA: [FracBox, FracBox]; phaseB: [FracBox, FracBox] };
}

/** Copied from assets/delivery/layout.json (the test checks they still match). */
export const HERO_LAYOUT: Record<HeroAspect, HeroLayout> = {
  '4x5': {
    aspect: 1350 / 1080,
    win: { x: 58 / 1080, y: 362 / 1350, w: 964 / 1080, h: 696 / 1350 },
    script: { x: 80 / 1080, y: 175 / 1350, w: 920 / 1080, h: 90 / 1350 },
    ticker: { x: 161 / 1080, y: 267 / 1350, w: 757 / 1080, h: 49 / 1350 },
    dealerRed: { x: 559 / 1080, y: 1066 / 1350, w: 521 / 1080, h: 136 / 1350 },
    phonePill: { x: 395 / 1080, y: 1228 / 1350, w: 289 / 1080, h: 40 / 1350 },
    navyBar: { x: 0, y: 1202 / 1350, w: 1, h: 148 / 1350 },
    endCardBox: { x: 508 / 1080, y: 352 / 1350, w: 524 / 1080, h: 716 / 1350 },
    openingBars: {
      phaseA: [{ x: 26 / 964, y: 24 / 696, w: 582 / 964, h: 64 / 696 }, { x: 26 / 964, y: 96 / 696, w: 582 / 964, h: 64 / 696 }],
      phaseB: [{ x: 26 / 964, y: 24 / 696, w: 477 / 964, h: 64 / 696 }, { x: 26 / 964, y: 96 / 696, w: 245 / 964, h: 64 / 696 }],
    },
  },
  '9x16': {
    aspect: 1920 / 1080,
    win: { x: 58 / 1080, y: 322 / 1920, w: 964 / 1080, h: 1310 / 1920 },
    script: { x: 80 / 1080, y: 145 / 1920, w: 920 / 1080, h: 90 / 1920 },
    ticker: { x: 161 / 1080, y: 250 / 1920, w: 757 / 1080, h: 45 / 1920 },
    dealerRed: { x: 559 / 1080, y: 1636 / 1920, w: 521 / 1080, h: 136 / 1920 },
    phonePill: { x: 395 / 1080, y: 1798 / 1920, w: 289 / 1080, h: 40 / 1920 },
    navyBar: { x: 0, y: 1772 / 1920, w: 1, h: 148 / 1920 },
    endCardBox: { x: 48 / 1080, y: 1340 / 1920, w: 984 / 1080, h: 296 / 1920 },
    openingBars: {
      phaseA: [{ x: 26 / 964, y: 24 / 1310, w: 672 / 964, h: 74 / 1310 }, { x: 26 / 964, y: 106 / 1310, w: 672 / 964, h: 74 / 1310 }],
      phaseB: [{ x: 26 / 964, y: 24 / 1310, w: 551 / 964, h: 74 / 1310 }, { x: 26 / 964, y: 106 / 1310, w: 282 / 964, h: 74 / 1310 }],
    },
  },
};

/* ---------------- Clock ---------------- */

export const HERO_RIDE_SEC = 11.6;
export const HERO_END_SEC = 2.9;
export const HERO_TOTAL_SEC = 14.5;
export const HERO_OPENING = { from: 0.45, swapAt: 2.3, hideAt: 4.2 } as const;

export type HeroPhase = { opening: 'A' | 'B' | null; ended: boolean };
/** Opening line A (0.45–2.3 s), B (2.3–4.2 s), none after; the ride ends at 11.6 s and the end card holds to 14.5 s. */
export function heroPhaseAt(t: number): HeroPhase {
  const opening = t >= HERO_OPENING.from && t < HERO_OPENING.hideAt ? (t < HERO_OPENING.swapAt ? 'A' : 'B') : null;
  return { opening, ended: t >= HERO_RIDE_SEC };
}
/** The ride clip's own time for a player clock (held on its last frame once the ride is over). */
export const heroRideTime = (t: number): number => Math.max(0, Math.min(HERO_RIDE_SEC, t));

/* ---------------- Copy ---------------- */

/** "Splendor+ XTEC 2.0" → "Splendor+" (the template's model name). */
export const heroModel = (v: Pick<DeliveryVehicle, 'model'>): string => v.model.replace(/\s*XTEC.*$/i, '').trim();

export interface HeroCopy {
  /** Header script line: "Congratulations on your new Splendor+!" */
  script: string;
  /** Black ticker: "Vikram R. · CONGRATULATIONS ON YOUR NEW HERO HF DELUXE" (no name: no name, no bullet). */
  ticker: string;
  /** Red block: dealer name (uppercase) and place / branch. */
  dealerName: string;
  dealerPlace: string;
  /** Gold pill: the dealer's first phone ('' = no pill text). */
  phone: string;
  openingA: [string, string];
  openingB: [string, string];
  /** End card: "Happy riding, Vikram R.!", the photo caption "Congratulations Vikram R." and the dealer place line. */
  happyRiding: string;
  congratulations: string;
  endPlace: string;
  homeLine: string;
}

/**
 * Every variable line of the template. `name` is the creative's name at its nameLevel (default first name + initial),
 * `first` the first name only (opening line); both null for a business applicant.
 */
export function heroCopy(a: { name: string | null; first: string | null; vehicle: Pick<DeliveryVehicle, 'model'>; dealer: Pick<DeliveryDealer, 'name' | 'place' | 'phones' | 'branches'> }): HeroCopy {
  const model = heroModel(a.vehicle);
  const tickerTail = `CONGRATULATIONS ON YOUR NEW HERO ${model.toUpperCase()}`;
  const place = a.dealer.place.trim() || a.dealer.branches[0] || '';
  return {
    script: `Congratulations on your new ${model}!`,
    ticker: a.name ? `${a.name} · ${tickerTail}` : tickerTail,
    dealerName: a.dealer.name.toUpperCase(),
    dealerPlace: place.toUpperCase(),
    phone: a.dealer.phones[0] ?? '',
    openingA: a.first ? [`${a.first}, excited for`, `your new ${model}?`] : ['Excited for', `your new ${model}?`],
    openingB: ["We're as excited", 'as you.'],
    happyRiding: a.name ? `Happy riding, ${a.name}!` : 'Happy riding!',
    congratulations: a.name ? `Congratulations ${a.name}${a.name.endsWith('.') ? '' : '.'}` : 'Congratulations!',
    endPlace: [a.dealer.name, place].filter(Boolean).join(' · '),
    homeLine: `Your Hero ${model} is home.`,
  };
}

/** End card: the framed live photo only with active consent and a live photo; otherwise the card alone (no empty frame). */
export const heroEndCardKind = (a: { consentActive: boolean; photoUri?: string | null }): 'photo' | 'card' =>
  a.consentActive && !!a.photoUri ? 'photo' : 'card';

/** Web streams the same-origin copy (public/delivery); native plays the bundled asset (heroRideAssets.native.ts). */
export const heroRideWebUri = (aspect: HeroAspect): string => `/delivery/hero-v5-ride-${aspect}.mp4`;

/* ---------------- Text fit (no measuring on RN web, so a conservative per-character em) ---------------- */

/**
 * Conservative average advance per character, in em. The script line is a system script italic (Snell Roundhand on
 * iOS, `cursive` on Android, Brush Script / Segoe Script on web) whose real width varies by device: 0.66 em is wider
 * than any of them, so the whole line always fits (the old 0.42 cut "HF Deluxe!" to "HF Del…"). Inter Bold measures
 * ≈0.52 em mixed case and ≈0.64 em in capitals (the ticker is all caps), hence 0.64.
 */
export const HERO_SCRIPT_EM = 0.66;
export const HERO_TICKER_EM = 0.64;
/** Line height of a two-line script, as a multiple of the font size. */
export const HERO_SCRIPT_LINE = 1.15;

/** Round down to 0.01 dp so size × em × length never creeps past the box through float error. */
const floor2 = (n: number) => Math.floor(n * 100) / 100;

export interface ScriptFit { size: number; lines: [string] | [string, string] }

/** The space-split of `text` into two lines whose longer line is shortest (ties: the longer first line). null = one word. */
export function heroSplitTwo(text: string): [string, string] | null {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return null;
  let best: [string, string] | null = null;
  let bestLen = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const len = Math.max(a.length, b.length);
    if (len <= bestLen) { best = [a, b]; bestLen = len; }
  }
  return best;
}

/**
 * Script line: the largest italic size that shows the WHOLE text in a box `boxW` wide (and `boxH` tall, if given), on
 * one line or split at a space onto two ("Congratulations on your new" / "HF Deluxe!"). Never ellipsizes: the lines
 * joined with a space are the text. size × em × longest line ≤ boxW, and lines × size × lineHeight ≤ boxH.
 */
export function heroFitScript(text: string, boxW: number, maxSize: number, opts: { boxH?: number; em?: number; lineHeight?: number; maxLines?: 1 | 2 } = {}): ScriptFit {
  const em = opts.em ?? HERO_SCRIPT_EM;
  const lh = opts.lineHeight ?? HERO_SCRIPT_LINE;
  const t = text.trim().replace(/\s+/g, ' ');
  const sizeFor = (longest: number, n: number) =>
    floor2(Math.max(0, Math.min(maxSize, boxW / Math.max(1, longest * em), opts.boxH ? opts.boxH / (n * lh) : Infinity)));
  const one = sizeFor(t.length, 1);
  const split = (opts.maxLines ?? 2) === 2 ? heroSplitTwo(t) : null;
  if (!split) return { size: one, lines: [t] };
  const two = sizeFor(Math.max(split[0].length, split[1].length), 2);
  return two > one ? { size: two, lines: split } : { size: one, lines: [t] };
}

export interface TickerFit { size: number; scroll: boolean }

/**
 * Ticker: one line shrunk to fit `boxW`, capped at `maxSize`. If that would go below `minSize` (unreadable), it stays at
 * `minSize` and scrolls (marquee) instead — never "HF DEL…".
 */
export function heroFitTicker(text: string, boxW: number, maxSize: number, minSize: number, em = HERO_TICKER_EM): TickerFit {
  const size = floor2(Math.min(maxSize, boxW / Math.max(1, text.length * em)));
  return size >= minSize ? { size, scroll: false } : { size: floor2(minSize), scroll: true };
}

/** Ride-window poster (assets/delivery/hero-v5-poster-*.jpg, the ride at 3.2 s): show it while the ride has no frame on screen: before its first frame, or opened and never started at t = 0. Never under the end card. */
export const heroShowPoster = (a: { t: number; frameReady: boolean; started: boolean }): boolean =>
  a.t < HERO_RIDE_SEC && (!a.frameReady || (!a.started && a.t <= 0));

/**
 * The header lines as HeroDeliveryFrame draws them in a frame `frameW` dp wide: the script in layout.script (4 px inset
 * per side, two lines allowed within its height), the ticker in layout.ticker less its 18 px padding per side, between
 * 26 px (max) and 18 px (min, then it scrolls). Layout px are of the 1080-wide master.
 */
export function heroHeaderFit(c: Pick<HeroCopy, 'script' | 'ticker'>, frameW: number, aspect: HeroAspect) {
  const L = HERO_LAYOUT[aspect];
  const k = frameW / 1080;
  const H = frameW * L.aspect;
  const scriptW = L.script.w * frameW - 8 * k;
  const tickerW = L.ticker.w * frameW - 36 * k;
  return {
    scriptW, tickerW,
    script: heroFitScript(c.script, scriptW, 64 * k, { boxH: L.script.h * H }),
    ticker: heroFitTicker(c.ticker, tickerW, 26 * k, 18 * k),
  };
}
