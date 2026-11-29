import React from 'react';
import { View } from 'react-native';
import { Icon, Text } from '../ui';
import { creativeTone } from '../../theme/library';
import { colors, radius, space } from '../../theme/tokens';

/**
 * Design library §7 DisclosureStrip: the locked, read-only bank text (per-model rate and fee, or the general line
 * DISC-G-1) and, when there is an offer line, the dealer-offer line. Text always comes from the template / scheme feed,
 * never from the dealer. Cannot be edited, hidden or shortened.
 */
export function DisclosureStrip({ text, dealerOffer, title = 'Bank text (locked)' }: { text: string; dealerOffer?: string; title?: string }) {
  return (
    <View accessibilityLabel={`${title}. ${dealerOffer ? dealerOffer + ' ' : ''}${text}`}
      style={{ borderWidth: 1.5, borderColor: creativeTone.disclosureBorder, borderRadius: radius.sm, padding: space.sm, gap: space.xxs, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
        <Icon name="lock" size={14} color={creativeTone.lock} />
        <Text variant="label" color={creativeTone.lock}>{title}</Text>
      </View>
      {dealerOffer ? <Text variant="label" color={creativeTone.disclosureText}>{dealerOffer}</Text> : null}
      <Text variant="caption" color={creativeTone.disclosureText}>{text}</Text>
    </View>
  );
}
