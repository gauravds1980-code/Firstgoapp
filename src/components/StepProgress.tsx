import React from 'react';
import { View } from 'react-native';
import { FINAL_STEP_NEXT, JOURNEY_STEPS, JourneyStep } from '../navigation/types';
import { useApp } from '../state/AppState';
import { colors, fontScaleCap, space } from '../theme/tokens';
import { waiverPlan } from '../utils/waivers';
import { GLASS_CONTROLS, Icon, Text } from './ui';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * Journey progress (5 steps). Both labels stay on ONE line ("Step 3/5 · Mandate" · "Next: e‑sign"), so the
 * header keeps the same height on every step. Steps already on file with the bank (KYC / AutoPay
 * mandate for ETB customers) are drawn as gold segments labelled "✓ On file" and never offered as "Next".
 *
 * `interstitial` (the "checking bank records" beat between steps) shows that title with no step number.
 * A step that is not on the tracker (e.g. 'disbursal', the automatic final screen, or 'offer') renders nothing.
 * The last step's "Next:" is FINAL_STEP_NEXT ("Auto-disbursal").
 */
export function StepProgress({ step, interstitial }: { step: JourneyStep; interstitial?: string }) {
  const { journey, product } = useApp();
  const plan = waiverPlan(journey, product);
  const skipped = (k: JourneyStep) => (k === 'kyc' && plan.kyc) || (k === 'mandate' && plan.mandate);
  const idx = JOURNEY_STEPS.findIndex((s) => s.key === step);
  if (idx < 0) return null;
  const last = idx === JOURNEY_STEPS.length - 1;
  const next = last ? FINAL_STEP_NEXT : JOURNEY_STEPS.slice(idx + 1).find((s) => !skipped(s.key));
  const anySkipped = JOURNEY_STEPS.some((s) => skipped(s.key));
  const skippedLabels = JOURNEY_STEPS.filter((s) => skipped(s.key)).map((s) => s.label);
  const a11y = interstitial
    ? `${interstitial}${skippedLabels.length ? `. ${skippedLabels.join(' and ')} on file` : ''}`
    : `Step ${idx + 1} of ${JOURNEY_STEPS.length}: ${JOURNEY_STEPS[idx].label}${next ? `. Next: ${next.label}` : ''}${skippedLabels.length ? `. ${skippedLabels.join(' and ')} on file, skipped` : ''}`;
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: space.sm, gap: space.xs }} accessible accessibilityLabel={a11y}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="label" color={colors.primary} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.control} style={{ flex: 1, minWidth: 0 }}>
          {interstitial ?? `Step ${idx + 1}/${JOURNEY_STEPS.length} · ${JOURNEY_STEPS[idx].short}`}
        </Text>
        {!interstitial && next && (
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.control} style={{ flexShrink: 1, maxWidth: '45%' }}>Next: {next.short}</Text>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: space.xxs }}>
        {JOURNEY_STEPS.map((s, i) => (
          <View key={s.key} style={{ flex: 1, minWidth: 0, gap: 2 }}>
            {GLASS_CONTROLS
              ? <GlassSegment state={skipped(s.key) ? 'skipped' : (interstitial ? i < idx : i <= idx) ? 'done' : 'todo'} />
              : <View style={{ height: 4, borderRadius: 2, backgroundColor: skipped(s.key) ? colors.accent : (interstitial ? i < idx : i <= idx) ? colors.primary : colors.border }} />}
            {anySkipped && (
              skipped(s.key) ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                  <Icon name="check" size={11} color={colors.ctaDark} />
                  <Text variant="caption" color={colors.ctaDark} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={fontScaleCap.control} style={{ fontSize: 10, lineHeight: 14, flexShrink: 1 }}>On file</Text>
                </View>
              ) : <View style={{ height: 14 }} />
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * v1.5.12-demo: a glass track segment (6dp): maroon glass when done / current, gold glass when on file, a frosted
 * groove when still to come. Each has a white top highlight. Static gradients only.
 */
const SEG: Record<'done' | 'skipped' | 'todo', readonly [string, string]> = {
  done: ['rgba(200,72,88,0.92)', 'rgba(110,10,15,0.96)'],
  skipped: ['rgba(255,208,118,0.95)', 'rgba(214,140,28,0.97)'],
  todo: ['rgba(233,226,222,0.95)', 'rgba(214,205,200,0.95)'],
};
function GlassSegment({ state }: { state: 'done' | 'skipped' | 'todo' }) {
  return (
    <LinearGradient colors={SEG[state] as unknown as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
      style={{ height: 6, borderRadius: 3, borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.85)', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0.5, left: 2, right: 2, height: 1.5, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.55)' }} />
    </LinearGradient>
  );
}
