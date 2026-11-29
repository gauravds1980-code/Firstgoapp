import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Field, Icon, Text } from '../ui';
import { creativeTone } from '../../theme/library';
import { colors, space } from '../../theme/tokens';
import { screenText, TEXT_MAX, type ScreenContext, type ScreenHit, type TextKind } from '../../services/creatives';

/** The text with the hits underlined in colors.danger (prompt and fields share it). */
export function UnderlinedText({ text, hits }: { text: string; hits: ScreenHit[] }) {
  const parts: React.ReactNode[] = []; let at = 0;
  hits.filter((h) => h.end > h.start && h.word).forEach((h, i) => {
    if (h.start > at) parts.push(text.slice(at, h.start));
    parts.push(<Text key={i} variant="body" color={creativeTone.fail} style={{ textDecorationLine: 'underline' }}>{text.slice(h.start, h.end)}</Text>);
    at = Math.max(at, h.end);
  });
  parts.push(text.slice(at));
  return <Text variant="body">{parts}</Text>;
}

/**
 * Design library §7 MarketingTextField: a Field preset for the dealer's own words (headline 90, offer line 60, sub-text
 * 90). Live counter, a success tick when it passes, the closed-list reason in danger when it fails. Screened on the phone
 * for instant feedback; the server screens again and decides. A failing field blocks Make.
 */
export function MarketingTextField({ label, kind, value, onChange, ctx, optional, onFocus }: {
  label: string; kind: Exclude<TextKind, 'prompt'>; value: string; onChange: (v: string) => void; ctx: ScreenContext; optional?: boolean; onFocus?: () => void;
}) {
  const max = TEXT_MAX[kind];
  const hits = useMemo(() => screenText(value, kind, ctx), [value, kind, ctx]);
  const pass = !!value.trim() && !hits.length;
  return (
    <View style={{ gap: space.xxs }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="overline" color={colors.textSecondary}>{label.toUpperCase()}{optional ? ' (OPTIONAL)' : ''}</Text>
        <Text variant="caption" color={creativeTone.counter} style={{ fontVariant: ['tabular-nums'] }}>{value.length}/{max}</Text>
      </View>
      <Field label={label} hideLabel value={value} onChangeText={(t) => onChange(t.replace(/[\r\n]+/g, ' ').slice(0, max))} maxLength={max} onFocus={onFocus}
        error={hits.length ? hits.map((h) => h.message).filter((m, i, a) => a.indexOf(m) === i).join(' · ') : undefined}
        hint={!value.trim() && !optional ? 'Write this line, or pick a ready-made one' : undefined}
        right={pass ? <Icon name="check" size={22} color={creativeTone.pass} accessibilityLabel="Passes the checks" /> : null} />
    </View>
  );
}
