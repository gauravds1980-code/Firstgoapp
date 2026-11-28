/**
 * v1.4.6 in-app design library: semantic aliases ONLY. Every value points at an existing token in `tokens.ts`
 * (no new hex). Shared components in `src/components/library/` read these; feature screens never declare colours.
 * Spec: /workspace/dealer-research/designs/00-design-library.md.
 */
import { colors } from './tokens';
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
