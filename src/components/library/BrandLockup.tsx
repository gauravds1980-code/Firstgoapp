import React from 'react';
import { Text as RNText, View } from 'react-native';
import { GlassBox, Icon, Text } from '../ui';
import { softKind } from '../../theme/glass';
import { creativeFrameTone as F, creativeTone } from '../../theme/library';
import { colors, fontFamily, radius, space } from '../../theme/tokens';
import { dealerMonogram, type CreativeDealer } from '../../services/creatives';

type Dealer = Pick<CreativeDealer, 'name' | 'place' | 'localName' | 'phones' | 'logo'>;

/** Template text: fixed size inside the frame (a rendered video does not follow the phone's font scale). */
export function FrameText({ size, color, weight = 'bold', style, lines, children, align }: {
  size: number; color: string; weight?: keyof typeof fontFamily; style?: object; lines?: number; children: React.ReactNode; align?: 'left' | 'center' | 'right';
}) {
  return <RNText allowFontScaling={false} numberOfLines={lines} style={[{ fontFamily: fontFamily[weight], fontSize: size, lineHeight: Math.round(size * 1.18), color, textAlign: align }, style]}>{children}</RNText>;
}

/** OEM mark on a white plate (demo: the approved wordmark is drawn as text; the mark library is not browsable). */
export function OemPlate({ name, u, label }: { name: string; u: number; label?: string }) {
  return (
    <View style={{ backgroundColor: F.plate, borderRadius: 3 * u, paddingHorizontal: 6 * u, paddingVertical: 3 * u, alignItems: 'center' }}>
      {label ? <FrameText size={5 * u} color={F.plateInk} weight="semibold">{label}</FrameText> : null}
      <FrameText size={9 * u} color={F.plateInk} weight="extrabold" style={{ letterSpacing: 0.8 * u }}>{name.toUpperCase()}</FrameText>
    </View>
  );
}

function Monogram({ name, size, logo }: { name: string | null; size: number; logo: Dealer['logo'] }) {
  // An approved logo would replace the monogram tile; none is approved in the demo (pending shows the monogram too).
  void logo;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.22, backgroundColor: F.monogramBg, alignItems: 'center', justifyContent: 'center' }}>
      <FrameText size={size * 0.4} color={F.monogramFg} weight="extrabold">{dealerMonogram(name)}</FrameText>
    </View>
  );
}

/**
 * Design library §7 BrandLockup: the one arrangement of the dealer's name (mandatory, locked), logo or monogram and the
 * OEM mark. `row` is the in-app lockup (Step 3, Profile); `footer`, `intro` and `endCard` are drawn inside templates.
 * The name comes from the dealer master only; nothing here takes free text.
 */
export function BrandLockup({ dealer, oem, variant, u = 1 }: { dealer: Dealer; oem: string | null; variant: 'row' | 'footer' | 'intro' | 'endCard'; u?: number }) {
  if (variant === 'row') {
    return (
      <View style={{ gap: space.xs }} accessibilityLabel={`Dealer name ${dealer.name ?? 'missing'}, ${dealer.place}. Required, always shown.${oem ? ` Brand mark ${oem}.` : ''}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {/* v1.5.13-demo: the in-app dealer monogram on rose glass (the rendered creative's own monogram is unchanged). */}
          <GlassBox kind={softKind(creativeTone.monogramBg)} style={{ width: 44, height: 44, borderRadius: radius.sm, backgroundColor: creativeTone.monogramBg, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="bodyStrong" color={creativeTone.monogramFg}>{dealerMonogram(dealer.name)}</Text>
          </GlassBox>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodyStrong" color={dealer.name ? colors.text : colors.danger}>{dealer.name ?? 'Dealer name missing'}</Text>
            <Text variant="caption" color={colors.textSecondary}>{dealer.place}</Text>
          </View>
          <Icon name="lock" size={18} color={creativeTone.lock} />
        </View>
        <Text variant="caption" color={colors.textSecondary}>Dealer name: required, always shown{dealer.logo === 'pending' ? ' · Logo pending review, monogram used' : dealer.logo === 'none' ? ' · No logo uploaded, monogram used' : ''}</Text>
        {oem ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ borderWidth: 1, borderColor: creativeTone.tileBorder, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 2, backgroundColor: colors.surface }}>
              <Text variant="label" style={{ letterSpacing: 1 }}>{oem.toUpperCase()}</Text>
            </View>
            <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>Brand mark from the approved library</Text>
            <Icon name="lock" size={18} color={creativeTone.lock} />
          </View>
        ) : null}
      </View>
    );
  }
  const name = dealer.name ?? '';
  if (variant === 'intro') {
    return (
      <View style={{ alignItems: 'center', gap: 8 * u }}>
        <Monogram name={dealer.name} size={56 * u} logo={dealer.logo} />
        <FrameText size={26 * u} color={F.ink} weight="extrabold" align="center" lines={2}>{name}</FrameText>
        {dealer.localName ? <FrameText size={16 * u} color={F.ink} weight="bold" align="center">{dealer.localName}</FrameText> : null}
        <FrameText size={12 * u} color={F.ink} weight="semibold" align="center">{dealer.place}</FrameText>
        {oem ? <OemPlate name={oem} u={u * 1.4} label="WITH" /> : null}
      </View>
    );
  }
  // footer / endCard: full-width scarlet band (FOOT-PLAIN) with name, local-script name, place and phones.
  return (
    <View style={{ backgroundColor: F.footer, paddingHorizontal: 10 * u, paddingVertical: (variant === 'endCard' ? 10 : 6) * u, flexDirection: 'row', alignItems: 'center', gap: 8 * u }}>
      <Monogram name={dealer.name} size={(variant === 'endCard' ? 34 : 26) * u} logo={dealer.logo} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {variant === 'endCard' ? <FrameText size={8 * u} color={F.footerInk} weight="semibold">VISIT US</FrameText> : null}
        <FrameText size={(variant === 'endCard' ? 15 : 12) * u} color={F.footerInk} weight="extrabold" lines={2}>{name}</FrameText>
        {dealer.localName ? <FrameText size={9 * u} color={F.footerInk} weight="semibold" lines={1}>{dealer.localName}</FrameText> : null}
        <FrameText size={7.5 * u} color={F.footerInk} weight="medium" lines={1}>{[dealer.place, ...dealer.phones].join(' · ')}</FrameText>
      </View>
      {oem ? <OemPlate name={oem} u={u * 0.9} /> : null}
    </View>
  );
}
