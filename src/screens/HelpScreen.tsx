import React, { useEffect } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Icon, PressableScale, Text } from '../components/ui';
import type { RootStackParamList } from '../navigation/types';
import { colors, elevation, fontScaleCap, gutter, radius, space, touch } from '../theme/tokens';
import { isShortId, TUTORIAL_LIST, TUTORIALS, type TutorialEntry } from '../tutorial/manifest';
import { formatClock } from '../tutorial/stuckDetector';
import { tutorials, useTutorialState } from '../tutorial/tutorialStore';

/** Below this window width the shorts are a one-column list instead of a 2-column grid. */
const GRID_MIN_W = 340;

/**
 * Help & tutorials (v1.3.0): the full walkthrough as a hero card, then every short (thumbnail, title,
 * duration badge, "Watched" tick). Tapping one opens the full-screen player (TutorialPlayerHost).
 * `focus` (deep link /help?focus=mandate) opens that video straight away.
 */
export default function HelpScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Help'>>();
  const { width } = useWindowDimensions();
  const { watched } = useTutorialState();
  const focus = params?.focus;
  useEffect(() => { if (isShortId(focus)) tutorials.play(focus); }, [focus]);

  const hero = TUTORIALS.full;
  const shorts = TUTORIAL_LIST.filter((t) => t.id !== 'full');
  const grid = width >= GRID_MIN_W;
  // Exact half-width cards, so an odd last card stays half width instead of stretching.
  const cardW = Math.floor((width - gutter.screen * 2 - space.sm) / 2);
  return (
    <JourneyScreen title="Help & tutorials" assistant="help" showTerms={false}>
      {/* Hero: the full tutorial */}
      <PressableScale onPress={() => tutorials.play(hero.id)} accessibilityRole="button"
        accessibilityLabel={`Play ${hero.title}, ${formatClock(hero.durationSec)}${watched.has(hero.id) ? ', watched' : ''}`}
        style={[{ borderRadius: radius.xl, backgroundColor: colors.surface, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }, elevation.card as object]}>
        <Thumb entry={hero} height={188} play={52} watched={watched.has(hero.id)} />
        <View style={{ padding: space.md, gap: space.xxs, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text variant="label" color={colors.primary}>START HERE</Text>
            <Text variant="h3" numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.compact}>{hero.title}</Text>
            <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{hero.subtitle}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, minHeight: touch.min, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: colors.cta }}>
            <Icon name="play" size={20} color={colors.onCta} />
            <Text variant="label" color={colors.onCta} maxFontSizeMultiplier={fontScaleCap.control}>Play</Text>
          </View>
        </View>
      </PressableScale>

      <View style={{ gap: space.xs }}>
        <Text variant="h2" accessibilityRole="header">Short how-tos</Text>
        <Text variant="caption" color={colors.textSecondary}>One for every step. They play offline.</Text>
      </View>

      {grid ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {shorts.map((t) => <GridCard key={t.id} entry={t} watched={watched.has(t.id)} width={cardW} />)}
        </View>
      ) : (
        <View style={{ gap: space.sm }}>
          {shorts.map((t) => <ListRow key={t.id} entry={t} watched={watched.has(t.id)} />)}
        </View>
      )}
    </JourneyScreen>
  );
}

const a11y = (t: TutorialEntry, watched: boolean) => `Play ${t.title}, ${formatClock(t.durationSec)}${watched ? ', watched' : ''}`;

/** Thumbnail (cover-cropped), play glyph, duration badge and the "Watched" tick. */
function Thumb({ entry, height, play, watched, width = '100%' }: { entry: TutorialEntry; height: number; play: number; watched: boolean; width?: number | '100%' }) {
  return (
    <View style={{ width, height, backgroundColor: colors.primaryDark }}>
      <Image source={entry.thumb} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />
      {/* Play glyph in the bottom-left corner, so it never covers the title in the middle of the thumbnail. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 6, bottom: 6, width: play, height: play, borderRadius: play / 2, backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="play" size={play * 0.55} color={colors.onPrimary} style={{ marginLeft: play * 0.06 }} />
      </View>
      <View style={{ position: 'absolute', right: 6, bottom: 6, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.7)' }}>
        <Text variant="label" color={colors.onPrimary} maxFontSizeMultiplier={fontScaleCap.control} style={{ fontVariant: ['tabular-nums'] }}>{formatClock(entry.durationSec)}</Text>
      </View>
      {watched && <WatchedTag style={{ position: 'absolute', left: 6, top: 6 }} />}
    </View>
  );
}

function WatchedTag({ style }: { style?: object }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.successSoft }, style]}>
      <Icon name="check-circle" size={14} color={colors.success} />
      <Text variant="label" color={colors.success} maxFontSizeMultiplier={fontScaleCap.control}>Watched</Text>
    </View>
  );
}

function GridCard({ entry, watched, width }: { entry: TutorialEntry; watched: boolean; width: number }) {
  return (
    <PressableScale onPress={() => tutorials.play(entry.id)} accessibilityRole="button" accessibilityLabel={a11y(entry, watched)}
      style={[{ width, borderRadius: radius.lg, backgroundColor: colors.surface, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }, elevation.card as object]}>
      <Thumb entry={entry} height={112} play={34} watched={watched} />
      <View style={{ padding: space.sm, gap: 2, minHeight: 64 }}>
        <Text variant="bodyStrong" numberOfLines={2} maxFontSizeMultiplier={fontScaleCap.compact}>{entry.title}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{entry.subtitle}</Text>
      </View>
    </PressableScale>
  );
}

function ListRow({ entry, watched }: { entry: TutorialEntry; watched: boolean }) {
  return (
    <PressableScale onPress={() => tutorials.play(entry.id)} accessibilityRole="button" accessibilityLabel={a11y(entry, watched)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.xs, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
      <View style={{ borderRadius: radius.md, overflow: 'hidden' }}><Thumb entry={entry} width={96} height={72} play={28} watched={false} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 2, paddingRight: gutter.card / 2 }}>
        <Text variant="bodyStrong" numberOfLines={2}>{entry.title}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{entry.subtitle}</Text>
        {watched && <WatchedTag style={{ alignSelf: 'flex-start' }} />}
      </View>
    </PressableScale>
  );
}
