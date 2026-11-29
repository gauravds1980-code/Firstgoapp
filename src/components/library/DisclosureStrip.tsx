import React from 'react';
import { View } from 'react-native';
import { Icon, Text } from '../ui';
import { disclosureTone } from '../../theme/library';
import { radius, space } from '../../theme/tokens';
import { GENERAL_LINE } from '../../services/deliveryCreatives';

/**
 * Design library §7: the locked, read-only bank text. `general` = DISC-G-1 (delivery and greetings): no rate, EMI or
 * fee figure. The text comes from the template, never from the dealer, and cannot be edited, hidden or shortened.
 * (`rate` belongs to offer videos, feature 4.)
 */
export function DisclosureStrip({ kind = 'general', text, compact }: { kind?: 'general'; text?: string; compact?: boolean }) {
  const body = text ?? (kind === 'general' ? GENERAL_LINE : GENERAL_LINE);
  return (
    <View accessible accessibilityLabel={`Locked bank text. ${body}`}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xs, backgroundColor: disclosureTone.bg, borderWidth: 1.5, borderColor: disclosureTone.border, borderRadius: radius.sm, padding: compact ? space.xs : space.sm }}>
      <Icon name="lock" size={14} color={disclosureTone.lock} style={{ marginTop: 1 }} />
      <Text variant="caption" color={disclosureTone.text} style={{ flex: 1 }}>{body}</Text>
    </View>
  );
}
