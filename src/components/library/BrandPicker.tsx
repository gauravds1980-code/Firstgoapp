import React from 'react';
import { View } from 'react-native';
import { Chip } from '../business';
import { Card, Icon, Text } from '../ui';
import { creativeTone } from '../../theme/library';
import { colors, radius, space } from '../../theme/tokens';
import type { OemId } from '../../services/creatives';

/**
 * Design library §7 BrandPicker: only the dealer's authorised brands (from the server with the profile). One brand → a
 * read-only locked row, no chips. Two or more → Chips, one always chosen; a brand with no approved image is disabled
 * with its reason. The component never builds the list itself.
 */
export function BrandPicker({ brands, value, onChange }: { brands: { oemId: OemId; name: string; ready: boolean; reason?: string }[]; value: OemId | null; onChange: (b: OemId) => void }) {
  if (brands.length === 1) {
    const b = brands[0]!;
    return (
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ borderWidth: 1, borderColor: creativeTone.tileBorder, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 2 }}>
          <Text variant="label" style={{ letterSpacing: 1 }}>{b.name.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong">{b.name}</Text>
          <Text variant="caption" color={colors.textSecondary}>{b.ready ? 'Your authorised brand. No other brand is offered.' : `${b.reason}. No creative can be made yet.`}</Text>
        </View>
        <Icon name="lock" size={18} color={creativeTone.lock} />
      </Card>
    );
  }
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {brands.map((b) => <Chip key={b.oemId} label={b.name} on={b.oemId === value} onPress={() => b.ready && onChange(b.oemId)} />)}
      </View>
      {brands.filter((b) => !b.ready).map((b) => <Text key={b.oemId} variant="caption" color={colors.textSecondary}>{b.name}: {b.reason}</Text>)}
    </View>
  );
}
