import React from 'react';
import { View } from 'react-native';
import { Chip } from '../business';
import { Field, Icon, Text } from '../ui';
import { creativeTone } from '../../theme/library';
import { colors, space } from '../../theme/tokens';
import { addDays, BADGE_DATE_CAP, fmtDay, GIFT_LIST, type Badge } from '../../services/creatives';

/**
 * Design library §7 OfferBadgeField: a structured rupee badge — a label from the closed list and a value (INR amount,
 * a gift from the closed list, or a date). Scheme badges (EMI from, Tenure, Rate) are read-only from the live scheme.
 * The asterisk is added by the template, never typed.
 */
export function OfferBadgeField({ badge, onChange, issue, today }: { badge: Badge; onChange: (b: Badge) => void; issue: string | null; today: string }) {
  if (badge.kind === 'scheme') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 40 }} accessibilityLabel={`${badge.label} ${badge.value}, from the live scheme, locked`}>
        <Icon name="lock" size={16} color={creativeTone.lock} />
        <Text variant="body" style={{ flex: 1 }}>{badge.label}</Text>
        <Text variant="bodyStrong">{badge.value}</Text>
      </View>
    );
  }
  if (badge.kind === 'inr') {
    return <Field label={`${badge.label} (₹)`} prefix="₹" keyboardType="number-pad" value={badge.value} maxLength={7} onChangeText={(t) => onChange({ ...badge, value: t.replace(/\D/g, '') })} error={issue ?? undefined} />;
  }
  if (badge.kind === 'gift') {
    return (
      <View style={{ gap: space.xs }}>
        <Text variant="label">{badge.label}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {GIFT_LIST.map((g) => <Chip key={g} label={g} compact on={badge.value === g} onPress={() => onChange({ ...badge, value: g })} />)}
        </View>
        {issue ? <Text variant="caption" color={colors.danger}>{issue}</Text> : null}
      </View>
    );
  }
  const cap = BADGE_DATE_CAP[badge.label] ?? 30;
  const opts = [7, 14, 30, 45, 60].filter((d) => d <= cap);
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="label">{badge.label}: {badge.value ? fmtDay(badge.value) : 'pick a date'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {opts.map((d) => { const v = addDays(today, d); return <Chip key={d} label={`In ${d} days`} compact on={badge.value === v} onPress={() => onChange({ ...badge, value: v })} />; })}
      </View>
      {issue ? <Text variant="caption" color={colors.danger}>{issue}</Text> : null}
    </View>
  );
}
