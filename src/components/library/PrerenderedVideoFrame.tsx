import React, { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import type { PrerenderedVideo } from '../../services/elishaVideo';
import { ELISHA_VIDEO_ASSET } from './elishaVideoAsset';

/**
 * v1.5.8-demo: a fixed pre-rendered delivery video (the exact Elisha Honda Activa MP4), full-frame 9:16, slaved to the
 * player clock `t` (play / pause / seek / mute follow the Option B player). Nothing is drawn over it: no template, no
 * chrome, no customer photo. Native plays the bundled asset; web streams the same-origin copy (public/delivery).
 */
export function PrerenderedVideoFrame({ width, video, t, playing = false, muted = true, rounded = true }: {
  width: number; video: PrerenderedVideo; t: number; playing?: boolean; muted?: boolean; rounded?: boolean;
}) {
  const H = width * (video.height / video.width);
  const source = useMemo<VideoSource>(() => (ELISHA_VIDEO_ASSET != null ? { assetId: ELISHA_VIDEO_ASSET } : { uri: video.webUri }), [video.webUri]);
  const player = useVideoPlayer(source, (p) => { p.loop = false; p.muted = true; });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  useEffect(() => { try { player.muted = muted; } catch { /* released */ } }, [player, muted]);
  useEffect(() => {
    const vt = Math.max(0, Math.min(video.durationSec, t));
    const run = playing && t < video.durationSec;
    try {
      // Playing: correct drift only (the clock ticks in 0.25 s steps). Paused / seeking: land on the exact frame.
      if (Math.abs(player.currentTime - vt) > (run ? 0.6 : 0.05)) player.currentTime = vt;
      if (run && !player.playing) player.play();
      else if (!run && player.playing) player.pause();
    } catch { /* player released while unmounting */ }
  }, [player, t, playing, status, video.durationSec]);
  return (
    <View accessibilityLabel={`Delivery video. Congratulations ${video.customer} on your new ${video.vehicle.make} ${video.vehicle.model}.`}
      style={{ width, height: H, backgroundColor: '#000', borderRadius: rounded ? 12 : 0, overflow: 'hidden' }}>
      <VideoView player={player} nativeControls={false} contentFit="contain" allowsPictureInPicture={false} fullscreenOptions={{ enable: false }}
        style={{ width: '100%', height: '100%' }} />
    </View>
  );
}
