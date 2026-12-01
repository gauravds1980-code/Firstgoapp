import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Text, View, type TextStyle } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView, type VideoSource } from 'expo-video';
import { Icon } from '../ui';
import { fontFamily } from '../../theme/tokens';
import {
  HERO_LAYOUT, HERO_RIDE_SEC, HERO_SCRIPT_LINE, HERO_TICKER_EM, heroEndCardKind, heroFitScript, heroHeaderFit, heroPhaseAt, heroRideTime,
  heroRideWebUri, heroShowPoster, type FracBox, type HeroAspect, type HeroCopy,
} from '../../services/heroDeliveryTemplate';
import { HERO_RIDE_ASSETS } from './heroRideAssets';

/** Hero v5 brand colours (already used by the chrome PNG). */
const HERO = { cream: '#FDF4EF', red: '#D61C28', redBright: '#E31C23', redDeep: '#B3121C', navy: '#1E2F5C', gold: '#F6C85A', ticker: '#121212', white: '#FFFFFF', ink: '#121212' } as const;

/** Small PNGs: fine in the shared bundle (the MP4s are not: see heroRideAssets.*.ts). */
const CHROME: Record<HeroAspect, number> = {
  '4x5': require('../../../assets/delivery/hero-chrome-4x5.png'),
  '9x16': require('../../../assets/delivery/hero-chrome-9x16.png'),
};
/** Ride-window posters (~100 KB JPEGs, the ride at 3.2 s): shown until the clip paints its first frame. Offline on both platforms. */
const POSTER: Record<HeroAspect, number> = {
  '4x5': require('../../../assets/delivery/hero-v5-poster-4x5.jpg'),
  '9x16': require('../../../assets/delivery/hero-v5-poster-9x16.jpg'),
};

const SCRIPT_FONT = Platform.select({ ios: 'Snell Roundhand', android: 'cursive', default: '"Brush Script MT", "Segoe Script", "Snell Roundhand", cursive' });

/** Font size that keeps `text` on one line inside `boxW` (Inter bold ≈ 0.6 em per character; RN web has no auto-fit). */
const fit = (text: string, boxW: number, max: number, em = 0.6) => Math.max(4, Math.min(max, boxW / Math.max(1, text.length * em)));

const T = (style: TextStyle, children: React.ReactNode, lines = 1) => (
  <Text allowFontScaling={false} numberOfLines={lines} style={style}>{children}</Text>
);

/** The props the Hero template needs on top of the class C CreativeProps (see creativePropsFor). */
export interface HeroFrameProps {
  hero: HeroCopy;
  photoUri?: string;
  consentActive?: boolean;
}

/** The ride clip in the window, slaved to the player clock `t` (play / pause / seek / mute follow the player). */
function HeroRide({ aspect, t, playing, muted }: { aspect: HeroAspect; t: number; playing: boolean; muted: boolean }) {
  const source = useMemo<VideoSource>(() => {
    const assetId = HERO_RIDE_ASSETS[aspect];
    return assetId != null ? { assetId } : { uri: heroRideWebUri(aspect) };
  }, [aspect]);
  const player = useVideoPlayer(source, (p) => { p.loop = false; p.muted = true; });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  // Poster until a frame is on screen: onFirstFrameRender (native + web), or ~0.7 s of playback as a fallback so the
  // poster can never stick over a playing ride. `started` = played at least once (paused at t = 0 before: poster).
  const [frameReady, setFrameReady] = useState(false);
  const [started, setStarted] = useState(false);
  useEffect(() => { setFrameReady(false); setStarted(false); }, [player]);
  useEffect(() => {
    if (!isPlaying) return;
    setStarted(true);
    const id = setTimeout(() => setFrameReady(true), 700);
    return () => clearTimeout(id);
  }, [isPlaying]);
  useEffect(() => { try { player.muted = muted; } catch { /* released */ } }, [player, muted]);
  useEffect(() => {
    const rt = heroRideTime(t);
    const run = playing && t < HERO_RIDE_SEC;
    try {
      // Playing: correct drift only (the clock ticks in 0.25 s steps). Paused / seeking: land on the exact frame.
      if (Math.abs(player.currentTime - rt) > (run ? 0.6 : 0.05)) player.currentTime = rt;
      if (run && !player.playing) player.play();
      else if (!run && player.playing) player.pause();
    } catch { /* player released while unmounting */ }
  }, [player, t, playing, status]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
      <VideoView player={player} nativeControls={false} contentFit="cover" allowsPictureInPicture={false} fullscreenOptions={{ enable: false }}
        onFirstFrameRender={() => setFrameReady(true)} accessibilityLabel="Hero delivery ride" style={{ width: '100%', height: '100%' }} />
      {heroShowPoster({ t, frameReady, started }) ? (
        <Image source={POSTER[aspect]} resizeMode="cover" accessibilityIgnoresInvertColors
          style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />
      ) : null}
    </View>
  );
}

/** Ticker too long even at its minimum size: scroll it right-to-left in a loop (two copies, seamless). */
function Marquee({ text, size, gap }: { text: string; size: number; gap: number }) {
  const w = Math.ceil(text.length * size * HERO_TICKER_EM) + gap; // conservative width + gap: one copy's stride
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    x.setValue(0);
    const loop = Animated.loop(Animated.timing(x, { toValue: -w, duration: (w / Math.max(1, size)) * 160, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [x, w, size]);
  const copy = (key: string) => (
    <Text key={key} allowFontScaling={false} numberOfLines={1}
      style={{ width: w, paddingRight: gap, color: HERO.white, fontFamily: fontFamily.bold, fontSize: size, lineHeight: size * 1.25 }}>{text}</Text>
  );
  return (
    <View style={{ alignSelf: 'stretch', overflow: 'hidden' }}>
      <Animated.View style={{ flexDirection: 'row', width: w * 2, transform: [{ translateX: x }] }}>{copy('a')}{copy('b')}</Animated.View>
    </View>
  );
}

/** Red opening bar with a gold left edge and white bold text (the Remotion look), in window coordinates. */
function OpeningBar({ box, winW, winH, text }: { box: FracBox; winW: number; winH: number; text: string }) {
  const h = box.h * winH;
  const size = h * 0.56;
  return (
    <View style={{ position: 'absolute', left: box.x * winW, top: box.y * winH, minWidth: box.w * winW, maxWidth: winW * 0.92, height: h, backgroundColor: HERO.red,
      borderLeftWidth: Math.max(2, h * 0.1), borderLeftColor: HERO.gold, justifyContent: 'center', paddingHorizontal: h * 0.22 }}>
      {T({ color: HERO.white, fontFamily: fontFamily.bold, fontSize: size, lineHeight: size * 1.2 }, text)}
    </View>
  );
}

/** "WELCOME TO THE / HERO FAMILY" plate (end card). */
function FamilyPlate({ k, w }: { k: number; w: number }) {
  return (
    <View style={{ width: w, backgroundColor: HERO.cream, borderRadius: 10 * k, paddingVertical: 10 * k, alignItems: 'center' }}>
      {T({ color: HERO.red, fontFamily: fontFamily.semibold, fontSize: 18 * k, letterSpacing: 5 * k }, 'WELCOME TO THE')}
      <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: fontFamily.extrabold, fontSize: 54 * k, lineHeight: 62 * k }}>
        <Text style={{ color: HERO.red }}>HERO </Text><Text style={{ color: HERO.ink }}>FAMILY</Text>
      </Text>
    </View>
  );
}

/**
 * hero-template-153: the Hero v5 delivery video, drawn from the clock `t` (seconds, 0–14.5). Cream ground, the ride clip
 * in layout.win (cover, clipped to the rounded hole), the chrome PNG on top, then the dynamic lines over the cleared
 * chrome regions: script line, black ticker, dealer red block, gold phone pill. Opening line over the window from
 * 0.45 s (swap at 2.3 s, gone at 4.2 s). From 11.6 s the end card covers the window: the framed live photo with
 * "Congratulations {name}." only with active consent and a live photo, else the "Happy riding" card alone.
 * The ride has no rear-view mirror shot (photo-remove-154) and the rider shows no face; no photo is ever baked into the ride. No loan details anywhere.
 */
export function HeroDeliveryFrame({ width, aspect, t, playing = false, muted = true, p, rounded = true }: {
  width: number; aspect: '9:16' | '4:5'; t: number; playing?: boolean; muted?: boolean; p: HeroFrameProps; rounded?: boolean;
}) {
  const key: HeroAspect = aspect === '9:16' ? '9x16' : '4x5';
  const L = HERO_LAYOUT[key];
  const W = width;
  const H = width * L.aspect;
  const k = W / 1080; // layout px → dp
  const box = (b: FracBox) => ({ position: 'absolute' as const, left: b.x * W, top: b.y * H, width: b.w * W, height: b.h * H });
  const winW = L.win.w * W;
  const winH = L.win.h * H;
  const phase = heroPhaseAt(t);
  const c = p.hero;
  const endKind = heroEndCardKind({ consentActive: !!p.consentActive, photoUri: p.photoUri });

  const tickerBox = box(L.ticker);
  const scriptBox = box(L.script);
  // Whole text, never ellipsized: the script shrinks / wraps to two lines, the ticker shrinks then scrolls.
  const { script: scriptFit, ticker: tickerFit } = heroHeaderFit(c, W, key);
  const dealerBox = box(L.dealerRed);
  const pillBox = box(L.phonePill);

  return (
    <View accessibilityLabel={`Hero delivery video. ${c.script} ${c.ticker}. ${c.dealerName}, ${c.dealerPlace}.`}
      style={{ width: W, height: H, backgroundColor: HERO.cream, borderRadius: rounded ? 12 : 0, overflow: 'hidden' }}>
      {/* The ride, under the chrome (the chrome's window is transparent). */}
      <View style={{ ...box(L.win), overflow: 'hidden', borderRadius: 16 * k, backgroundColor: '#000' }}>
        {W > 0 ? <HeroRide aspect={key} t={t} playing={playing} muted={muted} /> : null}
        {phase.opening && !phase.ended ? (
          <>
            {(phase.opening === 'A' ? L.openingBars.phaseA : L.openingBars.phaseB).map((b, i) => (
              <OpeningBar key={`${phase.opening}${i}`} box={b} winW={winW} winH={winH} text={(phase.opening === 'A' ? c.openingA : c.openingB)[i]!} />
            ))}
          </>
        ) : null}
      </View>
      <Image source={CHROME[key]} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} accessibilityIgnoresInvertColors />

      {/* Header script line ("WELCOME TO THE HERO FAMILY" and the Hero marks are in the chrome). */}
      <View style={{ ...scriptBox, alignItems: 'center', justifyContent: 'center' }}>
        {scriptFit.lines.map((line, i) => (
          <React.Fragment key={i}>{T({ color: HERO.redDeep, fontFamily: SCRIPT_FONT, fontStyle: 'italic', fontSize: scriptFit.size, lineHeight: scriptFit.size * HERO_SCRIPT_LINE, textAlign: 'center' }, line)}</React.Fragment>
        ))}
      </View>
      {/* Black ticker. */}
      <View style={{ ...tickerBox, backgroundColor: HERO.ticker, borderRadius: 6 * k, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 * k, overflow: 'hidden' }}>
        {tickerFit.scroll
          ? <Marquee text={c.ticker} size={tickerFit.size} gap={60 * k} />
          : T({ color: HERO.white, fontFamily: fontFamily.bold, fontSize: tickerFit.size, lineHeight: tickerFit.size * 1.25 }, c.ticker)}
      </View>
      {/* Dealer red block: name + place. */}
      <View style={{ ...dealerBox, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 * k, gap: 6 * k }}>
        {T({ color: HERO.white, fontFamily: fontFamily.bold, fontSize: fit(c.dealerName, dealerBox.width - 40 * k, 44 * k, 0.62), textAlign: 'center' }, c.dealerName)}
        {c.dealerPlace ? T({ color: HERO.white, fontFamily: fontFamily.semibold, fontSize: fit(c.dealerPlace, dealerBox.width - 40 * k, 20 * k, 0.62), textAlign: 'center', letterSpacing: 0.5 * k }, c.dealerPlace) : null}
      </View>
      {/* Gold phone pill (the pill shape is in the chrome). */}
      {c.phone ? (
        <View style={{ ...pillBox, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 * k }}>
          <Icon name="phone" size={24 * k} color={HERO.navy} />
          {T({ color: HERO.navy, fontFamily: fontFamily.extrabold, fontSize: fit(c.phone, pillBox.width - 50 * k, 28 * k, 0.62) }, c.phone)}
        </View>
      ) : null}

      {phase.ended ? <EndCard L={L} W={W} H={H} k={k} kind={endKind} c={c} photoUri={p.photoUri} aspect={key} /> : null}
    </View>
  );
}

/** End card (11.6–14.5 s), over the window region; mirrors the original v5 end layout. */
function EndCard({ L, W, H, k, kind, c, photoUri, aspect }: { L: (typeof HERO_LAYOUT)[HeroAspect]; W: number; H: number; k: number; kind: 'photo' | 'card'; c: HeroCopy; photoUri?: string; aspect: HeroAspect }) {
  const win = { left: L.win.x * W, top: L.win.y * H, width: L.win.w * W, height: L.win.h * H };
  type Box = { left: number; top: number; width: number; height: number };
  /** Red "Happy riding" card; `compact` = the short 9:16 strip under the photo. */
  const red = (b: Box, compact: boolean) => {
    const happy = heroFitScript(c.happyRiding, b.width - 44 * k, (compact ? 60 : 72) * k, { maxLines: compact ? 1 : 2 });
    return (
    <View style={{ position: 'absolute', ...b, backgroundColor: HERO.redBright, borderRadius: 14 * k, borderWidth: 3 * k, borderColor: HERO.gold, padding: 22 * k, alignItems: 'center', justifyContent: 'center', gap: (compact ? 10 : 18) * k }}>
      {happy.lines.map((line, i) => (
        <React.Fragment key={i}>{T({ color: HERO.cream, fontFamily: SCRIPT_FONT, fontStyle: 'italic', fontSize: happy.size, textAlign: 'center', lineHeight: happy.size * HERO_SCRIPT_LINE }, line)}</React.Fragment>
      ))}
      <FamilyPlate k={k * (compact ? 0.8 : 0.85)} w={b.width * (compact ? 0.62 : 0.86)} />
      {!compact ? T({ color: HERO.gold, fontSize: 26 * k, letterSpacing: 6 * k }, '✦ ✦ ✦ ✦ ✦') : null}
      {!compact ? T({ color: HERO.white, fontFamily: fontFamily.semibold, fontSize: 26 * k, textAlign: 'center' }, c.homeLine) : null}
      {kind === 'card' ? T({ color: HERO.white, fontFamily: fontFamily.bold, fontSize: 28 * k, textAlign: 'center' }, c.congratulations) : null}
      {T({ color: HERO.white, fontFamily: fontFamily.semibold, fontSize: fit(c.endPlace, b.width - 44 * k, 24 * k, 0.6), textAlign: 'center' }, c.endPlace)}
    </View>
    );
  };
  const photoCard = (style: Box) => (
    <View style={{ position: 'absolute', ...style, backgroundColor: HERO.white, borderRadius: 14 * k, borderWidth: 3 * k, borderColor: HERO.red, padding: 8 * k, overflow: 'hidden' }}>
      <Image source={{ uri: photoUri }} resizeMode="cover" accessibilityLabel="Customer's live delivery photo" style={{ flex: 1, borderRadius: 8 * k }} />
      <View style={{ paddingTop: 8 * k, alignItems: 'center' }}>
        {T({ color: HERO.ink, fontFamily: fontFamily.bold, fontSize: fit(c.congratulations, style.width - 24 * k, 30 * k, 0.6) }, c.congratulations)}
      </View>
    </View>
  );
  const ecb = { left: L.endCardBox.x * W, top: L.endCardBox.y * H, width: L.endCardBox.w * W, height: L.endCardBox.h * H };
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }}>
      {/* Cream cover over the ride window (the ride is over). */}
      <View style={{ position: 'absolute', left: win.left - 4 * k, top: win.top - 4 * k, width: win.width + 8 * k, height: win.height + 8 * k, backgroundColor: HERO.cream, borderRadius: 16 * k }} />
      {kind === 'card'
        ? red({ left: win.left + 40 * k, top: win.top + win.height * 0.12, width: win.width - 80 * k, height: win.height * 0.76 }, false)
        : aspect === '4x5' ? (
          <>
            {photoCard({ left: win.left, top: win.top - 10 * k, width: ecb.left - win.left - 24 * k, height: win.height + 20 * k })}
            {red(ecb, false)}
          </>
        ) : (
          <>
            {photoCard({ left: win.left + win.width * 0.08, top: win.top, width: win.width * 0.84, height: ecb.top - win.top - 16 * k })}
            {red(ecb, true)}
          </>
        )}
    </View>
  );
}
