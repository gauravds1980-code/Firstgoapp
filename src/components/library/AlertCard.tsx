import React from 'react';
import { View } from 'react-native';
import { Icon, IconName, PressableScale, Text } from '../ui';
import { alertTone } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

const ICON: Record<keyof typeof alertTone, IconName> = { success: 'check-circle', info: 'information', warning: 'alert', danger: 'alert-circle' };

/**
 * Design library: compact tappable in-app update (icon, one-line title, optional caption, chevron). Tones reuse
 * Banner's washes. Feature 1: the latest credit / stuck line on the Home card; feature 2 will reuse it as the inbox row.
 * Not a push notification.
 */
export function AlertCard({ tone, title, caption, onPress, icon, unread }: { tone: keyof typeof alertTone; title: string; caption?: string; onPress?: () => void; icon?: IconName; unread?: boolean }) {
  const t = alertTone[tone];
  const body = (
    <>
      <View>
        <Icon name={icon ?? ICON[tone]} size={26} color={t.fg} />
        {unread ? <View style={{ position: 'absolute', top: -2, right: -2, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyStrong" color={t.fg} numberOfLines={1}>{title}</Text>
        {caption ? <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{caption}</Text> : null}
      </View>
      {onPress ? <Icon name="chevron-right" size={20} color={colors.textSecondary} /> : null}
    </>
  );
  const style = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: space.sm, padding: space.sm, borderRadius: radius.md, backgroundColor: t.bg, minHeight: touch.min };
  return onPress
    ? <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={[title, caption].filter(Boolean).join('. ')} style={style}>{body}</PressableScale>
    : <View accessible accessibilityLabel={[title, caption].filter(Boolean).join('. ')} style={style}>{body}</View>;
}
