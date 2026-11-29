import React from 'react';
import { Image, View } from 'react-native';
import { Text } from '../ui';
import { vehicleImage } from './vehicleImages';
import { libraryImageKey } from '../../services/festiveLibrary';
import { wellGlyph } from '../../theme/contrast';
import { colors, creative, fontFamily, radius, space } from '../../theme/tokens';

/** Background slot → creative palette token (`BG-MAROON` is the library primary maroon, Gudi Padwa greeting only). */
export const BG_COLOR: Record<string, string> = { 'BG-CREAM': creative.cream, 'BG-YELLOW': creative.yellow, 'BG-DUSK': creative.dusk, 'BG-MAROON': colors.primary };

/**
 * Design library §7 "creative template contract": the on-phone preview of one template drawn from its props, in the
 * creative palette (never the app chrome). Layout skeleton `LZ-DEALER-POST`: OEM mark on a white plate in the top-right
 * corner and the dealer chip, the headline (greeting) and the dealer's message, both hero models side by side on one
 * baseline (EMI badge under each when an offer is on), the scarlet dealer footer (BrandLockup `footer`: name, local
 * name, place, phone) and the ink bank-line strip (DisclosureStrip text). `showMargin` draws the 5% safe zone.
 * The locked layers are drawn last and cannot be covered.
 */
export function CreativePreview({ format, bg, headline, message, vehicles, dealer, oem, bankText, dealerOffer, showMargin, width = 150 }: {
  format: 'video' | 'banner'; bg: string; headline: string; message?: string;
  vehicles: readonly { modelId: string; name: string; imageAssetId: string | null; emi?: string }[];
  dealer: { name: string; place?: string; localName?: string; phone?: string }; oem: string; bankText: string; dealerOffer?: string;
  showMargin?: boolean; width?: number;
}) {
  const ground = BG_COLOR[bg] ?? creative.cream;
  const ink = wellGlyph(ground);
  const h = format === 'video' ? (width * 16) / 9 : (width * 5) / 4;
  const pad = Math.round(width * 0.05);
  const s = width / 150; // type scale against the 150 dp design width
  return (
    <View accessible accessibilityLabel={`${format === 'video' ? 'Video' : 'Banner'} preview. ${headline}. ${message ?? ''}. ${vehicles.map((v) => v.name).join(' and ')}. ${dealer.name}. ${oem}. Locked bank text.`}
      style={{ width, height: h, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: ground, borderWidth: 1, borderColor: colors.border }}>
      <View style={{ flex: 1, padding: pad, gap: 3 * s }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ backgroundColor: creative.scarlet, borderRadius: 3, paddingHorizontal: 4 * s, paddingVertical: 1 }}>
            <Text style={{ fontSize: Math.round(7 * s), lineHeight: Math.round(9 * s), fontFamily: fontFamily.bold }} color={colors.textInverse} numberOfLines={1}>{dealer.name || '—'}</Text>
          </View>
          <View style={{ backgroundColor: colors.surface, borderRadius: 3, paddingHorizontal: 4 * s, paddingVertical: 1 }}>
            <Text style={{ fontSize: Math.round(7 * s), lineHeight: Math.round(9 * s), fontFamily: fontFamily.extrabold }} color={creative.ink}>{oem.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={{ fontSize: Math.round(14 * s), lineHeight: Math.round(18 * s), fontFamily: fontFamily.extrabold, textAlign: 'center' }} color={ink} numberOfLines={2}>{headline}</Text>
        {message ? <Text style={{ fontSize: 7 * s, lineHeight: 9 * s, textAlign: 'center' }} color={ink} numberOfLines={2}>{message}</Text> : null}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4 * s }}>
          {vehicles.map((v) => {
            const src = vehicleImage(libraryImageKey(v.imageAssetId));
            return (
              <View key={v.modelId} style={{ flex: 1, maxWidth: vehicles.length === 1 ? '70%' : undefined, alignItems: 'center', gap: 1 }}>
                {src ? <Image source={src} resizeMode="contain" style={{ width: '100%', height: (format === 'video' ? 60 : 44) * s }} /> : null}
                <Text style={{ fontSize: Math.round(6.5 * s), lineHeight: Math.round(8 * s), fontFamily: fontFamily.bold }} color={ink} numberOfLines={1}>{v.name}</Text>
                {v.emi ? (
                  <View style={{ backgroundColor: creative.scarlet, borderRadius: 3, paddingHorizontal: 3 * s }}>
                    <Text style={{ fontSize: Math.round(6 * s), lineHeight: Math.round(8 * s), fontFamily: fontFamily.extrabold }} color={colors.textInverse} numberOfLines={1}>{v.emi}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>
      {/* Locked layers, drawn last: dealer footer, then the bank line on the ink strip. */}
      <View style={{ backgroundColor: creative.scarlet, paddingHorizontal: pad, paddingVertical: 2 * s }}>
        {dealer.localName ? <Text style={{ fontSize: 7 * s, lineHeight: 9 * s }} color={creative.cream} numberOfLines={1}>{dealer.localName}</Text> : null}
        <Text style={{ fontSize: Math.round(9 * s), lineHeight: Math.round(11 * s), fontFamily: fontFamily.extrabold }} color={colors.textInverse} numberOfLines={2}>{dealer.name}</Text>
        <Text style={{ fontSize: 6 * s, lineHeight: 8 * s }} color={colors.textInverse} numberOfLines={1}>{[dealer.place, dealer.phone].filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={{ backgroundColor: creative.ink, paddingHorizontal: pad, paddingVertical: 2 * s }}>
        <Text style={{ fontSize: 4.5 * s, lineHeight: 6 * s }} color={colors.textInverse} numberOfLines={4}>{dealerOffer ? `${dealerOffer} ` : ''}{bankText}</Text>
      </View>
      {showMargin ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: pad, top: pad, right: pad, bottom: pad, borderWidth: 1, borderStyle: 'dashed', borderColor: creative.gold }} />
      ) : null}
    </View>
  );
}
