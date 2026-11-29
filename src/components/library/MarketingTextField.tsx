import React from 'react';
import { View } from 'react-native';
import { Field, Icon, Text } from '../ui';
import { creativeChrome } from '../../theme/library';
import { space } from '../../theme/tokens';

/**
 * Design library §7 `MarketingTextField`: the dealer's own screened text. Live counter, a success tick when the text
 * passes, the closed-list reason in danger when it does not. Plain text, one line. `screen` is the phone-side check
 * (the server repeats it and decides).
 */
export function MarketingTextField({ label, value, onChange, maxLength, screen, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; maxLength: number; screen: (v: string) => { ok: true } | { ok: false; reason: string }; placeholder?: string;
}) {
  const r = screen(value);
  const count = [...value].length;
  return (
    <Field label={label} value={value} onChangeText={(t) => onChange(t.replace(/[\r\n]+/g, ' '))} maxLength={maxLength} placeholder={placeholder}
      autoCorrect={false} returnKeyType="done" blurOnSubmit error={r.ok ? undefined : r.reason}
      right={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, paddingLeft: space.xs }}>
          <Text variant="caption" color={creativeChrome.caption} accessibilityLabel={`${count} of ${maxLength} characters`}>{count}/{maxLength}</Text>
          {r.ok && count > 0 ? <Icon name="check-circle" size={18} color={creativeChrome.tick} accessibilityLabel="Passes screening" /> : null}
        </View>
      } />
  );
}
