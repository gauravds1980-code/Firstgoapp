import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Chip } from '../business';
import { Banner, Card, Field, Icon, PressableScale, Segmented, Skeleton, Text } from '../ui';
import { UnderlinedText } from './MarketingTextField';
import { creativeTone } from '../../theme/library';
import { colors, space, touch } from '../../theme/tokens';
import {
  hitCategories, PROMPT_EXAMPLES, READY_MADE_LINES, screenText, TEXT_MAX, type Mood, type MoodEnergy, type MoodMusic, type MoodPalette, type ScreenContext, type ScreenHit,
} from '../../services/creatives';

export type ComposerState = 'idle' | 'generating' | 'failed';

/**
 * Design library §7 PromptComposer: the dealer says what to promote in his own words (200 characters, typed or spoken;
 * spoken words land in the box for checking and are never auto-submitted). Example chips, an optional mood card, the
 * "Always added" info banner, and the blocked state (offending words underlined, categories listed). The footer CTAs
 * (Create preview / Write it myself) live on the screen's sticky footer.
 */
export function PromptComposer({ value, onChange, mood, onMood, ctx, brandName, state, onMic, onReadyMade }: {
  value: string; onChange: (v: string) => void; mood: Mood; onMood: (m: Mood) => void; ctx: ScreenContext; brandName: string | null;
  state: ComposerState; onMic?: () => void; onReadyMade: (line: string) => void;
}) {
  const hits: ScreenHit[] = useMemo(() => screenText(value, 'prompt', ctx), [value, ctx]);
  const [moodOpen, setMoodOpen] = useState(false);
  return (
    <View style={{ gap: space.md }}>
      <Field label="What do you want to promote?" value={value} onChangeText={(t) => onChange(t.slice(0, TEXT_MAX.prompt))} maxLength={TEXT_MAX.prompt} multiline
        placeholder="For example: free helmet with every Activa this week"
        hint={`${value.length}/${TEXT_MAX.prompt}${onMic ? ' · type, or tap the mic and speak' : ''}`}
        right={onMic ? (
          <PressableScale onPress={onMic} accessibilityRole="button" accessibilityLabel="Speak your message" style={{ width: touch.min, height: touch.min, borderRadius: touch.min / 2, backgroundColor: creativeTone.micDisc, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="microphone" size={22} color={creativeTone.micGlyph} />
          </PressableScale>
        ) : undefined} />
      {hits.length ? (
        <View style={{ gap: space.xs }}>
          <Card style={{ gap: space.xxs }}><UnderlinedText text={value} hits={hits} /></Card>
          <Banner tone="danger" icon="alert-circle" title="Please reword" body={`${hitCategories(hits).join(' ')} Nothing was sent to the writer.`} />
        </View>
      ) : null}
      <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>EXAMPLES</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {PROMPT_EXAMPLES.map((e) => <Chip key={e} label={e} on={false} compact onPress={() => onChange(e)} />)}
        </View>
      </View>
      <Card style={{ gap: space.sm }}>
        <PressableScale onPress={() => setMoodOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: moodOpen }} accessibilityLabel="Describe the mood, optional"
          style={{ flexDirection: 'row', alignItems: 'center', minHeight: touch.min }}>
          <Text variant="bodyStrong" style={{ flex: 1 }}>Describe the mood (optional)</Text>
          <Icon name={moodOpen ? 'chevron-up' : 'chevron-down'} size={22} color={colors.textSecondary} />
        </PressableScale>
        {moodOpen ? (
          <View style={{ gap: space.sm }}>
            <Text variant="label">Colour</Text>
            <Segmented<MoodPalette> value={mood.palette} onChange={(palette) => onMood({ ...mood, palette })}
              options={[{ value: 'brandRed', label: 'Brand red' }, { value: 'warmGold', label: 'Warm gold' }, { value: 'freshGreen', label: 'Fresh green' }]} />
            <Text variant="label">Music</Text>
            <Segmented<MoodMusic> value={mood.music} onChange={(music) => onMood({ ...mood, music })}
              options={[{ value: 'upbeat', label: 'Upbeat' }, { value: 'warm', label: 'Warm' }, { value: 'calm', label: 'Calm' }, { value: 'none', label: 'None' }]} />
            <Text variant="label">Energy</Text>
            <Segmented<MoodEnergy> value={mood.energy} onChange={(energy) => onMood({ ...mood, energy })}
              options={[{ value: 'calm', label: 'Calm' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }]} />
          </View>
        ) : null}
      </Card>
      <Banner tone="info" icon="lock" title="Always added, and cannot be changed"
        body={`Your name and logo${brandName ? `, ${brandName}` : ''}, and the bank-approved rate and fee text. The vehicles are the ones you chose on step 1.`} />
      {state === 'generating' ? (
        <Card style={{ gap: space.xs }}><Text variant="body" color={colors.textSecondary}>Writing your creative…</Text><Skeleton w="80%" /><Skeleton w="60%" /></Card>
      ) : state === 'failed' ? (
        <Card style={{ gap: space.xs }}>
          <Text variant="bodyStrong">We couldn't write it right now</Text>
          <Text variant="caption" color={colors.textSecondary}>Pick a ready-made line, or write it yourself.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {READY_MADE_LINES.map((l) => <Chip key={l} label={l} on={false} compact onPress={() => onReadyMade(l)} />)}
          </View>
        </Card>
      ) : null}
    </View>
  );
}
