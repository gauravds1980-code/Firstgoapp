import React from 'react';
import { View } from 'react-native';
import { Icon, Text } from '../ui';
import { initials } from '../../services/dealer';
import { creativeChrome } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

/**
 * Design library §7 `BrandLockup`, in-app `row` variant: monogram tile (or approved logo), dealer name and place, the
 * OEM mark chip and a lock. The name is mandatory and comes from the dealer profile; with no name the row says so and
 * the caller disables Make. Template variants (intro, lowerThird, footer, endCard) are drawn by the template preview.
 */
export function BrandLockup({ dealer, oems, missingText }: { dealer: { name: string; place?: string; localName?: string }; oems: { id: string; name: string }[]; missingText: string }) {
  const missing = !dealer.name;
  return (
    <View accessible accessibilityLabel={missing ? missingText : `Added automatically and locked: ${dealer.name}${dealer.place ? `, ${dealer.place}` : ''}, ${oems.map((o) => o.name).join(', ')}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min }}>
      <View style={{ width: 40, height: 40, borderRadius: radius.sm, backgroundColor: creativeChrome.monogramBg, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="label" color={creativeChrome.monogramFg}>{missing ? '?' : initials(dealer.name)}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {missing ? <Text variant="bodyStrong" color={colors.danger}>{missingText}</Text> : (
          <>
            <Text variant="bodyStrong">{dealer.name}</Text>
            <Text variant="caption" color={creativeChrome.caption}>{[dealer.place, dealer.localName].filter(Boolean).join(' · ')}</Text>
          </>
        )}
      </View>
      {oems.map((o) => (
        <View key={o.id} style={{ paddingHorizontal: space.xs, paddingVertical: 2, borderRadius: radius.sm, borderWidth: 1, borderColor: creativeChrome.oemBorder, backgroundColor: creativeChrome.oemPlate }}>
          <Text variant="label">{o.name.toUpperCase()}</Text>
        </View>
      ))}
      <Icon name="lock" size={18} color={creativeChrome.lock} accessibilityElementsHidden />
    </View>
  );
}
