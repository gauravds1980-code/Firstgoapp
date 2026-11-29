/**
 * v1.4.6 design library — semantic tone NAMES only (no colours, no React Native), so pure logic and node tests can
 * use the same thresholds as the components. `src/theme/library.ts` maps these names onto `tokens.ts` colours.
 * Spec: /workspace/dealer-research/designs/00-design-library.md §3.
 */

/** Money-in-flight stages, in order. A file is in exactly one stage at a time. */
export type MifStage = 'sanctioned' | 'docsPending' | 'disbursalInitiated' | 'credited';
export const MIF_STAGES: readonly MifStage[] = ['sanctioned', 'docsPending', 'disbursalInitiated', 'credited'];
export const STAGE_LABEL: Record<MifStage, string> = {
  sanctioned: 'Sanctioned', docsPending: 'Docs pending', disbursalInitiated: 'Disbursal initiated', credited: 'Credited',
};

/** StageChip tone (a `Pill` tone). */
export const stageTone = {
  sanctioned: 'info',
  docsPending: 'warning',
  disbursalInitiated: 'cta',
  credited: 'success',
} as const satisfies Record<MifStage, string>;

/** Ageing = calendar days in the current uncredited stage. Approved 28 Nov 2026: same rule for every product. */
export type AgeingBand = 'onTime' | 'ageing' | 'overdue';
export const ageingDays = { onTimeMax: 1, ageingMax: 3 } as const; // 4+ is overdue
export const ageingTone = { onTime: 'success', ageing: 'warning', overdue: 'danger' } as const satisfies Record<AgeingBand, string>;
export const AGEING_LABEL: Record<AgeingBand, string> = { onTime: 'On time', ageing: 'Ageing', overdue: 'Overdue' };

/** 0–1 day On time, 2–3 days Ageing, 4+ days Overdue. */
export function ageingBand(days: number): AgeingBand {
  if (days <= ageingDays.onTimeMax) return 'onTime';
  if (days <= ageingDays.ageingMax) return 'ageing';
  return 'overdue';
}

/** Who can clear a blocker. The case sheet offers a CTA only when it is the dealer's (or a customer reminder helps). */
export type BlockerOwner = 'dealer' | 'customer' | 'bank';

/** Banner tone for the case sheet's stage banner, from ageing (credited → success). */
export const ageingBannerTone = { onTime: 'info', ageing: 'warning', overdue: 'danger' } as const satisfies Record<AgeingBand, string>;

/* ---------------- v1.5.0 video suite (design library §7): creative status + blocked reasons ---------------- */
export type VideoStatus = 'rendering' | 'ready' | 'posted' | 'blocked' | 'failed';
/** CreativeCard / VideoPlayer status pill (a `Pill` tone). Blocked is never danger: it is not the dealer's fault. */
export const videoStatusTone = {
  rendering: 'neutral',
  ready: 'success',
  posted: 'info',
  blocked: 'warning',
  failed: 'danger',
} as const satisfies Record<VideoStatus, string>;
export const VIDEO_STATUS_LABEL: Record<VideoStatus, string> = {
  rendering: 'Making video', ready: 'Ready', posted: 'Posted', blocked: 'Blocked', failed: 'Could not make video',
};
/** Closed list of Blocked reasons (shown as words, never a free-text note). */
export const videoBlockedReason = {
  NO_CONSENT: 'No customer consent',
  CONSENT_WITHDRAWN: 'Customer withdrew consent',
  OFFER_ENDED: 'Offer ended',
  TEMPLATE_WITHDRAWN: 'Template withdrawn',
  ASSET_WITHDRAWN: 'Brand asset withdrawn',
  BRAND_NOT_AUTHORISED: 'Brand no longer authorised',
  // v1.5.0 Feature 12 (delivery creatives): used-vehicle brand outside stock, dealer name missing from the profile.
  BRAND_NOT_IN_STOCK: 'Brand not in your stock',
  DEALER_NAME_MISSING: 'Dealer name missing',
} as const;
export type VideoBlockedReason = keyof typeof videoBlockedReason;
/** v1.5.0 Feature 8 ConsentPill tone (a `Pill` tone) per lead consent state (00-design-library.md §9). */
export const consentTone = {
  ready: 'success',
  awaiting: 'warning',
  contacted: 'info',
  converted: 'brand',
  expired: 'neutral',
  blocked: 'danger',
} as const satisfies Record<'ready' | 'awaiting' | 'contacted' | 'converted' | 'expired' | 'blocked', string>;
