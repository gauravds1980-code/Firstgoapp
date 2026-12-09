import React from 'react';
import { View } from 'react-native';
import { Icon, PressableScale, Text } from '../ui';
import { choiceTone } from '../../theme/library';
import { softKind } from '../../theme/glass';
import { colors, fontScaleCap, radius, space, touch } from '../../theme/tokens';
import type { NameLevel, NameOption } from '../../services/deliveryCreatives';

/**
 * Design library §7 `CustomerNameControl` (delivery only): three radio cards under "Name shown" — first name,
 * first name + surname initial (default), full name (locked "Customer did not allow" unless the consent says full).
 * The name text comes from the loan file and cannot be typed here. Business applicants: no name line (caller).
 */
export function CustomerNameControl({ options, value, onChange }: { options: NameOption[]; value: NameLevel; onChange: (l: NameLevel) => void }) {
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="overline" color={colors.textSecondary} accessibilityRole="header">NAME SHOWN</Text>
      <View style={{ flexDirection: 'row', gap: space.xs }} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = value === o.level && !o.locked;
          const t = o.locked ? choiceTone.locked : on ? choiceTone.on : choiceTone.off;
          return (
            <PressableScale glass={softKind(t.bg)} glassKeepBorder key={o.level} disabled={o.locked} dimDisabled={false} onPress={() => onChange(o.level)}
              accessibilityRole="radio" accessibilityState={{ checked: on, disabled: o.locked }} accessibilityLabel={`${o.title}. ${o.caption}`}
              style={{ flex: 1, minWidth: 0, minHeight: touch.min + space.lg, padding: space.sm, borderRadius: radius.md, borderWidth: 1.5, borderColor: t.border, backgroundColor: t.bg, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name={o.locked ? 'lock' : on ? 'radiobox-marked' : 'radiobox-blank'} size={18} color={o.locked ? choiceTone.locked.fg : colors.primary} />
                <Text variant="label" color={o.locked ? choiceTone.locked.fg : colors.text} numberOfLines={2} maxFontSizeMultiplier={fontScaleCap.compact} style={{ flexShrink: 1 }}>{o.title}</Text>
              </View>
              <Text variant="caption" color={o.locked ? choiceTone.locked.fg : colors.textSecondary} maxFontSizeMultiplier={fontScaleCap.compact}>{o.caption}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
