import React from 'react';
import { View } from 'react-native';
import { Icon, Text } from '../ui';
import { creativeChrome } from '../../theme/library';
import { colors, radius, space } from '../../theme/tokens';
import { initials } from '../../services/dealer';
import type { OemDisplay } from '../../services/deliveryCreatives';

export interface LockupDealer { name: string; place: string; logoUrl?: string; phones?: string[]; branches?: string[] }

/** Dealer monogram tile (initials on primarySoft) — replaced by the approved logo when one exists. */
export function Monogram({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: Math.max(4, size * 0.18), backgroundColor: creativeChrome.monogramBg, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="label" color={creativeChrome.monogramFg} style={{ fontSize: size * 0.38, lineHeight: size * 0.46 }}>{initials(name || '?')}</Text>
    </View>
  );
}

/** OEM mark on its white plate (approved asset stand-in), or the brand as plain text (used vehicles). Nothing when blocked. */
export function OemPlate({ oem, scale = 1 }: { oem: OemDisplay; scale?: number }) {
  if (oem.kind === 'blocked') return null;
  const fs = 11 * scale;
  return (
    <View style={{ backgroundColor: creativeChrome.plate, borderRadius: 4 * scale, paddingHorizontal: 6 * scale, paddingVertical: 2 * scale, alignSelf: 'flex-start' }}
      accessibilityLabel={oem.kind === 'mark' ? `${oem.brand} mark` : `${oem.label}, brand name`}>
      <Text variant="label" color={creativeChrome.onPlate} style={{ fontSize: fs, lineHeight: fs * 1.3, letterSpacing: oem.kind === 'mark' ? 1.2 * scale : 0 }}>{oem.label}</Text>
    </View>
  );
}

/**
 * Design library §7 `BrandLockup`: the one arrangement of dealer name (mandatory), logo or monogram and OEM mark.
 * `row` = in-app (review step: "Always shown" with a lock); `lowerThird` / `intro` / `endCard` / `footer` are drawn
 * inside the creative at `scale`. The dealer name is a required prop with no opt-out; an empty name renders the
 * missing-name state and callers stop the render.
 */
export function BrandLockup({ dealer, oem, variant, scale = 1, line }: { dealer: LockupDealer; oem: OemDisplay; variant: 'row' | 'lowerThird' | 'intro' | 'endCard' | 'footer'; scale?: number; line?: string }) {
  const s = scale;
  if (variant === 'row') {
    return (
      <View style={{ gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Monogram name={dealer.name} size={36} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodyStrong">{dealer.name || 'Dealer name missing'}</Text>
            <Text variant="caption" color={colors.textSecondary}>{dealer.place} · Always shown</Text>
          </View>
          <Icon name="lock" size={18} color={colors.textSecondary} accessibilityLabel="Locked" />
        </View>
        <OemPlate oem={oem} />
      </View>
    );
  }
  const name = (fs: number, color: string) => <Text variant="h3" color={color} style={{ fontSize: fs * s, lineHeight: fs * 1.2 * s, textAlign: variant === 'intro' || variant === 'endCard' ? 'center' : 'left' }}>{dealer.name}</Text>;
  if (variant === 'intro' || variant === 'endCard') {
    return (
      <View style={{ alignItems: 'center', gap: 6 * s }}>
        <Monogram name={dealer.name} size={48 * s} />
        {name(20, creativeChrome.onFooter)}
        <Text variant="caption" color={creativeChrome.onFooter} style={{ fontSize: 10 * s, lineHeight: 13 * s, textAlign: 'center' }}>{line ?? dealer.place}</Text>
        <OemPlate oem={oem} scale={s} />
      </View>
    );
  }
  // lowerThird / footer: high-contrast navy band (FOOT-PLAIN in navy; the T&C bar sits under it).
  return (
    <View style={{ backgroundColor: creativeChrome.footer, borderRadius: variant === 'lowerThird' ? radius.sm * s : 0, paddingHorizontal: 8 * s, paddingVertical: 6 * s, flexDirection: 'row', alignItems: 'center', gap: 6 * s }}>
      <Monogram name={dealer.name} size={24 * s} />
      <View style={{ flex: 1, minWidth: 0 }}>
        {name(12, creativeChrome.onFooter)}
        <Text variant="caption" color={creativeChrome.onFooter} style={{ fontSize: 8 * s, lineHeight: 10 * s }} numberOfLines={2}>
          {line ?? [dealer.place, ...(variant === 'footer' ? [dealer.branches?.length ? `Branches: ${dealer.branches.join(', ')}` : '', dealer.phones?.[0] ?? ''] : [])].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <OemPlate oem={oem} scale={s * 0.8} />
    </View>
  );
}
