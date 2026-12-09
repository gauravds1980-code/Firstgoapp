import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import { colors, fontFamily, fontScaleCap, radius, space } from '../theme/tokens';
import { oemMarkFor, type OemLogoKey } from '../config/oemBrand';
import { FrostSurface } from './Glass';
import { Text } from './ui';

/** Real logo files, byte copies (see config/oemBrand.ts). Never tinted: `tintColor` is not used. */
const LOGO_SRC: Readonly<Record<OemLogoKey, number>> = {
  honda: require('../../assets/oem/honda-emb-red.png'),
  hero: require('../../assets/oem/hero-logo.png'),
};

const SIZES = {
  sm: { logoH: 16, padV: 3, padH: space.xs, text: 'caption' as const, gap: 6 },
  md: { logoH: 20, padV: 4, padH: space.sm, text: 'label' as const, gap: 6 },
};

/**
 * v1.5.11-demo: the dealer's OEM on a glass badge — a translucent frosted-glass pill (thin rim, soft top sheen, soft
 * shadow) with the OEM's REAL logo (correct aspect ratio, never stretched / recoloured) and its name. OEMs with no
 * real logo file on the box (Maruti Suzuki, Tata Motors) show a clean bold text wordmark of the name instead.
 * `suffix` adds plain text after the name (e.g. " only", " models"). `onDark`: white rim for maroon backgrounds.
 * Callers render it only when `demoGlass().oemBadge` is on; the full app keeps its old chips / text.
 */
export function OemBadge({ oem, size = 'md', suffix, onDark = false, showName = true, style }: {
  oem: string; size?: keyof typeof SIZES; suffix?: string; onDark?: boolean; showName?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const mark = oemMarkFor(oem);
  if (!mark) return null;
  const z = SIZES[size];
  const logoW = Math.round(z.logoH * mark.aspect);
  return (
    <FrostSurface radius={radius.pill} rim={onDark ? 'dark' : 'light'} sheen accessible accessibilityLabel={`${mark.name}${suffix ?? ''}`}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: z.gap, paddingHorizontal: z.padH, paddingVertical: z.padV, alignSelf: 'flex-start', flexShrink: 1, minWidth: 0 }, style]}>
      {mark.logo ? (
        <Image source={LOGO_SRC[mark.logo]} resizeMode="contain" accessibilityIgnoresInvertColors style={{ width: logoW, height: z.logoH, flexShrink: 0 }} />
      ) : null}
      {showName || !mark.logo ? (
        <View style={{ flexShrink: 1, minWidth: 0 }}>
          <Text variant={z.text} color={colors.primaryDark} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.compact}>
            <Text variant={z.text} color={colors.primaryDark} maxFontSizeMultiplier={fontScaleCap.compact} style={{ fontFamily: mark.logo ? fontFamily.semibold : fontFamily.extrabold }}>{mark.name}</Text>
            {suffix ? <Text variant={z.text} color={colors.textSecondary} maxFontSizeMultiplier={fontScaleCap.compact} style={{ fontFamily: fontFamily.medium }}>{suffix}</Text> : null}
          </Text>
        </View>
      ) : null}
    </FrostSurface>
  );
}
