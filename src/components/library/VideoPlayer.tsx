import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GLASS_CONTROLS, Icon, IconName, Pill, PressableScale, Text } from '../ui';
import { GlassFill } from '../Glass';
import { BrandLockup } from './BrandLockup';
import { creativeBackground, creativeChrome, creativeFrameTone, darkSurface } from '../../theme/library';
import { radius, space, touch } from '../../theme/tokens';
import { GENERAL_LINE, type DeliverySlots, type DeliveryVehicle, type OemDisplay } from '../../services/deliveryCreatives';
import { HERO_TOTAL_SEC, usesHeroTemplate, type HeroCopy } from '../../services/heroDeliveryTemplate';
import { HeroDeliveryFrame } from './HeroDeliveryFrame';
import { PrerenderedVideoFrame } from './PrerenderedVideoFrame';
import type { PrerenderedVideo } from '../../services/elishaVideo';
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
  /** hero-template-153: the delivered vehicle (template choice is per vehicle: usesHeroTemplate). */
  vehicle?: Pick<DeliveryVehicle, 'make' | 'model'>;
  /** Hero v5 template lines (set for Hero vehicles only). */
  hero?: HeroCopy;
  /** Customer consent agreed and active: gates the live photo on the Hero end card. */
  consentActive?: boolean;
  /**
   * v1.5.8-demo: the video is this fixed pre-rendered file (the Elisha Honda Activa video, Honda demo dealer), played
   * as-is full-frame. Wins over the Hero template and the class C scenes for the VIDEO (banners / print stay on the card).
   */
  prerendered?: PrerenderedVideo;
}

/** True when this creative's video is drawn with the Hero v5 ride template (Hero vehicle + video + copy present). */
export const heroTemplateFor = (c: CreativeProps, format: 'video' | 'banner' | 'print'): boolean => !!c.hero && usesHeroTemplate(c.vehicle, format);

/**
 * The delivery video frame at clock `t`: the Hero v5 ride template for Hero vehicles, else the class C card scenes.
 * Used by the player and by the Check delivery creative preview (static, muted).
 */
export function DeliveryVideoFrame({ width, c, t, playing = false, muted = true, deleted }: { width: number; c: CreativeProps; t: number; playing?: boolean; muted?: boolean; deleted?: boolean }) {
  if (c.prerendered && !deleted) {
    return <PrerenderedVideoFrame width={width} video={c.prerendered} t={t} playing={playing} muted={muted} />;
  }
  if (heroTemplateFor(c, 'video') && !deleted) {
    return <HeroDeliveryFrame width={width} aspect="9:16" t={t} playing={playing} muted={muted} p={{ hero: c.hero!, photoUri: c.photoUri, consentActive: c.consentActive }} />;
  }
  return <DeliveryFrame width={width} aspect="9:16" scene={deliverySceneAt(t)} c={c} deleted={deleted} />;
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
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** Player clock step (s). */
const TICK = 0.25;

export interface ConsentChip { tone: 'ok' | 'warning'; label: string; onPress: () => void }

/**
 * Design library §7 `VideoPlayer`, hero-template-153 layout B (Gaurav's pick): full-screen on ink. Header row close /
 * title / a small shield "Consent" chip (opens the consent sheet) / status pill; the frame fills most of the screen
 * (fits the width and the height left above the play strip and the action bar, so the controls never fall off a small
 * phone); a thin play strip (play-pause, time, gold seek, mute: video only); then `banner` (blocked reason) and the
 * bottom action bar (`actions`) on a raised dark panel. No autoplay, no loop, no feed.
 * The class C video is the template drawn scene by scene (Intro 0–2 s, Main 2–12 s, End card 12–15 s); the Hero video is
 * the v5 ride (0–11.6 s) and its end card (to 14.5 s). The voice-over is Piper (`onNarrate`, unmuted past 2 s).
 * `onBottomLayout` reports the height of the play strip + bar from the window bottom (the voice mic is pinned above it).
 */
export function VideoPlayer({ title, status, format, c, deleted, consent, onClose, onNarrate, actions, onBottomLayout }: {
  title: string; status: { label: string; tone: PillTone }; format: 'video' | 'banner' | 'print'; c: CreativeProps; deleted?: boolean;
  consent?: ConsentChip; onClose: () => void; onNarrate?: () => void; actions?: React.ReactNode; onBottomLayout?: (height: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const video = format === 'video';
  const hero = heroTemplateFor(c, format);
  // v1.5.8-demo: a pre-rendered video (Elisha) runs for its own length and carries its own audio (no voice-over).
  const pre = video && c.prerendered ? c.prerendered : null;
  const total = pre ? pre.durationSec : hero ? HERO_TOTAL_SEC : VIDEO_SEC;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [w, setW] = useState(0);
  const [areaH, setAreaH] = useState(0);
  const [seekW, setSeekW] = useState(1);
  const narrated = useRef(false);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => setT((x) => {
      const n = Math.min(total, x + TICK);
      if (n >= total) setPlaying(false);
      return n;
    }), TICK * 1000);
    return () => clearInterval(id);
  }, [playing, total]);
  useEffect(() => {
    if (pre) return;
    if (playing && !muted && t >= 2 && !narrated.current) { narrated.current = true; onNarrate?.(); }
  }, [playing, muted, t, onNarrate, pre]);
  // Fits the width (modest side padding) and the height left above the controls.
  const ratio = video ? ASPECT_RATIO['9:16'] : ASPECT_RATIO['4:5'];
  const sidePad = space.lg;
  const frameW = Math.max(0, Math.min(w - sidePad * 2, areaH > 0 ? (areaH - space.sm * 2) / ratio : Infinity));
  const toggle = () => { if (deleted) return; if (t >= total) { setT(0); narrated.current = false; } setPlaying((p) => !p); };
  const bottomLayout = (e: LayoutChangeEvent) => onBottomLayout?.(e.nativeEvent.layout.height);
  const chipColors = consent?.tone === 'ok'
    ? { fg: darkSurface.okFg, border: darkSurface.okBorder, bg: darkSurface.okBg, icon: 'shield-check' as IconName }
    : { fg: darkSurface.warnFg, border: darkSurface.warnBorder, bg: darkSurface.warnBg, icon: 'shield-alert' as IconName };
  return (
    <View style={{ flex: 1, backgroundColor: darkSurface.bg, paddingTop: insets.top }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs }}>
        {/* v1.5.13-demo: the close button is a light glass disc on the dark player ('inverse' glass, white glyph). */}
        <PressableScale glass="inverse" onPress={onClose} accessibilityRole="button" accessibilityLabel="Close player" style={{ width: touch.min, height: touch.min, borderRadius: touch.min / 2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={28} color={darkSurface.fg} />
        </PressableScale>
        <Text variant="h3" color={darkSurface.fg} numberOfLines={2} style={{ flex: 1 }}>{title}</Text>
        {consent ? (
          <PressableScale onPress={consent.onPress} accessibilityRole="button" accessibilityLabel={`${consent.label}. Show consent details`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, minHeight: touch.min, justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, paddingHorizontal: space.xs, paddingVertical: space.xxs, borderRadius: 999, borderWidth: 1, borderColor: chipColors.border, backgroundColor: chipColors.bg }}>
              {/* v1.5.13-demo: a faint clear glass layer (edge sheen + inner rim) over the chip's own tone wash. */}
              {GLASS_CONTROLS ? <GlassFill kind="clear" radius={999} inset={1} /> : null}
              <Icon name={chipColors.icon} size={16} color={chipColors.fg} />
              <Text variant="label" color={chipColors.fg} numberOfLines={1}>{consent.label}</Text>
            </View>
          </PressableScale>
        ) : null}
        <Pill label={status.label} tone={status.tone} />
      </View>
      <View style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: space.sm }} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
        {w > 0 && areaH > 0 && (
          <Pressable onPress={video ? toggle : undefined} accessibilityRole={video ? 'button' : 'image'} accessibilityLabel={video ? (playing ? 'Pause' : 'Play') : title}
            style={{ borderRadius: radius.lg, overflow: 'hidden' }}>
            {video ? <DeliveryVideoFrame width={frameW} c={c} t={t} playing={playing} muted={muted} deleted={deleted} />
              : <DeliveryFrame width={frameW} aspect="4:5" scene="main" c={c} deleted={deleted} />}
          </Pressable>
        )}
      </View>
      <View onLayout={bottomLayout}>
        {video && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md }}>
            <PressableScale onPress={toggle} disabled={deleted} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={playing ? 'pause' : 'play'} size={30} color={darkSurface.fg} />
            </PressableScale>
            <Text variant="label" color={darkSurface.fg} style={{ fontVariant: ['tabular-nums'] }}>{mmss(t)} / {mmss(total)}</Text>
            <Pressable style={{ flex: 1, height: touch.min, justifyContent: 'center', marginLeft: space.xs }} accessibilityRole="adjustable" accessibilityLabel="Seek"
              onLayout={(e) => setSeekW(Math.max(1, e.nativeEvent.layout.width))}
              onPress={(e) => { const x = e.nativeEvent.locationX; if (Number.isFinite(x)) setT(Math.max(0, Math.min(total, (x / seekW) * total))); }}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: darkSurface.seekTrack }}>
                <View style={{ width: `${(t / total) * 100}%`, height: 4, borderRadius: 2, backgroundColor: darkSurface.seekFill }} />
              </View>
            </Pressable>
            <PressableScale onPress={() => setMuted((m) => !m)} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'} style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={muted ? 'volume-off' : 'volume-high'} size={24} color={darkSurface.fg} />
            </PressableScale>
          </View>
        )}
        <View style={{ marginTop: space.xs, backgroundColor: darkSurface.bar, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
          paddingHorizontal: space.sm, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.sm) }}>
          {actions}
        </View>
      </View>
    </View>
  );
}
