import React from 'react';
import { View } from 'react-native';
import { PressableScale, Text } from '../ui';
import { IconWell } from '../phosphor';
import { ZippyAvoid } from '../assistant/zippyAvoid';
import { ConsentPill } from './ConsentPill';
import { leadWell } from '../../theme/library';
import { colors, space } from '../../theme/tokens';
import type { LeadView } from '../../services/upgradeLeads';

/**
 * Design library (§9): one upgrade lead (list rows and the Home card preview). Target-product well (teal), identity
 * (full name only when consent is on file, else the generic label), locality · masked mobile, offer caption, amount
 * and ConsentPill under it. The caller passes a LeadView, which already hides a locked lead's name and mobile.
 */
export function LeadRow({ row, onPress, last, compact }: { row: LeadView; onPress?: () => void; last?: boolean; compact?: boolean }) {
  const a11y = [row.title, row.unlocked ? row.caption.replace(/•+/, 'mobile ending ') : row.caption, row.offer, row.amount, row.state === 'awaiting' ? 'awaiting consent' : row.state].join(', ');
  return (
    <PressableScale onPress={onPress} disabled={!onPress} dimDisabled={false} accessibilityRole="button" accessibilityLabel={`${a11y}. Open lead`}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingVertical: space.sm, paddingHorizontal: compact ? 0 : space.md, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <IconWell name={row.product} bg={leadWell} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {/* design-151: amount on the title line; the text column keeps the row's full width. */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
          <Text variant="bodyStrong" numberOfLines={2} style={{ flex: 1, minWidth: 0 }}>{row.title}</Text>
          <ZippyAvoid style={{ flexShrink: 0 }}><Text variant="bodyStrong" style={{ fontVariant: ['tabular-nums'] }}>{row.amount}</Text></ZippyAvoid>
        </View>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{row.caption}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{row.offer}</Text>
        {/* design-151: the pill sits under the text (a wide "Awaiting consent" pill on the right truncated the title). */}
        <View style={{ flexDirection: 'row', marginTop: 2 }}><ConsentPill state={row.state} /></View>
      </View>
    </PressableScale>
  );
}
