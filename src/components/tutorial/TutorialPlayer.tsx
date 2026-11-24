import React, { useEffect, useRef } from 'react';
import { Modal, Platform, View } from 'react-native';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space, touch } from '../../theme/tokens';
import { TUTORIALS, type ShortId } from '../../tutorial/manifest';
import { formatClock } from '../../tutorial/stuckDetector';
import { setNudgeSuppressed, tutorials, useTutorialState } from '../../tutorial/tutorialStore';
import { Icon, PressableScale, Text } from '../ui';

/** Played this share of the video (or reached the end) → the short counts as watched. */
const WATCHED_AT = 0.9;

/**
 * One expo-video player for a bundled tutorial: autoplays, keeps the screen awake while playing, and
 * marks the short watched at 90% or at the end. Plays offline (the MP4 ships in the app bundle).
 */
function useTutorialPlayer(id: ShortId) {
  const entry = TUTORIALS[id];
  const player = useVideoPlayer(entry.video, (p) => {
    p.loop = false;
    p.keepScreenOnWhilePlaying = true;
    p.timeUpdateEventInterval = 0.25;
    p.play();
  });
  // Web: play() before the <video> element is mounted is a no-op, so start it again once VideoView mounted.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const t = setTimeout(() => { try { player.play(); } catch { /* released */ } }, 0);
    return () => clearTimeout(t);
  }, [player]);
  const done = useRef(false);
  const mark = () => { if (!done.current) { done.current = true; tutorials.markWatched(id); } };
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    const d = player.duration;
    if (d > 0 && currentTime / d >= WATCHED_AT) mark();
  });
  useEventListener(player, 'playToEnd', mark);
  /** Closing / expanding between time updates still counts a 90% watch. */
  const checkWatched = () => {
    try { const d = player.duration; if (d > 0 && player.currentTime / d >= WATCHED_AT) mark(); } catch { /* already released */ }
  };
  return { entry, player, checkWatched };
}

/** Full-screen body: black stage, video fitted inside the safe area, title + "Close video". */
function FullPlayer({ id, onClose }: { id: ShortId; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { entry, player, checkWatched } = useTutorialPlayer(id);
  const close = () => { checkWatched(); onClose(); };
  return (
    <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, minHeight: 56 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" color={colors.onPrimary} numberOfLines={1}>{entry.title}</Text>
          <Text variant="caption" color="rgba(255,255,255,0.7)" numberOfLines={1}>{formatClock(entry.durationSec)} · {entry.subtitle}</Text>
        </View>
        <PressableScale onPress={close} accessibilityRole="button" accessibilityLabel="Close video" hitSlop={8}
          style={{ width: touch.min, height: touch.min, borderRadius: touch.min / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' }}>
          <Icon name="close" size={26} color={colors.onPrimary} />
        </PressableScale>
      </View>
      <VideoView player={player} nativeControls contentFit="contain" allowsPictureInPicture={false} fullscreenOptions={{ enable: false }}
        accessibilityLabel={`${entry.title} video`} style={{ flex: 1, width: '100%', backgroundColor: '#000' }} />
    </View>
  );
}

/**
 * Full-screen tutorial player (v1.3.0): a Modal with expo-video's VideoView and native controls.
 * `id` null = closed. While open, Zippy's nudges are suppressed.
 */
export function TutorialPlayer({ id, onClose }: { id: ShortId | null; onClose: () => void }) {
  const open = !!id;
  useEffect(() => { if (!open) return; setNudgeSuppressed('player', true); return () => setNudgeSuppressed('player', false); }, [open]);
  return (
    <Modal visible={open} animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={['portrait']}>
      {id ? <FullPlayer key={id} id={id} onClose={onClose} /> : null}
    </Modal>
  );
}

/** The app's one full-screen player, mounted in RootNavigator and driven by `tutorials.play(id)`. */
export function TutorialPlayerHost() {
  const { playing } = useTutorialState();
  return <TutorialPlayer id={playing} onClose={tutorials.closePlayer} />;
}

/**
 * Compact inline player (Zippy's nudge bubble, the help sheet). Native controls, autoplay, an
 * expand-to-full-screen button (top right). Expanding pauses this player and hands over to the global
 * full-screen player; inside another Modal pass `onExpand` to close that first and call tutorials.play.
 */
export function InlineTutorialPlayer({ id, height = 220, onExpand }: { id: ShortId; height?: number; onExpand?: () => void }) {
  const { entry, player, checkWatched } = useTutorialPlayer(id);
  const expand = () => { checkWatched(); player.pause(); if (onExpand) onExpand(); else tutorials.play(id); };
  return (
    <View style={{ height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#000' }}>
      <VideoView player={player} nativeControls contentFit="contain" allowsPictureInPicture={false} fullscreenOptions={{ enable: false }}
        accessibilityLabel={`${entry.title} video`} style={{ width: '100%', height: '100%' }} />
      <PressableScale onPress={expand} accessibilityRole="button" accessibilityLabel="Expand video to full screen" hitSlop={6}
        style={{ position: 'absolute', top: space.xs, right: space.xs, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' }}>
        <Icon name="arrow-expand" size={20} color={colors.onPrimary} />
      </PressableScale>
    </View>
  );
}
