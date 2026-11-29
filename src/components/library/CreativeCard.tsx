import React from 'react';
import { View } from 'react-native';
import { Icon, IconName, Pill, PressableScale, Text } from '../ui';
import { CreativeFrame, type CreativeProps } from './VideoPlayer';
import { videoStatusTone } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';
import type { CreativeFormat, CreativeStatus } from '../../services/deliveryCreatives';

export interface CreativeCardModel {
  id: string;
  title: string;
  caption: string;
  format: CreativeFormat;
  status: CreativeStatus;
  statusLabel: string;
  /** Closed-list reason (videoBlockedReason), shown as caption text on Blocked rows. */
  blockedLabel?: string;
  /** One optional extra pill, e.g. "Consent on file" (neutral). */
  extraPill?: string;
  /** Thumbnail props; absent → plain placeholder (Blocked: no video was made, nothing to leak). */
  thumb?: CreativeProps;
}

const FORMAT_GLYPH: Record<CreativeFormat, IconName> = { video: 'play-circle', banner: 'image', print: 'printer' };

/**
 * Design library §7 `CreativeCard`, `row` variant: 54 × 96 thumbnail (first frame / banner / page, in its own ratio,
 * format glyph), title, caption, status pill + one optional pill, chevron. Blocked rows show the reason as caption text
 * and a plain placeholder thumbnail. Voice registers each row as a customer option (caller).
 */
export function CreativeCard({ m, onPress, last }: { m: CreativeCardModel; onPress: () => void; last?: boolean }) {
  const blocked = m.status === 'blocked';
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={[m.title, m.caption, m.statusLabel, m.blockedLabel, m.extraPill].filter(Boolean).join('. ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, minHeight: touch.min, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <View style={{ width: 54, height: 96, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {m.thumb && !blocked ? (
          <View style={{ transform: [{ scale: 1 }] }}>
            <CreativeFrame width={m.format === 'video' ? 54 : 54} aspect={m.format === 'video' ? '9:16' : m.format === 'banner' ? '4:5' : 'print'} c={m.thumb} />
          </View>
        ) : <Icon name="image-off-outline" size={22} color={colors.textMuted} />}
        <View style={{ position: 'absolute', bottom: 3, left: 3, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={FORMAT_GLYPH[m.format]} size={12} color={colors.text} />
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="bodyStrong">{m.title}</Text>
        <Text variant="caption" color={colors.textSecondary}>{m.caption}</Text>
        {blocked && m.blockedLabel ? <Text variant="caption" color={colors.warning}>{m.blockedLabel}</Text> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: 2 }}>
          <Pill label={m.statusLabel} tone={videoStatusTone[m.status]} />
          {m.extraPill ? <Pill label={m.extraPill} tone="neutral" /> : null}
        </View>
      </View>
      <Icon name="chevron-right" size={22} color={colors.textSecondary} />
    </PressableScale>
  );
}
