import React from 'react';
import { View } from 'react-native';
import { Icon, Text } from '../ui';
import { creativeChrome } from '../../theme/library';
import { radius, space } from '../../theme/tokens';

/**
 * Design library §7: the locked, read-only bank text on every creative. `general` = the approved general line
 * (DISC-G-1, greetings and delivery); `rate` = the per-model rate and fee text (offers, festive with an offer), with
 * the fixed "Dealer offer. T&C apply." line. The text always comes from the template (services), never the dealer.
 */
export function DisclosureStrip({ kind, text, templateId, dealerOffer }: { kind: 'rate' | 'general'; text: string; templateId?: string; dealerOffer?: string }) {
  return (
    <View accessible accessibilityLabel={`Locked bank text. ${dealerOffer ? `${dealerOffer} ` : ''}${text}`}
      style={{ flexDirection: 'row', gap: space.xs, padding: space.sm, borderRadius: radius.sm, borderWidth: 1.5, borderColor: creativeChrome.disclosureBorder, backgroundColor: creativeChrome.disclosureBg }}>
      <Icon name="lock" size={16} color={creativeChrome.lock} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        {dealerOffer ? <Text variant="caption" color={creativeChrome.disclosureText} style={{ fontWeight: '600' }}>{dealerOffer}</Text> : null}
        <Text variant="caption" color={creativeChrome.disclosureText}>{text}</Text>
        <Text variant="caption" color={creativeChrome.caption}>{kind === 'rate' ? 'Rate and fee text' : 'General bank line'}{templateId ? ` · ${templateId}` : ''} · locked</Text>
      </View>
    </View>
  );
}
