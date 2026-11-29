import React from 'react';
import { View } from 'react-native';
import { Icon, Pill, PressableScale, Text, type IconName, type PillTone } from '../ui';
import { creativeChrome } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

const FORMAT_ICON: Record<'video' | 'banner' | 'print', IconName> = { video: 'play-circle-outline', banner: 'image-outline', print: 'printer-outline' };
const RATIO: Record<'video' | 'banner' | 'print', number> = { video: 9 / 16, banner: 4 / 5, print: 1 / Math.SQRT2 };

/**
 * Design library §7 `CreativeCard`, `row` variant: a 54 × 96 thumbnail box holding the creative's own ratio with a
 * format glyph, title, one caption line, up to two pills (status from videoStatusTone + one optional), chevron.
 * Blocked rows show the closed-list reason as a caption. A tappable row, not a feed.
 */
export function CreativeCard({ title, caption, format, status, extra, blockedReason, onPress, last }: {
  title: string; caption: string; format: 'video' | 'banner' | 'print'; status: { label: string; tone: PillTone };
  extra?: { label: string; tone: PillTone }; blockedReason?: string; onPress: () => void; last?: boolean;
}) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={[title, caption, status.label, extra?.label, blockedReason].filter(Boolean).join('. ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, minHeight: touch.min, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border }}>
      <View style={{ width: 54, height: 96, borderRadius: radius.sm, backgroundColor: creativeChrome.thumbBg, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 50, aspectRatio: RATIO[format], maxHeight: 92, borderRadius: 4, backgroundColor: creativeChrome.vehiclePlate, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={FORMAT_ICON[format]} size={20} color={creativeChrome.link} />
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: space.xxs }}>
        <Text variant="bodyStrong" numberOfLines={2}>{title}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{caption}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xxs }}>
          <Pill label={status.label} tone={status.tone} />
          {extra ? <Pill label={extra.label} tone={extra.tone} /> : null}
        </View>
        {blockedReason ? <Text variant="caption" color={colors.textSecondary}>{blockedReason}</Text> : null}
      </View>
      <Icon name="chevron-right" size={20} color={colors.textSecondary} />
    </PressableScale>
  );
}
