import React from 'react';
import { View } from 'react-native';
import { Button, Card, Icon, Pill, PressableScale, Text } from '../ui';
import { choiceTone, inboxTone, preferenceTone } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

/** Library checkbox (same glyphs as ConsentCheckbox). Touch only: there is no voice path to set it. */
function Box({ checked, disabled, onPress, label, children }: { checked: boolean; disabled?: boolean; onPress: () => void; label: string; children: React.ReactNode }) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityRole="checkbox" accessibilityState={{ checked, disabled: !!disabled }} accessibilityLabel={label}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, minHeight: touch.min, paddingVertical: space.xs, flex: 1 }}>
      <Icon name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'} size={26} color={disabled ? choiceTone.locked.fg : checked ? inboxTone.checkboxOn : inboxTone.checkboxOff} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>{children}</View>
    </PressableScale>
  );
}

/**
 * Design library §7 `ConsentAtOtp`: an optional consent block above Verify OTP on the customer OTP screen. Versioned
 * text, a `Pill` with the version, "I agree" (unticked by default), "Listen" (local Piper, Hinglish) and an optional
 * second box (`extra`, e.g. FULL_NAME) that is disabled until the main box is ticked. When `required` is false it never
 * gates Verify OTP. The ticks are touch only; the caller records the choice when the OTP verifies.
 */
export function ConsentAtOtp({ textVersion, title, text, checked, onChange, extra, extraChecked, onExtraChange, onListen, listening }: {
  consentId: string; textVersion: string; title: string; text: string; required: false; checked: boolean; onChange: (v: boolean) => void;
  extra?: { id: string; label: string; caption: string }; extraChecked?: boolean; onExtraChange?: (v: boolean) => void;
  onListen?: () => void; listening?: boolean;
}) {
  return (
    <Card style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="camera" size={20} color={colors.primary} />
        </View>
        <Text variant="bodyStrong" style={{ flex: 1 }}>{title} <Text variant="body" color={colors.textSecondary}>(optional)</Text></Text>
        <Pill label={`Version ${textVersion}`} tone="neutral" />
      </View>
      <Text variant="body">{text}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Box checked={checked} onPress={() => { onChange(!checked); if (checked) onExtraChange?.(false); }} label="I agree">
          <Text variant="bodyStrong" color={preferenceTone.title}>I agree</Text>
        </Box>
        {onListen ? <Button label={listening ? 'Playing' : 'Listen'} icon="volume-high" variant="secondary" onPress={onListen} style={{ minHeight: touch.min, paddingHorizontal: space.md }} /> : null}
      </View>
      {extra ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.xs }}>
          <Box checked={!!extraChecked && checked} disabled={!checked} onPress={() => onExtraChange?.(!extraChecked)} label={`${extra.label}, optional. ${extra.caption}${checked ? '' : ' Tick I agree first.'}`}>
            <Text variant="bodyStrong" color={checked ? preferenceTone.title : preferenceTone.titleLocked}>{extra.label} <Text variant="body" color={colors.textSecondary}>(optional)</Text></Text>
            <Text variant="caption" color={preferenceTone.caption}>{extra.caption}</Text>
          </Box>
        </View>
      ) : null}
    </Card>
  );
}
