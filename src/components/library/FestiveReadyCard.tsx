import React from 'react';
import { View } from 'react-native';
import { Button, Card, Pill, PressableScale, Text, type PillTone } from '../ui';
import { IconWell, type PhosphorName } from '../phosphor';
import { creativeChrome } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';

/**
 * Design library §7 `FestiveReadyCard`: the Ready for {festival} block (Festive calendar, Home, My creatives). Date and
 * "in N days", the suggestion status pill, the auto-prepared creatives as small tiles (tap = customise that one), the
 * "Pre-filled with your name, {brand} models and theme" line, then gold Review and finalise, secondary Snooze 3 days,
 * ghost Dismiss. Nothing is rendered or posted until the dealer finalises.
 */
export function FestiveReadyCard({ festival, glyph, caption, status, items, prefilled, onReview, onOpenItem, onSnooze, onDismiss, snoozedNote }: {
  festival: string; glyph: PhosphorName; caption: string; status: { label: string; tone: PillTone };
  items: readonly { id: string; label: string }[]; prefilled: string; onReview: () => void; onOpenItem: (id: string) => void;
  onSnooze: () => void; onDismiss: () => void; snoozedNote?: string;
}) {
  return (
    <Card style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconWell name={glyph} bg={creativeChrome.festWell} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" accessibilityRole="header">Ready for {festival}</Text>
          <Text variant="caption" color={colors.textSecondary}>{caption}</Text>
        </View>
        <Pill label={status.label} tone={status.tone} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {items.map((it) => (
          <PressableScale key={it.id} onPress={() => onOpenItem(it.id)} accessibilityRole="button" accessibilityLabel={`Customise ${it.label}`}
            style={{ minHeight: touch.min, paddingHorizontal: space.sm, justifyContent: 'center', borderRadius: radius.sm, borderWidth: 1, borderColor: creativeChrome.border, backgroundColor: creativeChrome.thumbBg }}>
            <Text variant="label">{it.label}</Text>
          </PressableScale>
        ))}
      </View>
      <Text variant="caption" color={colors.textSecondary}>{prefilled}</Text>
      {snoozedNote ? <Text variant="caption" color={colors.textSecondary}>{snoozedNote}</Text> : null}
      <Button label="Review and finalise" onPress={onReview} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button label="Snooze 3 days" variant="secondary" onPress={onSnooze} style={{ flex: 1 }} />
        <Button label="Dismiss" variant="ghost" onPress={onDismiss} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}
