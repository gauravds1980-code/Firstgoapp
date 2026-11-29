import React from 'react';
import { Image, View } from 'react-native';
import Animated, { FadeIn, SlideInLeft, SlideInRight } from 'react-native-reanimated';
import { Icon } from '../ui';
import { BrandLockup, FrameText, OemPlate } from './BrandLockup';
import { VISUAL_ICON } from './VisualPicker';
import { vehicleImage } from './vehicleImages';
import { creativeFrameTone as F } from '../../theme/library';
import { inr } from '../../utils/finance';
import {
  badgeValueText, dealerOfferLine, disclosureText, emiFor, shortModel, type Badge, type CreativeDealer, type Mood, type ShownVehicle, type VehicleModel, type VisualId,
} from '../../services/creatives';

export type Scene = 'intro' | 'v1' | 'v2' | 'both' | 'end' | 'banner';
export interface FrameProps {
  width: number; scene: Scene; dealer: Pick<CreativeDealer, 'name' | 'place' | 'localName' | 'phones' | 'logo'>; oem: string | null;
  vehicles: { model: VehicleModel; scheme?: ShownVehicle['scheme'] }[]; showEmi: boolean;
  headline: string; offerLine: string; subText: string; visualId: VisualId; badges?: Badge[]; offerEnds?: string;
  mood: Mood; background?: 'BG-CREAM' | 'BG-YELLOW'; foreground?: 'FG-NONE' | 'FG-BURST' | 'FG-COIN'; showSafeZone?: boolean; caption?: string;
}

/** Scenes in order for a video (the Both scene is skipped with one vehicle). 20 s: 0–2.5 / 2.5–7.5 / 7.5–12.5 / 12.5–16 / 16–20. */
export const VIDEO_SCENES: { id: Scene; label: string; from: number; to: number }[] = [
  { id: 'intro', label: 'Intro', from: 0, to: 2.5 }, { id: 'v1', label: 'Vehicle 1', from: 2.5, to: 7.5 }, { id: 'v2', label: 'Vehicle 2', from: 7.5, to: 12.5 },
  { id: 'both', label: 'Both', from: 12.5, to: 16 }, { id: 'end', label: 'End', from: 16, to: 20 },
];
export const scenesFor = (n: number) => (n > 1 ? VIDEO_SCENES : VIDEO_SCENES.filter((s) => s.id !== 'v2' && s.id !== 'both').map((s) => (s.id === 'v1' ? { ...s, to: 12.5 } : s.id === 'end' ? { ...s, from: 12.5 } : s)));
export const sceneAt = (t: number, n: number): Scene => (scenesFor(n).find((s) => t >= s.from && t < s.to) ?? scenesFor(n)[scenesFor(n).length - 1]!).id;

function Plate({ v, u, w, showEmi, enter }: { v: FrameProps['vehicles'][number]; u: number; w: number; showEmi: boolean; enter?: 'left' | 'right' }) {
  const src = vehicleImage(v.model.image?.key);
  const emi = showEmi && v.scheme ? emiFor(v.model, v.scheme) : null;
  const body = (
    <View style={{ width: w, alignItems: 'center', gap: 3 * u }}>
      <View style={{ width: w, height: w * 0.62, backgroundColor: F.plate, borderRadius: 6 * u, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {src ? <Image source={src} resizeMode="contain" style={{ width: '94%', height: '94%' }} accessibilityIgnoresInvertColors /> : <Icon name="image-off-outline" size={20 * u} color={F.plateInk} />}
      </View>
      <FrameText size={10 * u} color={F.ink} weight="extrabold" align="center" lines={1}>{v.model.name}</FrameText>
      {emi ? (
        <View style={{ backgroundColor: F.badgeBg, borderRadius: 5 * u, borderWidth: 1.5 * u, borderColor: F.footer, paddingHorizontal: 6 * u, paddingVertical: 2 * u, alignItems: 'center' }}>
          <FrameText size={6.5 * u} color={F.badgeLabel} weight="semibold">EMI from</FrameText>
          <FrameText size={14 * u} color={F.badgeInk} weight="extrabold" style={{ fontVariant: ['tabular-nums'] }}>{inr(emi)}</FrameText>
          <FrameText size={6 * u} color={F.badgeLabel} weight="medium">{v.scheme!.tenure} months</FrameText>
        </View>
      ) : null}
    </View>
  );
  if (!enter) return body;
  return <Animated.View entering={(enter === 'left' ? SlideInLeft : SlideInRight).duration(520)}>{body}</Animated.View>;
}

function VisualBadge({ id, u, fg }: { id: VisualId; u: number; fg: FrameProps['foreground'] }) {
  if (id === 'VIS-NONE') return null;
  const size = 34 * u;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: fg === 'FG-COIN' ? F.coin : F.burst, borderWidth: 2 * u, borderColor: F.footer, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={VISUAL_ICON[id]} size={18 * u} color={F.ink} />
    </View>
  );
}

function BadgeRow({ badges, u }: { badges: Badge[]; u: number }) {
  if (!badges.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 * u }}>
      {badges.map((b) => (
        <View key={b.label} style={{ backgroundColor: F.footer, borderRadius: 5 * u, paddingHorizontal: 6 * u, paddingVertical: 3 * u, alignItems: 'center' }}>
          <FrameText size={6.5 * u} color={F.footerInk} weight="semibold">{b.label.toUpperCase()}</FrameText>
          <FrameText size={12 * u} color={F.footerInk} weight="extrabold">{badgeValueText(b)}{b.kind === 'inr' ? '*' : ''}</FrameText>
        </View>
      ))}
    </View>
  );
}

/**
 * The creative template drawing (ST-RAW, LZ-DEALER-POST): cream or yellow ground; top band with the dealer chip and the
 * OEM mark on a white plate; headline; official vehicle plates with each model's EMI; the approved visual; rupee badges;
 * the offer line with "Dealer offer. T&C apply." and the date; the scarlet dealer footer; the black T&C strip with the
 * bank text. Locked layers are drawn last. Used for the in-app preview, the "video" scenes and the banner (4:5).
 * Demo: the real render runs on the server (Remotion); this is the same layout drawn on the phone.
 */
export function CreativeFrame(p: FrameProps) {
  const isBanner = p.scene === 'banner';
  const h = isBanner ? p.width * 1.25 : p.width * (16 / 9);
  const u = p.width / 360 * (isBanner ? 1 : 1.05);
  const pad = p.width * 0.05; // 5% safe zone
  const ground = F.ground[p.background ?? 'BG-CREAM'];
  const accent = F.accent[p.mood.palette];
  const onAccent = F.inkOnMood[p.mood.palette];
  const shown = p.vehicles.filter((v) => v.scheme).map((v) => ({ model: v.model, scheme: v.scheme! }));
  const sceneVehicles = p.scene === 'v1' ? p.vehicles.slice(0, 1) : p.scene === 'v2' ? p.vehicles.slice(1, 2) : p.vehicles;
  const sceneShown = shown.filter((s) => sceneVehicles.some((v) => v.model.modelId === s.model.modelId));
  const disc = disclosureText(p.scene === 'v1' || p.scene === 'v2' ? sceneShown : shown, p.showEmi && shown.length > 0);
  const single = p.scene === 'v1' || p.scene === 'v2' || p.vehicles.length === 1;
  const plateW = single ? p.width * 0.62 : (p.width - pad * 2 - 40 * u) / 2;
  const offerLabel = p.offerLine ? dealerOfferLine(p.offerEnds) : null;

  const topBand = (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 * u }}>
      <View style={{ backgroundColor: F.footer, borderRadius: 4 * u, paddingHorizontal: 6 * u, paddingVertical: 3 * u, flexShrink: 1 }}>
        <FrameText size={8.5 * u} color={F.footerInk} weight="extrabold" lines={1}>{p.dealer.name ?? ''}</FrameText>
      </View>
      {p.oem ? <OemPlate name={p.oem} u={u} /> : null}
    </View>
  );
  const offerBlock = p.offerLine ? (
    <View style={{ alignItems: 'center', gap: 2 * u }}>
      <View style={{ backgroundColor: accent, borderRadius: 999, paddingHorizontal: 10 * u, paddingVertical: 4 * u }}>
        <FrameText size={11 * u} color={onAccent} weight="extrabold" align="center" lines={2}>{p.offerLine}</FrameText>
      </View>
      <FrameText size={7 * u} color={F.ink} weight="semibold" align="center">{offerLabel}</FrameText>
    </View>
  ) : null;
  const vehiclesRow = (enter: boolean) => (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 6 * u }}>
      {sceneVehicles.map((v, i) => (
        <React.Fragment key={v.model.modelId}>
          {i === 1 && !single ? <View style={{ alignSelf: 'center' }}><VisualBadge id={p.visualId} u={u} fg={p.foreground} /></View> : null}
          <Plate v={v} u={u} w={plateW} showEmi={p.showEmi} enter={enter ? (p.scene === 'v2' || i === 1 ? 'right' : 'left') : undefined} />
        </React.Fragment>
      ))}
      {single && p.scene !== 'v1' && p.scene !== 'v2' ? <VisualBadge id={p.visualId} u={u} fg={p.foreground} /> : null}
    </View>
  );
  const tcBar = (
    <View style={{ backgroundColor: F.tcBar, paddingHorizontal: pad, paddingVertical: 4 * u }}>
      <FrameText size={(isBanner ? 6 : 5.6) * u} color={F.tcInk} weight="regular">{disc}</FrameText>
    </View>
  );

  let middle: React.ReactNode;
  if (p.scene === 'intro') {
    middle = <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1, justifyContent: 'center' }}><BrandLockup dealer={p.dealer} oem={p.oem} variant="intro" u={u} /></Animated.View>;
  } else if (p.scene === 'end') {
    middle = (
      <View style={{ flex: 1, justifyContent: 'space-evenly', gap: 6 * u }}>
        {topBand}
        <FrameText size={18 * u} color={F.ink} weight="extrabold" align="center" lines={3}>{p.headline}</FrameText>
        {vehiclesRow(false)}
        {offerBlock}
      </View>
    );
  } else {
    middle = (
      <View style={{ flex: 1, justifyContent: 'space-evenly', gap: 6 * u }}>
        {topBand}
        <FrameText size={(isBanner ? 20 : 21) * u} color={F.ink} weight="extrabold" align="center" lines={3}>{p.headline}</FrameText>
        {vehiclesRow(!isBanner)}
        {p.scene === 'both' || isBanner ? <BadgeRow badges={p.badges ?? []} u={u} /> : null}
        {p.scene === 'both' || isBanner ? offerBlock : null}
        {(p.scene === 'both' || isBanner) && p.subText ? <FrameText size={10 * u} color={F.ink} weight="semibold" align="center" lines={2}>{p.subText}</FrameText> : null}
      </View>
    );
  }
  return (
    <View accessibilityLabel={p.caption ?? `Creative preview: ${p.headline}. ${p.dealer.name ?? ''}. ${p.vehicles.map((v) => shortModel(v.model)).join(' and ')}`}
      style={{ width: p.width, height: h, backgroundColor: ground, borderRadius: 8, overflow: 'hidden' }}>
      <View style={{ flex: 1, paddingHorizontal: pad, paddingTop: pad, paddingBottom: 6 * u }}>{middle}</View>
      {/* Locked layers, drawn last: dealer footer (lower-third / end card / banner block) and the bank text. */}
      {p.scene !== 'intro' ? <BrandLockup dealer={p.dealer} oem={p.scene === 'end' ? p.oem : null} variant={p.scene === 'end' ? 'endCard' : 'footer'} u={u} /> : null}
      {p.scene !== 'intro' ? tcBar : <View style={{ height: 4 * u, backgroundColor: F.footer }} />}
      {p.showSafeZone ? <View pointerEvents="none" style={{ position: 'absolute', left: pad, top: pad, right: pad, bottom: pad, borderWidth: 1, borderStyle: 'dashed', borderColor: F.safeZone }} /> : null}
    </View>
  );
}
