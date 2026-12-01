/**
 * v1.4.6 in-app design library: semantic aliases ONLY. Every value points at an existing token in `tokens.ts`
 * (no new hex). Shared components in `src/components/library/` read these; feature screens never declare colours.
 * Spec: /workspace/dealer-research/designs/00-design-library.md.
 */
import { colors, creative } from './tokens';
import type { AgeingBand } from './libraryTones';

export * from './libraryTones';

/** Foreground for ageing text beside an AgeingPill ("6 days"): secondary ink, danger when overdue. */
export const ageingText: Record<AgeingBand, string> = {
  onTime: colors.textSecondary,
  ageing: colors.textSecondary,
  overdue: colors.danger,
};

/** Icon well colour for a product row (InFlightRow) and the Money in flight glyph. */
export const inFlightWell = colors.tileNavy;

/** Timeline dot / connector colours (same language as the Disbursal celebration timeline). */
export const timelineColors = {
  doneBg: colors.successSoft,
  doneFg: colors.success,
  currentBg: colors.primary,
  currentFg: colors.onPrimary,
  futureBg: colors.surfaceMuted,
  futureFg: colors.textMuted,
  connectorDone: colors.successBright,
  connector: colors.border,
  currentTime: colors.success,
} as const;

/** HomeSummaryCard sublines. */
export const summaryTone = {
  overdue: colors.danger,
  calm: colors.textSecondary,
  credited: colors.success,
  overline: colors.textSecondary,
  link: colors.primary,
} as const;

/** AlertCard tones reuse Banner's wash / ink pairs. */
export const alertTone = {
  info: { bg: colors.primaryTint, fg: colors.primary },
  success: { bg: colors.successSoft, fg: colors.success },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
} as const;

/** v1.4.7 PreferenceSwitch (feature 2): track on / off / locked, from existing tokens only. */
export const preferenceTone = {
  on: colors.successBright,
  off: colors.borderStrong,
  locked: colors.disabledBg,
  thumb: colors.surface,
  title: colors.text,
  titleLocked: colors.textSecondary,
  caption: colors.textSecondary,
} as const;

/** v1.4.7 inbox: unread dot on the leading well (spec: colors.primary), row divider, white row surface. */
export const inboxTone = {
  unreadDot: colors.primary,
  divider: colors.border,
  rowBg: colors.surface,
  overline: colors.textSecondary,
  link: colors.primary,
  checkboxOn: colors.primary,
  checkboxOff: colors.primary,
} as const;

/** v1.4.8 payout statement (StatementSummaryCard / PayoutLineRow): hero + figure tones, from existing tokens only. */
export const statementTone = {
  warning: colors.warning,
  danger: colors.danger,
  success: colors.success,
  info: colors.info,
  neutral: colors.text,
  caption: colors.textSecondary,
  label: colors.textSecondary,
  divider: colors.border,
  rowWell: colors.tileNavy,
} as const;
export type StatementToneName = keyof typeof statementTone;

/** v1.4.9 VoiceAnswerCard (feature 5): Banner-tone washes for a spoken status answer, from existing tokens only. */
export const answerTone = {
  info: { bg: colors.infoSoft, fg: colors.info },
  warning: { bg: colors.warningSoft, fg: colors.warning },
  success: { bg: colors.successSoft, fg: colors.success },
  question: colors.textSecondary,
  answer: colors.text,
  well: colors.surface,
} as const;
export type AnswerToneName = 'info' | 'warning' | 'success';

/**
 * v1.5.0 video suite (feature 4): in-app tones for the creative components, from existing tokens only. The template
 * drawing itself (CreativeFrame) reads `creative` from tokens.ts (the library's creative palette, templates only).
 */
export const creativeTone = {
  lock: colors.textSecondary,
  disclosureBorder: colors.borderStrong,
  disclosureText: colors.textStrong,
  pass: colors.successBright,
  fail: colors.danger,
  counter: colors.textSecondary,
  monogramBg: colors.primarySoft,
  monogramFg: colors.primary,
  plate: colors.primaryTint,
  selectedBorder: colors.primary,
  selectedFill: colors.primaryTint,
  tileBorder: colors.border,
  link: colors.primary,
  igWell: colors.tileNavy,
  // VideoPlayer: dark full-screen surface (ink) with inverse labels; seek fill gold, track secondary.
  playerBg: colors.text,
  playerFg: colors.textInverse,
  seekFill: colors.cta,
  seekTrack: colors.textSecondary,
  micDisc: colors.primary,
  micGlyph: colors.onPrimary,
} as const;

/**
 * v1.5.0 CreativeFrame (the template drawing, ST-RAW / LZ-DEALER-POST): ground + ink per background, the mood accent
 * (Brand red = scarlet, Warm gold = gold, Fresh green = tileTeal), the footer and the black T&C strip. Template-only:
 * never used for app chrome.
 */
export const creativeFrameTone = {
  ground: { 'BG-CREAM': creative.cream, 'BG-YELLOW': creative.yellow },
  ink: creative.ink,
  inkOnAccent: creative.white,
  accent: { brandRed: creative.scarlet, warmGold: creative.gold, freshGreen: colors.tileTeal },
  inkOnMood: { brandRed: creative.white, warmGold: creative.ink, freshGreen: creative.white },
  footer: creative.scarlet,
  footerDeep: creative.scarletDeep,
  footerInk: creative.white,
  tcBar: creative.ink,
  tcInk: creative.white,
  plate: creative.white,
  plateInk: creative.ink,
  badgeBg: creative.white,
  badgeInk: creative.ink,
  badgeLabel: creative.navy,
  burst: creative.yellow,
  coin: creative.gold,
  safeZone: colors.info,
  monogramBg: colors.primarySoft,
  monogramFg: colors.primary,
} as const;
/** v1.5.0 Feature 8: icon well for a LeadRow and the `leads` glyph (teal, distinct from Money-in-flight navy). */
export const leadWell = colors.tileTeal;
/* ---------------- v1.5.0 Feature 12: delivery creatives (00-design-library.md §7). Existing tokens only. ---------------- */

/* CreativeCard / player status pill tones: videoStatusTone (libraryTones.ts, feature 4), re-exported above. */

/** Dark full-screen surfaces (LivePhotoCapture, VideoPlayer): ink ground, inverse labels, scrim panels. */
export const darkSurface = {
  bg: colors.text,
  fg: colors.textInverse,
  fgMuted: colors.border,
  panel: colors.scrim,
  guide: colors.textInverse,
  guideInner: colors.cta,
  shutter: colors.cta,
  shutterRing: colors.textInverse,
  seekFill: colors.cta,
  seekTrack: colors.textSecondary,
  /** hero-template-153 player layout B: the bottom action bar, its round icon wells, the consent chip. */
  bar: '#1E1E1E',
  well: '#333333',
  okFg: '#5EE0A8',
  okBorder: '#1F7A55',
  okBg: 'rgba(0,160,122,0.18)',
  warnFg: colors.cta,
  warnBorder: '#8A6A1F',
  warnBg: 'rgba(246,200,90,0.14)',
} as const;

/** Delivery template slots (BG-*, footer, T&C bar). Each background ships its own ink (contrast rule C4). */
export const creativeBackground = {
  'BG-CREAM': { bg: colors.bg, ink: colors.text, accent: colors.primary },
  'BG-YELLOW': { bg: colors.accent, ink: colors.text, accent: colors.primaryDark },
  'BG-MAROON': { bg: colors.primary, ink: colors.onPrimary, accent: colors.accent },
} as const;
export const creativeChrome = {
  footer: colors.tileNavy,
  onFooter: colors.textInverse,
  tcBar: colors.text,
  onTcBar: colors.textInverse,
  plate: colors.surface,
  onPlate: colors.text,
  monogramBg: colors.primarySoft,
  monogramFg: colors.primary,
  frame: colors.surface,
  frameGold: colors.cta,
  kicker: colors.ctaDark,
  sparkle: colors.accent,
  photoBg: colors.surfaceMuted,
  photoGlyph: colors.borderStrong,
  photoTag: colors.scrim,
} as const;

/** DisclosureStrip: locked bank text block. */
export const disclosureTone = { bg: colors.surface, border: colors.borderStrong, text: colors.textStrong, lock: colors.textSecondary } as const;

/** CustomerNameControl / slot option cards: selected = maroon border on maroon wash; locked = disabled grey. */
export const choiceTone = {
  on: { border: colors.primary, bg: colors.primaryTint },
  off: { border: colors.border, bg: colors.surface },
  locked: { border: colors.disabledBorder, bg: colors.disabledBg, fg: colors.onDisabled },
} as const;

/* ---------------- v1.5.0 Feature 7 festive videos (library §7). Status tones and blocked reasons: libraryTones.ts. ---------------- */

/** In-app chrome of the festive screens (calendar wells, CreativePreview, FestiveReadyCard, player). Existing tokens. */
export const festiveChrome = {
  vehiclePlate: colors.primaryTint,
  monogramBg: colors.primarySoft,
  monogramFg: colors.primaryDark,
  oemPlate: colors.surface,
  oemBorder: colors.border,
  disclosureBg: colors.surface,
  disclosureBorder: colors.borderStrong,
  disclosureText: colors.textStrong,
  lock: colors.textSecondary,
  caption: colors.textSecondary,
  selectedBorder: colors.primary,
  selectedBg: colors.primaryTint,
  border: colors.border,
  thumbBg: colors.surfaceMuted,
  tick: colors.successBright,
  reject: colors.danger,
  link: colors.primary,
  festWell: colors.primary,
  playerBg: colors.text,
  playerFg: colors.textInverse,
} as const;
