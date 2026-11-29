import React from 'react';
import { Image, Linking, View } from 'react-native';
import { Icon, Pill, PressableScale, Text, type IconName } from '../ui';
import { ZippyAvoid } from '../assistant/zippyAvoid';
import { vehicleImage } from './vehicleImages';
import { creativeFrameTone, creativeTone, VIDEO_STATUS_LABEL, videoBlockedReason, videoStatusTone, type VideoBlockedReason, type VideoStatus } from '../../theme/library';
import { colors, radius, space, touch } from '../../theme/tokens';
import { FORMAT_LABEL, fmtDay, KIND_LABEL, modelById, type Creative } from '../../services/creatives';

const FORMAT_ICON: Record<Creative['format'], IconName> = { video: 'play-circle', banner: 'image', print: 'printer' };
/** Box ratio per format: video 9:16, banner 4:5, print 1:√2 — centred in the 54 × 96 box. */
const THUMB: Record<Creative['format'], [number, number]> = { video: [54, 96], banner: [54, 68], print: [54, 76] };

/**
 * Design library §7 CreativeCard (`row`): thumbnail in the creative's own ratio with a format glyph, title, kind · date,
 * the status pill (videoStatusTone) plus one optional pill, the Blocked reason from the closed list, "View on Instagram"
 * for posted rows, trailing chevron. A short list the dealer acts on, never a feed.
 */
export function CreativeCard({ c, status, reason, extraPill, onPress, last }: {
  c: Creative; status: VideoStatus; reason?: VideoBlockedReason; extraPill?: { label: string; tone: 'warning' | 'neutral' } | null; onPress: () => void; last?: boolean;
}) {
  const [w, h] = THUMB[c.format];
  const m = modelById(c.vehicles[0] ?? '');
  const src = vehicleImage(m?.image?.key);
  const sub = `${KIND_LABEL[c.kind]} ${FORMAT_LABEL[c.format].toLowerCase()}${c.printSize ? ` · ${c.printSize === '18x24' ? '18 × 24 in' : c.printSize}` : ''} · ${fmtDay(c.createdOn)}`;
  return (
    <PressableScale onPress={onPress} accessibilityRole="button"
      accessibilityLabel={`${c.title}. ${sub}. ${VIDEO_STATUS_LABEL[status]}${reason ? `, ${videoBlockedReason[reason]}` : ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, minHeight: touch.min, ...(last ? {} : { borderBottomWidth: 1, borderBottomColor: colors.border }) }}>
      <View style={{ width: 54, height: 96, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: w, height: h, borderRadius: radius.sm, backgroundColor: creativeFrameTone.ground['BG-CREAM'], overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}>
          {src ? <Image source={src} resizeMode="contain" style={{ width: '92%', height: '50%' }} accessibilityIgnoresInvertColors /> : null}
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 8, backgroundColor: creativeFrameTone.footer }} />
          <View style={{ position: 'absolute', top: 2, right: 2, backgroundColor: colors.surface, borderRadius: 8 }}><Icon name={FORMAT_ICON[c.format]} size={14} color={colors.text} /></View>
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={2}>{c.title}</Text>
        <Text variant="caption" color={colors.textSecondary}>{sub}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xxs, marginTop: 2 }}>
          <Pill label={VIDEO_STATUS_LABEL[status]} tone={videoStatusTone[status]} />
          {c.format === 'print' && c.printFile ? <Pill label={c.printFile === 'pdf' ? 'PDF/X-4' : 'JPEG'} tone="neutral" /> : null}
          {extraPill ? <Pill label={extraPill.label} tone={extraPill.tone} /> : null}
        </View>
        {status === 'blocked' && reason ? <Text variant="caption" color={colors.textSecondary}>{videoBlockedReason[reason]}</Text> : null}
        {status === 'posted' && c.postedUrl ? (
          <PressableScale onPress={() => Linking.openURL(c.postedUrl!)} accessibilityRole="link" style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
            <Text variant="label" color={creativeTone.link}>View on Instagram</Text>
          </PressableScale>
        ) : null}
      </View>
      <ZippyAvoid><Icon name="chevron-right" size={22} color={colors.textSecondary} /></ZippyAvoid>
    </PressableScale>
  );
}
