import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName, Pill, PressableScale, Text } from '../ui';
import { BrandLockup } from './BrandLockup';
import { creativeBackground, creativeChrome, creativeFrameTone, darkSurface } from '../../theme/library';
import { radius, space, touch } from '../../theme/tokens';
import { GENERAL_LINE, type DeliverySlots, type OemDisplay } from '../../services/deliveryCreatives';
import type { PillTone } from '../ui';

/** The dealer as the delivery template knows it (deliveryCreatives.ts DeliveryDealer, display fields). */
export interface LockupDealer { name: string; place: string; logoUrl?: string; phones?: string[]; branches?: string[] }
/** Feature 4's BrandLockup takes the creatives dealer shape and an OEM name (null = no mark: blocked scope). */
const lockupDealer = (d: LockupDealer) => ({ name: d.name || null, place: d.place, phones: d.phones ?? [], logo: 'none' as const });
const lockupOem = (o: OemDisplay): string | null => (o.kind === 'blocked' ? null : o.label);

export type CreativeAspect = '9:16' | '4:5' | 'print';
export type CreativeScene = 'intro' | 'main' | 'end';
export const ASPECT_RATIO: Record<CreativeAspect, number> = { '9:16': 16 / 9, '4:5': 5 / 4, print: Math.SQRT2 };

export interface CreativeProps {
  photoUri?: string;
  vehicleIcon: IconName;
  headline: string;
  model: string;
  kicker?: string;
  dealer: LockupDealer;
  oem: OemDisplay;
  slots: DeliverySlots;
  /** End-card line under "Thank you for choosing …" (the customer's name line). */
  nameLine?: string;
}

/** The customer's live photo (creative copy: no stamp, no location), or a plain placeholder when no file is held. */
function LivePhotoArea({ uri, icon, s, deleted }: { uri?: string; icon: IconName; s: number; deleted?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: creativeChrome.photoBg, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' }}>
      {uri ? <Image source={{ uri }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" accessibilityLabel="Customer's live delivery photo" />
        : deleted ? null : (
          <View style={{ alignItems: 'center' }} accessibilityLabel="Live delivery photo">
            <Icon name="account" size={64 * s} color={creativeChrome.photoGlyph} />
            <Icon name={icon} size={88 * s} color={creativeChrome.photoGlyph} style={{ marginTop: -26 * s }} />
          </View>
        )}
      {!deleted && (
        <View style={{ position: 'absolute', top: 6 * s, right: 6 * s, backgroundColor: creativeChrome.photoTag, borderRadius: 4 * s, paddingHorizontal: 5 * s, paddingVertical: 1 * s }}>
          <Text variant="caption" color={creativeChrome.onFooter} style={{ fontSize: 7 * s, lineHeight: 10 * s }}>Live photo</Text>
        </View>
      )}
    </View>
  );
}

/** Black T&C bar with the locked general line (DISC-G-1). Always drawn last, inside the safe zone. */
function TcBar({ s }: { s: number }) {
  return (
    <View style={{ backgroundColor: creativeChrome.tcBar, borderRadius: 3 * s, paddingHorizontal: 6 * s, paddingVertical: 4 * s, flexDirection: 'row', gap: 4 * s }}>
      <Icon name="lock" size={8 * s} color={creativeChrome.onTcBar} />
      <Text variant="caption" color={creativeChrome.onTcBar} style={{ flex: 1, fontSize: 6.5 * s, lineHeight: 9 * s }}>{GENERAL_LINE}</Text>
    </View>
  );
}

/** Foreground slot: frame around the photo, gold frame, sparkles or Diwali corners. */
function Foreground({ slots, s }: { slots: DeliverySlots; s: number }) {
  const f = slots.foreground;
  if (f === 'FG-FRAME-GOLD') return <View pointerEvents="none" style={{ position: 'absolute', top: 4 * s, left: 4 * s, right: 4 * s, bottom: 4 * s, borderWidth: 2 * s, borderColor: creativeChrome.frameGold, borderRadius: 4 * s }} />;
  if (f === 'FG-SPARKLES' || f === 'FG-DIYA-CORNERS') {
    const glyph: IconName = f === 'FG-SPARKLES' ? 'star-four-points' : 'candle';
    const c = f === 'FG-SPARKLES' ? creativeChrome.sparkle : creativeChrome.frameGold;
    const pos = [{ top: 6 * s, left: 6 * s }, { top: 6 * s, right: 6 * s }, { bottom: 40 * s, left: 6 * s }, { bottom: 40 * s, right: 6 * s }];
    return <>{pos.map((p, i) => <Icon key={i} name={glyph} size={16 * s} color={c} style={{ position: 'absolute', ...p }} />)}</>;
  }
  return null;
}

/**
 * Class C delivery template (one set of props → 9:16 video scenes, 4:5 banner, print page). Locked layers (dealer
 * lockup, OEM mark per scope, the bank line, 5% safe zone) are drawn last. Default look: a white frame around the live
 * phone photo on cream (ST-RAW-PHOTO, BG-CREAM, FG-FRAME-DELIVERY), navy dealer footer, black T&C bar.
 */
export function DeliveryFrame({ width, aspect, scene = 'main', c, deleted, printMargin }: { width: number; aspect: CreativeAspect; scene?: CreativeScene; c: CreativeProps; deleted?: boolean; printMargin?: boolean }) {
  const s = width / 270;
  // Feature 4's BrandLockup is drawn in units of a 360-wide frame.
  const u = width / 360;
  const height = width * ASPECT_RATIO[aspect];
  const bg = creativeBackground[c.slots.background];
  const safe = width * 0.05;
  if (scene === 'intro' && aspect === '9:16') {
    // Feature 4's intro lockup is drawn in ink, so the intro card sits on the cream ground.
    return (
      <View style={{ width, height, backgroundColor: creativeFrameTone.ground['BG-CREAM'], borderRadius: radius.md, padding: safe, justifyContent: 'center', overflow: 'hidden' }}>
        <BrandLockup variant="intro" dealer={lockupDealer(c.dealer)} oem={lockupOem(c.oem)} u={u} />
      </View>
    );
  }
  if (scene === 'end' && aspect === '9:16') {
    return (
      <View style={{ width, height, backgroundColor: creativeChrome.footer, borderRadius: radius.md, padding: safe, justifyContent: 'center', gap: 12 * s, overflow: 'hidden' }}>
        <View style={{ flex: 1, justifyContent: 'center', gap: 10 * s }}>
          <Text variant="h3" color={creativeChrome.onFooter} style={{ textAlign: 'center', fontSize: 14 * s, lineHeight: 18 * s }}>{`Thank you for choosing ${c.dealer.name}`}</Text>
          {c.nameLine ? <Text variant="caption" color={creativeChrome.onFooter} style={{ textAlign: 'center', fontSize: 10 * s, lineHeight: 14 * s }}>{c.nameLine}</Text> : null}
          <BrandLockup variant="endCard" dealer={lockupDealer(c.dealer)} oem={lockupOem(c.oem)} u={u} />
        </View>
        <TcBar s={s} />
      </View>
    );
  }
  const framed = c.slots.foreground === 'FG-FRAME-DELIVERY';
  return (
    <View style={{ width, height, backgroundColor: bg.bg, borderRadius: aspect === 'print' ? 0 : radius.md, overflow: 'hidden', padding: safe, gap: 6 * s }}>
      <View style={{ flex: aspect === '9:16' ? 1.5 : 1.15, borderWidth: framed ? 5 * s : 0, borderColor: creativeChrome.frame, borderRadius: 4 * s, overflow: 'hidden' }}>
        <LivePhotoArea uri={deleted ? undefined : c.photoUri} icon={c.vehicleIcon} s={s} deleted={deleted} />
      </View>
      <View style={{ alignItems: 'center', gap: 2 * s }}>
        {c.kicker ? <Text variant="label" color={creativeChrome.kicker} style={{ fontSize: 10 * s, lineHeight: 13 * s }}>{c.kicker}</Text> : null}
        <Text variant="h2" color={bg.accent} style={{ fontSize: 17 * s, lineHeight: 21 * s, textAlign: 'center' }}>{c.headline}</Text>
        <Text variant="body" color={bg.ink} style={{ fontSize: 10 * s, lineHeight: 13 * s, textAlign: 'center' }}>{c.model}</Text>
      </View>
      <BrandLockup variant="footer" dealer={lockupDealer(c.dealer)} oem={lockupOem(c.oem)} u={u} />
      <TcBar s={s} />
      <Foreground slots={c.slots} s={s} />
      {printMargin ? <View pointerEvents="none" style={{ position: 'absolute', top: safe, left: safe, right: safe, bottom: safe, borderWidth: 1, borderStyle: 'dashed', borderColor: creativeChrome.frameGold }} /> : null}
    </View>
  );
}

export const VIDEO_SEC = 15;
export const deliverySceneAt = (t: number): CreativeScene => (t < 2 ? 'intro' : t < 12 ? 'main' : 'end');
const mmss = (t: number) => `0:${String(Math.floor(t)).padStart(2, '0')}`;

/**
 * Design library §7 `VideoPlayer`: full-screen on ink with inverse labels. Top row close / title / status pill, the
 * frame, play-pause + time + seek + mute (video only), up to three context pills, then the action bar (children) and a
 * caption. No autoplay, no loop, no feed. In the demo the class C video is the template drawn scene by scene
 * (Intro 0–2 s, Main 2–12 s, End card 12–15 s); the voice-over is Piper (`onNarrate`).
 */
export function VideoPlayer({ title, status, format, c, deleted, pills, onClose, onNarrate, children, caption }: {
  title: string; status: { label: string; tone: PillTone }; format: 'video' | 'banner' | 'print'; c: CreativeProps; deleted?: boolean;
  pills: { label: string; tone: PillTone }[]; onClose: () => void; onNarrate?: () => void; children?: React.ReactNode; caption?: string;
}) {
  const insets = useSafeAreaInsets();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [w, setW] = useState(0);
  const [areaH, setAreaH] = useState(0);
  const narrated = useRef(false);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => setT((x) => {
      const n = Math.min(VIDEO_SEC, x + 0.25);
      if (n >= VIDEO_SEC) setPlaying(false);
      return n;
    }), 250);
    return () => clearInterval(id);
  }, [playing]);
  useEffect(() => {
    if (playing && !muted && t >= 2 && !narrated.current) { narrated.current = true; onNarrate?.(); }
  }, [playing, muted, t, onNarrate]);
  const video = format === 'video';
  // Fits the width and the height left above the controls (small phones: the frame shrinks, the buttons stay visible).
  const ratio = video ? ASPECT_RATIO['9:16'] : ASPECT_RATIO['4:5'];
  const frameW = Math.max(0, Math.min(w * (video ? 0.62 : 0.8), 340, areaH > 0 ? (areaH - space.sm * 2) / ratio : Infinity));
  const toggle = () => { if (deleted) return; if (t >= VIDEO_SEC) { setT(0); narrated.current = false; } setPlaying((p) => !p); };
  return (
    <View style={{ flex: 1, backgroundColor: darkSurface.bg, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.sm) }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs }}>
        <PressableScale onPress={onClose} accessibilityRole="button" accessibilityLabel="Close player" style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={28} color={darkSurface.fg} />
        </PressableScale>
        <Text variant="h3" color={darkSurface.fg} numberOfLines={2} style={{ flex: 1 }}>{title}</Text>
        <Pill label={status.label} tone={status.tone} />
      </View>
      <View style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm }} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
        {w > 0 && areaH > 0 && (
          <Pressable onPress={video ? toggle : undefined} accessibilityRole={video ? 'button' : 'image'} accessibilityLabel={video ? (playing ? 'Pause' : 'Play') : title}>
            <DeliveryFrame width={frameW} aspect={video ? '9:16' : '4:5'} scene={video ? deliverySceneAt(t) : 'main'} c={c} deleted={deleted} />
          </Pressable>
        )}
      </View>
      <View style={{ paddingHorizontal: space.md, gap: space.sm }}>
        {video && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <PressableScale onPress={toggle} disabled={deleted} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={playing ? 'pause' : 'play'} size={30} color={darkSurface.fg} />
            </PressableScale>
            <Text variant="label" color={darkSurface.fg} style={{ fontVariant: ['tabular-nums'] }}>{mmss(t)} / {mmss(VIDEO_SEC)}</Text>
            <Pressable style={{ flex: 1, height: touch.min, justifyContent: 'center' }} accessibilityRole="adjustable" accessibilityLabel="Seek"
              onPress={(e) => { const x = e.nativeEvent.locationX; const bw = Math.max(1, w - 220); setT(Math.max(0, Math.min(VIDEO_SEC, (x / bw) * VIDEO_SEC))); }}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: darkSurface.seekTrack }}>
                <View style={{ width: `${(t / VIDEO_SEC) * 100}%`, height: 4, borderRadius: 2, backgroundColor: darkSurface.seekFill }} />
              </View>
            </Pressable>
            <PressableScale onPress={() => setMuted((m) => !m)} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'} style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={muted ? 'volume-off' : 'volume-high'} size={24} color={darkSurface.fg} />
            </PressableScale>
          </View>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center' }}>
          {pills.map((p) => <Pill key={p.label} label={p.label} tone={p.tone} />)}
        </View>
        {children}
        {caption ? <Text variant="caption" color={darkSurface.fgMuted} style={{ textAlign: 'center' }}>{caption}</Text> : null}
      </View>
    </View>
  );
}
