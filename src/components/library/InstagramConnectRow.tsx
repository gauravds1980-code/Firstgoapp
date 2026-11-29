import React from 'react';
import { Alert, View } from 'react-native';
import { IconWell } from '../phosphor';
import { Pill, PressableScale, Text } from '../ui';
import { ZippyAvoid } from '../assistant/zippyAvoid';
import { creativeTone } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';
import type { IgState } from '../../services/creatives';

/**
 * Design library §7 InstagramConnectRow: IconWell, label, @handle, status Pill (Connected success / Needs reconnect
 * warning / Not connected neutral) and a trailing Connect / Reconnect / Disconnect. Disconnect stops posting, so it
 * asks Confirm. Demo: connect is simulated (production opens Meta's login in the system browser; token stays server-side).
 */
export function InstagramConnectRow({ state, handle, onChange }: { state: IgState; handle?: string; onChange: (s: IgState) => void }) {
  const action = state === 'connected' ? 'Disconnect' : state === 'reconnect' ? 'Reconnect' : 'Connect';
  const press = () => {
    if (state !== 'connected') { onChange('connected'); return; }
    Alert.alert('Disconnect Instagram?', 'FIRSTgo will stop posting to this account. Posts already made stay on Instagram.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Disconnect', style: 'destructive', onPress: () => onChange('none') },
    ]);
  };
  return (
    <View style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border }}>
      <IconWell name="instagram" bg={creativeTone.igWell} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="bodyStrong">Instagram</Text>
        {handle && state !== 'none' ? <Text variant="caption" color={colors.textSecondary}>@{handle}</Text> : null}
        <View style={{ flexDirection: 'row' }}><Pill label={state === 'connected' ? 'Connected' : state === 'reconnect' ? 'Needs reconnect' : 'Not connected'} tone={state === 'connected' ? 'success' : state === 'reconnect' ? 'warning' : 'neutral'} /></View>
      </View>
      <ZippyAvoid>
        <PressableScale onPress={press} accessibilityRole="button" accessibilityLabel={`${action} Instagram`} style={{ minHeight: touch.min, paddingHorizontal: space.sm, justifyContent: 'center' }}>
          <Text variant="bodyStrong" color={state === 'connected' ? colors.textSecondary : colors.primary}>{action}</Text>
        </PressableScale>
      </ZippyAvoid>
    </View>
  );
}
