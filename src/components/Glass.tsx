import React from 'react';
import { DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, elevation } from '../theme/tokens';
import {
  controlGlass, type ControlGlassKind, SHEEN_TOP_A, SHEEN_TOP_H,
  FROST_RIM, GLASS_FROST, GLASS_GLOW, GLASS_INNER_RIM, GLASS_LOCATIONS, GLASS_RIM, GLASS_RIM_W, GLASS_SHEEN, GLASS_SHEEN_SOFT, glassStops, type GlassStrength,
} from '../theme/glass';

/**
 * v1.5.11-demo: the shared glass surface (recipe in theme/glass.ts). Used by the Scan QR FAB (identical to v1.5.10),
 * the voice mic, the docked Zippy, the Home tile icon chips, the IDFC FIRST mark tile, the dealer name plate and Zippy's
 * user bubbles. Callers decide when to use it through the demo gate (`demoGlass()` in config/demo.ts).
 *
 * Layers (back to front): unclipped wrapper with the shadow (iOS draws shadows only on unclipped views) → translucent
 * tinted gradient body with the white rim → top sheen lens → faint bottom glow → faint inner rim → children.
 */
type Grad = readonly [string, string, ...string[]];
type Shadow = 'raised' | 'card' | 'none';

export function GlassSurface({
  width, height, radius, tint = colors.primary, strength = 'ui', shadow = 'raised', sheen = 'lens', rimColor = GLASS_RIM, rimWidth = GLASS_RIM_W,
  innerRim = true, glow = true, style, contentStyle, children,
}: {
  width?: number; height?: number; radius: number; tint?: string; strength?: GlassStrength; shadow?: Shadow; sheen?: 'lens' | 'soft' | 'edge' | 'none';
  rimColor?: string; rimWidth?: number; innerRim?: boolean; glow?: boolean;
  style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; children?: React.ReactNode;
}) {
  const sized = width != null && height != null;
  const inset = sized ? Math.round(Math.min(width, height) * 0.125) : 8;
  const sheenH: DimensionValue = sized ? Math.round((height * 5) / 12) : '42%';
  const glowH: DimensionValue = sized ? Math.round(height * 0.305) : '30%';
  const sheenR = Math.max(4, radius - inset);
  return (
    <View style={[{ borderRadius: radius, backgroundColor: 'rgba(255,255,255,0.12)' }, sized ? { width, height } : null, shadowStyle(shadow), style]}>
      <LinearGradient colors={glassStops(tint, strength) as unknown as Grad} locations={GLASS_LOCATIONS as unknown as [number, number, number]} start={{ x: 0.25, y: 0 }} end={{ x: 0.75, y: 1 }}
        style={[{ borderRadius: radius, borderWidth: rimWidth, borderColor: rimColor, overflow: 'hidden' }, sized ? { flex: 1 } : null, contentStyle]}>
        {/* 'edge': a thin sheen strip along the top rim only, for plates / bubbles whose white text must not sit under a sheen. */}
        {sheen === 'edge' && (
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.50)', 'rgba(255,255,255,0)']}
            style={{ position: 'absolute', top: 1, left: inset + 4, right: inset + 4, height: 9, borderTopLeftRadius: sheenR, borderTopRightRadius: sheenR }} />
        )}
        {(sheen === 'lens' || sheen === 'soft') && (
          <LinearGradient pointerEvents="none" colors={(sheen === 'soft' ? GLASS_SHEEN_SOFT : GLASS_SHEEN) as unknown as Grad} locations={[0, 0.7, 1]}
            style={{ position: 'absolute', top: 2, left: inset, right: inset, height: sheenH, borderRadius: sheenR }} />
        )}
        {glow && <LinearGradient pointerEvents="none" colors={GLASS_GLOW as unknown as Grad} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: glowH }} />}
        {innerRim && <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: Math.max(2, radius - 3), borderWidth: 1, borderColor: GLASS_INNER_RIM }} />}
        {children}
      </LinearGradient>
    </View>
  );
}

/**
 * White frosted glass (the v1.5.10 Scan QR label pill): translucent white → cream, a hairline rim (maroon on light
 * backgrounds, white on dark), an optional soft top sheen and the card shadow. Carries dark text / real logos.
 */
export function FrostSurface({ radius, rim = 'light', shadow = 'card', sheen = false, style, children, ...rest }: {
  radius: number; rim?: 'light' | 'dark'; shadow?: Shadow; sheen?: boolean; style?: StyleProp<ViewStyle>; children?: React.ReactNode;
} & Pick<React.ComponentProps<typeof View>, 'accessible' | 'accessibilityLabel' | 'accessibilityRole' | 'pointerEvents'>) {
  return (
    <LinearGradient {...rest} colors={GLASS_FROST as unknown as Grad} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
      style={[{ borderRadius: radius, borderWidth: 1, borderColor: rim === 'dark' ? 'rgba(255,255,255,0.85)' : FROST_RIM }, shadowStyle(shadow), style]}>
      {sheen && (
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0)']}
          style={{ position: 'absolute', top: 1, left: 6, right: 6, height: '45%', borderRadius: Math.max(4, radius - 4) }} />
      )}
      {children}
    </LinearGradient>
  );
}

/**
 * A glass highlight laid OVER a finished mark (the IDFC FIRST logo tile): a thin diagonal sheen band + a soft top
 * highlight, low alpha, pointerEvents none. It never touches the logo's paths: the logo is drawn exactly as before.
 * The parent must clip (overflow hidden + borderRadius).
 */
export function GlassSheenOverlay({ radius }: { radius: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, overflow: 'hidden' }}>
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.30)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0)']} locations={[0, 0.5, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%' }} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.20)', 'rgba(255,255,255,0)']} locations={[0.34, 0.46, 0.58]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
    </View>
  );
}

function shadowStyle(s: Shadow): object | null {
  return s === 'raised' ? (elevation.raised as object) : s === 'card' ? (elevation.card as object) : null;
}

/**
 * v1.5.12-demo: the glass layer for every tile and button (gate: `demoGlass().controls`). An ABSOLUTE layer drawn as the
 * FIRST child of an existing control, so the control keeps its own size, padding, layout and children; only its fill
 * changes. Layers: translucent gradient body (theme/glass.ts `controlGlass`), a top sheen ('top') or a thin strip along
 * the top rim ('edge', for white-text glass), a faint inner rim, and the outer rim when the control has no border of its
 * own (`rim`). Static gradients only (no blur, no animation), cheap enough for long lists on mid-range Android.
 */
export function GlassFill({ kind, radius, rim = false, inset = 0 }: { kind: ControlGlassKind; radius: number; rim?: boolean; inset?: number }) {
  const g = controlGlass(kind);
  const r = Math.max(0, radius - inset);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, overflow: 'hidden' }}>
      <LinearGradient pointerEvents="none" colors={g.stops as unknown as Grad} locations={GLASS_LOCATIONS as unknown as [number, number, number]} start={{ x: 0.25, y: 0 }} end={{ x: 0.75, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      {g.sheen === 'top' && (
        <LinearGradient pointerEvents="none" colors={[`rgba(255,255,255,${SHEEN_TOP_A})`, 'rgba(255,255,255,0)']}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${SHEEN_TOP_H * 100}%` }} />
      )}
      {g.sheen === 'edge' && (
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']}
          style={{ position: 'absolute', top: 1, left: Math.min(14, r), right: Math.min(14, r), height: 7, borderTopLeftRadius: r, borderTopRightRadius: r }} />
      )}
      <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderRadius: Math.max(0, r - 1), borderWidth: 1, borderColor: g.inner, borderBottomColor: 'transparent' }} />
      {rim && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, borderWidth: 1, borderColor: g.rim }} />}
    </View>
  );
}

/** The outer rim colour a control with its own border should use for a glass kind. */
export const glassRim = (kind: ControlGlassKind): string => controlGlass(kind).rim;
