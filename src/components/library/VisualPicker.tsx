import React from 'react';
import { View } from 'react-native';
import { Icon, PressableScale, Text, type IconName } from '../ui';
import { creativeTone } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';
import { VISUALS, type VisualId } from '../../services/creatives';

/** Glyph for each approved visual (the library's vector art stands in as an icon in the demo). No logo, rate or text. */
export const VISUAL_ICON: Record<VisualId, IconName> = {
  'VIS-NONE': 'cancel', 'VIS-HELMET-01': 'racing-helmet', 'VIS-PETROL-01': 'gas-station', 'VIS-GIFT-01': 'gift',
  'VIS-COIN-01': 'hand-coin', 'VIS-SHIELD-01': 'shield-check', 'VIS-KEYS-01': 'key-variant',
};

/**
 * Design library §7 VisualPicker: a row of tiles (touch.min) for the approved visuals only. Selected tile: primary
 * border on primaryTint. No upload, no generated imagery.
 */
export function VisualPicker({ value, onChange }: { value: VisualId; onChange: (v: VisualId) => void }) {
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }} accessibilityRole="radiogroup">
        {VISUALS.map((v) => {
          const on = v.id === value;
          return (
            <PressableScale key={v.id} onPress={() => onChange(v.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={v.label}
              style={{ width: touch.min + 4, height: touch.min + 4, borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? creativeTone.selectedBorder : creativeTone.tileBorder, backgroundColor: on ? creativeTone.selectedFill : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={VISUAL_ICON[v.id]} size={24} color={on ? colors.primary : colors.textSecondary} />
            </PressableScale>
          );
        })}
      </View>
      <Text variant="caption" color={colors.textSecondary}>{VISUALS.find((v) => v.id === value)?.label ?? ''} · approved visuals only. No uploads.</Text>
    </View>
  );
}
