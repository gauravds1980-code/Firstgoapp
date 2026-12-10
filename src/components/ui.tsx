import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Platform, Pressable, PressableProps, StyleProp, StyleSheet, Text as RNText,
  TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { button, colors, elevation, fontScaleCap, motion, radius, space, textFix, touch, type } from '../theme/tokens';
import { haptic } from '../utils/haptics';
import { reportActivity } from '../tutorial/tutorialStore';
import { useRevealOnFocus } from './keyboard';
import { ZippyAvoid } from './assistant/zippyAvoid';
import { GlassFill, glassRim } from './Glass';
import { FROST_EDGE, glassBase, glassInk, softKind, type ControlGlassKind } from '../theme/glass';
import { DEMO_GLASS, DEMO_INSTAGRAM_ICON } from '../config/demo';
import { InstagramMark } from './InstagramMark';

/** v1.5.12-demo: glass on every tile and button (config/demo.ts demoGlass().controls). Off: the old flat rendering. */
export const GLASS_CONTROLS = DEMO_GLASS.controls;

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
export const Icon = MaterialCommunityIcons;

type Variant = keyof typeof type;
/** All app text. `textFix` strips Android's Inter font padding once, so every variant centres the same on Android, iOS and web. */
export function Text({ variant = 'body', color = colors.text, style, ...rest }: TextProps & { variant?: Variant; color?: string }) {
  return <RNText {...rest} style={[type[variant], textFix, { color }, style]} />;
}

/**
 * CTA label shared by <Button> and custom pill CTAs (e.g. Home hero): centred, wraps to at most
 * 2 lines instead of clipping, shrinks beside an icon, and caps OS font scaling so a 1.3× setting
 * can't blow the pill apart.
 */
export function ButtonLabel({ children, color, style }: { children: React.ReactNode; color: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text variant="h3" color={color} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={fontScaleCap.control} style={[s.btnLabel, style]}>
      {children}
    </Text>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressable with scale-down press feedback + haptic tick. The pressable itself carries layout so absolute FABs stay hittable.
 * `pressedStyle` is merged while the finger is down (e.g. a darker CTA fill). Disabled dims to 50% unless
 * `dimDisabled={false}` (the caller draws its own disabled look, e.g. <Button>).
 */
export function PressableScale({ style, pressedStyle, children, onPress, disabled, haptics = true, dimDisabled = true, glass, glassKeepBorder, ...rest }: PressableProps & {
  style?: StyleProp<ViewStyle>; pressedStyle?: StyleProp<ViewStyle>; haptics?: boolean; dimDisabled?: boolean; children?: React.ReactNode;
  /**
   * v1.5.12-demo: draw this tile / row / button on glass (GlassFill as the first child; its radius comes from the
   * style). Ignored unless demoGlass().controls is on, so the full app renders exactly as before.
   */
  glass?: ControlGlassKind | null;
  /** Keep the caller's border colour (e.g. a selected state) instead of the glass rim. */
  glassKeepBorder?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);
  const g = glassProps(glass, style, glassKeepBorder);
  const to = (v: number) => Animated.timing(scale, { toValue: v, duration: motion.fast, useNativeDriver: true }).start();
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={() => { to(motion.pressScale); if (pressedStyle) setPressed(true); }}
      onPressOut={() => { to(1); if (pressedStyle) setPressed(false); }}
      onPress={(e) => { if (haptics) haptic.tap(); onPress?.(e); }}
      accessibilityState={{ disabled: !!disabled, ...(rest.accessibilityState ?? {}) }}
      style={[style, g?.style, pressed ? pressedStyle : null, { transform: [{ scale }] }, disabled && dimDisabled ? { opacity: 0.5 } : null]}
    >
      {g ? g.fill : null}
      {children}
    </AnimatedPressable>
  );
}

/**
 * v1.5.12-demo: glass for an existing styled box (PressableScale `glass`, GlassBox): an opaque base (theme/glass.ts
 * glassBase), the rim on the box's own border (or drawn by the fill when it has none) and the GlassFill layer.
 * null when the gate is off or no kind is given.
 */
export function glassProps(kind: ControlGlassKind | null | undefined, style: StyleProp<ViewStyle>, keepBorder = false): { style: ViewStyle; fill: React.ReactElement } | null {
  if (!GLASS_CONTROLS || !kind) return null;
  const flat = (StyleSheet.flatten(style) ?? {}) as ViewStyle;
  const r = typeof flat.borderRadius === 'number' ? flat.borderRadius : 0;
  const bw = typeof flat.borderWidth === 'number' ? flat.borderWidth : 0;
  return {
    style: { backgroundColor: glassBase(kind), ...(bw > 0 && !keepBorder ? { borderColor: glassRim(kind) } : null) },
    fill: <GlassFill key="glass" kind={kind} radius={r} inset={bw} rim={bw === 0} />,
  };
}

/** v1.5.12-demo: a plain View drawn on glass (same gate). */
export function GlassBox({ kind, style, children, keepBorder, ...rest }: React.ComponentProps<typeof View> & { kind: ControlGlassKind | null | undefined; keepBorder?: boolean }) {
  const g = glassProps(kind, style, keepBorder);
  return <View {...rest} style={[style, g?.style]}>{g ? g.fill : null}{children}</View>;
}

/** Ignore a second tap on the same CTA within this window (double-tap protection). */
const PRESS_LOCK_MS = 700;

/**
 * Primary CTA. States: pressed (scale + darker fill), disabled (cool neutral grey fill colors.disabledBg with a
 * dark-grey label colors.onDisabled, ≥ 4.5:1 — not a faded gold / pale-amber pill — + a11y disabled), loading (spinner,
 * label kept for screen readers, taps ignored), success (green fill + check). Double-tap protection:
 * taps are ignored while loading, while an async onPress is pending, and for PRESS_LOCK_MS after a tap.
 * Labels are verb-led, centred, at most 2 lines (never clipped) — see ButtonLabel.
 */
export function Button({ label, onPress, variant = 'primary', icon, iconRight, loading, disabled, success, style, accessibilityHint, fg: fgOverride, glass: glassOverride }: {
  fg?: string;
  /** v1.5.13-demo: a different glass kind for this button (e.g. the Profile Log out on rose glass); keeps the button's own border colour. Gate-checked. */
  glass?: ControlGlassKind; label: string; onPress?: () => void | Promise<unknown>; variant?: 'primary' | 'brand' | 'secondary' | 'ghost'; icon?: IconName; iconRight?: IconName;
  loading?: boolean; disabled?: boolean; success?: boolean; style?: StyleProp<ViewStyle>; accessibilityHint?: string;
}) {
  const lastTap = useRef(0);
  const [pending, setPending] = useState(false);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  const busy = !!loading || pending;
  const off = !!disabled && !busy && !success;
  // primary = brand gold CTA (ink text for AA contrast); brand = maroon; secondary = outlined
  const bg = off ? (variant === 'ghost' ? 'transparent' : colors.disabledBg) : success ? colors.successBright : variant === 'primary' ? colors.cta : variant === 'brand' ? colors.primary : variant === 'secondary' ? colors.surface : 'transparent';
  const pressedBg = variant === 'primary' ? colors.ctaPressed : variant === 'brand' ? colors.primaryPressed : variant === 'secondary' ? colors.primaryTint : colors.surfaceMuted;
  const fg = off ? colors.onDisabled : success ? colors.onPrimary : fgOverride ?? (variant === 'primary' ? colors.onCta : variant === 'brand' ? colors.onPrimary : colors.primary);
  // v1.5.12-demo: primary → bright gold glass, brand → maroon glass, secondary → frost with a maroon rim, success → green
  // glass. Disabled keeps the solid grey; ghost stays text-only (a faint frost while pressed). Same size and layout.
  const gk: ControlGlassKind | null = !GLASS_CONTROLS || off ? null : success ? 'success' : glassOverride ? glassOverride : variant === 'primary' ? 'gold' : variant === 'brand' ? 'maroon' : variant === 'secondary' ? 'secondary' : null;
  const glassPressed = GLASS_CONTROLS && !off ? (gk ? { opacity: 0.86 } : { backgroundColor: 'rgba(255,255,255,0.72)' }) : null;
  const press = () => {
    const now = Date.now();
    if (busy || success || now - lastTap.current < PRESS_LOCK_MS) return;
    lastTap.current = now;
    const r = onPress?.();
    if (r && typeof (r as Promise<unknown>).then === 'function') {
      setPending(true);
      (r as Promise<unknown>).finally(() => { if (mounted.current) setPending(false); });
    }
  };
  return (
    <PressableScale
      accessibilityRole="button" accessibilityLabel={label} accessibilityHint={accessibilityHint}
      accessibilityState={{ busy, disabled: !!disabled || busy, checked: success ? true : undefined }}
      onPress={press} disabled={disabled || busy} dimDisabled={busy} pressedStyle={success ? undefined : glassPressed ?? { backgroundColor: pressedBg }}
      glass={gk} glassKeepBorder={!!glassOverride && !success}
      style={[s.btn, { backgroundColor: bg }, variant === 'secondary' && s.btnSecondary, variant === 'ghost' && s.btnGhost, success && { borderColor: colors.successBright },
        off && variant === 'secondary' && { borderColor: colors.disabledBorder }, gk && (gk === 'gold' || gk === 'maroon' || gk === 'success' || glassOverride) ? elevation.card as object : null, style]}
    >
      {busy ? (
        <>
          <ActivityIndicator color={fg} style={s.btnIcon} />
          <ButtonLabel color={fg} style={{ opacity: 0.85 }}>{label}</ButtonLabel>
        </>
      ) : (
        <>
          {success ? <Icon name="check-circle" size={20} color={fg} style={s.btnIcon} />
            // v1.5.12-demo: the real Instagram app icon instead of the glyph (dimmed when the button is disabled).
            : icon === 'instagram' && DEMO_INSTAGRAM_ICON ? <InstagramMark size={22} dim={off} />
            : icon && <Icon name={icon} size={20} color={fg} style={s.btnIcon} />}
          <ButtonLabel color={fg}>{label}</ButtonLabel>
          {!success && iconRight && <Icon name={iconRight} size={20} color={fg} style={s.btnIcon} />}
        </>
      )}
    </PressableScale>
  );
}

export function Card({ children, style, tone }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tone?: string }) {
  if (GLASS_CONTROLS) {
    // v1.5.12-demo: frost glass; a tinted card (tone / style backgroundColor) keeps its tint as the glass tint, and a
    // caller's own border colour is kept.
    const flat = (StyleSheet.flatten([tone ? { backgroundColor: tone } : null, style]) ?? {}) as ViewStyle;
    const kind = softKind(flat.backgroundColor);
    const keep = flat.borderColor != null && flat.borderColor !== colors.border && flat.borderColor !== 'transparent';
    return <GlassBox kind={kind} keepBorder={keep} style={[s.card, tone ? { backgroundColor: tone } : null, style, keep ? null : { borderColor: FROST_EDGE }]}>{children}</GlassBox>;
  }
  return <View style={[s.card, tone ? { backgroundColor: tone, borderColor: 'transparent' } : null, style]}>{children}</View>;
}

/**
 * v1.5.13-demo: a list of tappable rows. Flag off: one card with dividers (exactly as before). Glass on: each row is its
 * own frost glass tile with a small gap (no glass-on-glass card behind), and the empty state sits in a glass card.
 */
export function RowList({ empty, children }: { empty?: React.ReactNode; children?: React.ReactNode }) {
  if (GLASS_CONTROLS) return <View style={{ gap: space.xs }}>{empty ? <Card style={{ padding: 0 }}>{empty}</Card> : null}{children}</View>;
  return <Card style={{ padding: 0 }}>{empty}{children}</Card>;
}
/** Row box inside a RowList / card: glass on → rounded tile with a border + card shadow; off → the old bottom divider. */
export function rowTile(last: boolean, divider: string = colors.border, r: number = radius.lg): ViewStyle {
  return GLASS_CONTROLS
    ? { borderRadius: r, borderWidth: 1, borderColor: colors.border, ...(elevation.card as object) }
    : { borderBottomWidth: last ? 0 : 1, borderBottomColor: divider };
}
/** The glass kind for a row drawn with rowTile (null when the gate is off). */
export const ROW_GLASS: ControlGlassKind | null = GLASS_CONTROLS ? 'frost' : null;

export function Badge({ count, style }: { count: number; style?: StyleProp<ViewStyle> }) {
  if (!count) return null;
  return (
    <View style={[s.badge, style, GLASS_CONTROLS ? { backgroundColor: glassBase('maroon') } : null]} accessibilityLabel={`${count} pending`}>
      {GLASS_CONTROLS ? <GlassFill kind="maroon" radius={10} inset={2} /> : null}
      <Text variant="caption" color={colors.onPrimary} maxFontSizeMultiplier={fontScaleCap.control} style={s.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

/**
 * Status pill. Sentence case ("Disbursed", "Not claimed"), no tracking, sized to its content and never
 * truncated: it does not shrink, so a tight row squeezes the text beside it instead. Where a row is too
 * narrow, put the pill on its own line under the amount.
 */
export type PillTone = 'neutral' | 'success' | 'warning' | 'danger' | 'brand' | 'info' | 'cta';
export function Pill({ label, tone = 'neutral' }: { label: string; tone?: PillTone }) {
  // v1.4.6: `cta` (gold wash + gold-dark label) for "Disbursal initiated"; `info` now reads colors.info / infoSoft.
  const map = {
    neutral: [colors.surfaceMuted, colors.textSecondary], success: [colors.successSoft, colors.success],
    warning: [colors.warningSoft, colors.warning], danger: [colors.dangerSoft, colors.danger], brand: [colors.primarySoft, colors.primary], info: [colors.infoSoft, colors.info],
    cta: [colors.ctaTint, colors.ctaDark],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={[s.pill, { backgroundColor: GLASS_CONTROLS ? glassBase('frost') : bg }]}>
      {GLASS_CONTROLS ? <GlassFill kind={softKind(bg)} radius={12} rim /> : null}
      <Text variant="label" color={GLASS_CONTROLS ? glassInk(fg) : fg} maxFontSizeMultiplier={fontScaleCap.control} style={s.pillText}>{label}</Text>
    </View>
  );
}

export function Skeleton({ w = '100%', h = 16, r = radius.sm, style }: { w?: number | `${number}%`; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.5, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View accessibilityLabel="Loading" style={[{ width: w, height: h, borderRadius: r, backgroundColor: colors.skeleton, opacity: o }, style]} />;
}

export function Banner({ tone, icon, title, body, style }: { tone: 'info' | 'warning' | 'danger' | 'success'; icon?: IconName; title: string; body?: string; style?: StyleProp<ViewStyle> }) {
  const map = {
    info: [colors.primaryTint, colors.primary, 'information-outline'],
    warning: [colors.warningSoft, colors.warning, 'alert-outline'],
    danger: [colors.dangerSoft, colors.danger, 'alert-circle-outline'],
    success: [colors.successSoft, colors.success, 'check-circle-outline'],
  } as const;
  const [bg, fg, def] = map[tone];
  return (
    <View style={[s.banner, { backgroundColor: GLASS_CONTROLS ? glassBase('frost') : bg }, style]} accessibilityRole="alert">
      {GLASS_CONTROLS ? <GlassFill kind={softKind(bg)} radius={radius.md} rim /> : null}
      <Icon name={icon ?? (def as IconName)} size={20} color={GLASS_CONTROLS ? glassInk(fg) : fg} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" color={GLASS_CONTROLS ? glassInk(fg) : fg}>{title}</Text>
        {body ? <Text variant="caption" color={colors.text} style={{ marginTop: 2 }}>{body}</Text> : null}
      </View>
    </View>
  );
}

/** Helpful empty state: icon, short title, what to do next, optional action. */
export function EmptyState({ icon, title, body, action, tone = 'neutral' }: { icon: IconName; title: string; body: string; action?: { label: string; icon?: IconName; onPress: () => void }; tone?: 'neutral' | 'success' }) {
  const [bg, fg] = tone === 'success' ? [colors.successSoft, colors.success] : [colors.primaryTint, colors.primary];
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.lg, paddingHorizontal: space.md, gap: space.xs }} accessibilityRole="summary">
      {/* v1.5.13-demo: a soft glass disc in the tone wash (GlassBox: flat when the gate is off). */}
      <GlassBox kind={softKind(bg)} style={[s.circle, { backgroundColor: bg }]}><Icon name={icon} size={28} color={GLASS_CONTROLS ? glassInk(fg) : fg} /></GlassBox>
      <Text variant="h3" style={{ textAlign: 'center' }}>{title}</Text>
      <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>{body}</Text>
      {action && <Button label={action.label} icon={action.icon} variant="secondary" onPress={action.onPress} style={{ alignSelf: 'stretch', marginTop: space.xs }} />}
    </View>
  );
}

export function ErrorState({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <View style={{ alignItems: 'center', padding: space.lg, gap: space.sm }}>
      <GlassBox kind={softKind(colors.dangerSoft)} style={[s.circle, { backgroundColor: colors.dangerSoft }]}><Icon name="wifi-off" size={28} color={colors.danger} /></GlassBox>
      <Text variant="h3" style={{ textAlign: 'center' }}>{title}</Text>
      <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>{body}</Text>
      {onRetry && <Button label="Try again" variant="secondary" icon="refresh" onPress={onRetry} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}

export function Field({ label, prefix, error, hint, right, leading, hideLabel, ...input }: TextInputProps & { label: string; prefix?: string; error?: string; hint?: string; right?: React.ReactNode; leading?: React.ReactNode; hideLabel?: boolean }) {
  // v1.3.1: the enclosing form (Sheet / JourneyScreen / AuthScaffold) scrolls the whole field — label to hint — above the keyboard.
  // v1.4.6 (SearchBar): `hideLabel` keeps the label as the accessibility name only; `leading` is an icon slot before the input.
  const reveal = useRevealOnFocus();
  // v1.5.12-demo: a frost glass input with a maroon focus ring (error stays danger).
  const [focused, setFocused] = useState(false);
  const glass = GLASS_CONTROLS ? { backgroundColor: glassBase('frost'), borderColor: error ? colors.danger : focused ? colors.primary : FROST_EDGE } : null;
  return (
    <View ref={reveal.ref} collapsable={false} style={{ gap: space.xs }}>
      {hideLabel ? null : <Text variant="label">{label}</Text>}
      <View style={[s.field, error ? { borderColor: colors.danger } : null, leading ? { paddingLeft: space.md } : null, glass]}>
        {GLASS_CONTROLS ? <GlassFill kind={error ? `soft:${colors.dangerSoft}` : 'frost'} radius={radius.md} inset={1.5} /> : null}
        {leading}
        {prefix && <Text variant="bodyStrong" color={colors.textSecondary} maxFontSizeMultiplier={fontScaleCap.compact} style={s.prefix}>{prefix}</Text>}
        <TextInput
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label}
          maxFontSizeMultiplier={fontScaleCap.compact}
          {...input}
          onFocus={(e) => { reveal.onFocus(); if (GLASS_CONTROLS) setFocused(true); input.onFocus?.(e); }}
          onBlur={(e) => { reveal.onBlur(); if (GLASS_CONTROLS) setFocused(false); input.onBlur?.(e); }}
          // Typing is activity for Zippy's idle nudge (soft-keyboard keys are not root touches).
          onChangeText={input.onChangeText ? (t) => { reportActivity(); input.onChangeText?.(t); } : undefined}
          // position relative: on web an un-positioned input would paint under the absolute glass layer (native: default).
          style={[inputText, s.input, { outlineStyle: 'none' } as object, GLASS_CONTROLS ? { position: 'relative' } : null]}
        />
        {right}
      </View>
      {error ? <Text variant="caption" color={colors.danger} accessibilityLiveRegion="polite">{error}</Text>
        : hint ? <Text variant="caption" color={colors.textSecondary}>{hint}</Text> : null}
    </View>
  );
}

export function ReadOnlyRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={s.row}>
      {/* Label + value tops line up; a strong (h3) value is 2px taller per line, so nudge the label to share its first baseline. */}
      <Text variant="body" color={colors.textSecondary} style={[s.rowLabel, strong && { paddingTop: (type.h3.lineHeight - type.body.lineHeight) / 2 }]}>{label}</Text>
      <Text variant={strong ? 'h3' : 'bodyStrong'} style={s.rowValue}>{value}</Text>
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange, inverse }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void; inverse?: boolean;
}) {
  return (
    <View style={[s.seg, inverse && { backgroundColor: 'rgba(255,255,255,0.16)' }, GLASS_CONTROLS ? { backgroundColor: inverse ? 'transparent' : glassBase('frost') } : null]} accessibilityRole="tablist">
      {GLASS_CONTROLS ? <GlassFill kind={inverse ? 'inverse' : 'frost'} radius={radius.md} rim /> : null}
      {options.map((o) => {
        const on = o.value === value;
        const fg = on ? (inverse ? colors.primary : colors.onPrimary) : inverse ? colors.onPrimary : colors.text;
        return (
          <Pressable
            key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={o.label}
            onPress={() => { haptic.select(); onChange(o.value); }}
            style={[s.segItem, on && { backgroundColor: inverse ? colors.surface : colors.primary }, on && GLASS_CONTROLS ? { backgroundColor: glassBase(inverse ? 'frost' : 'maroon') } : null]}
          >
            {on && GLASS_CONTROLS ? <GlassFill kind={inverse ? 'frost' : 'maroon'} radius={radius.sm} rim /> : null}
            {o.icon && <Icon name={o.icon} size={18} color={fg} />}
            <Text variant="label" color={fg} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.compact} style={s.segLabel}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 6-box OTP: autofocus, SMS autofill (oneTimeCode / sms-otp) and paste — pasted text is stripped to digits, so 'OTP is 123456' works. */
export function OtpInput({ value, onChange, length = 6, error, disabled, label = 'Enter OTP', mask }: { value: string; onChange: (v: string) => void; length?: number; error?: boolean; disabled?: boolean; label?: string; /** v1.5.14-demo: each typed digit drawn as a dot (dealer login OTP). */ mask?: boolean }) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const reveal = useRevealOnFocus();
  return (
    // The six boxes are a Zippy avoid-rect on every OTP screen (login, customer search, e-sign): floating Zippy never rests on them.
    <ZippyAvoid>
    <Pressable ref={reveal.ref} collapsable={false} onPress={() => ref.current?.focus()} accessibilityLabel="One-time password" style={{ flexDirection: 'row', gap: space.xs, justifyContent: 'space-between' }}>
      {Array.from({ length }).map((_, i) => {
        const active = i === value.length;
        return (
          <View key={i} style={[s.otpBox, GLASS_CONTROLS ? { backgroundColor: glassBase('frost'), borderColor: FROST_EDGE } : null, active && !disabled && { borderColor: colors.primary, borderWidth: 2 }, error && { borderColor: colors.danger, backgroundColor: colors.dangerSoft }, disabled && { backgroundColor: colors.surfaceMuted }]}>
            {GLASS_CONTROLS ? <GlassFill kind={error ? `soft:${colors.dangerSoft}` : disabled ? `soft:${colors.surfaceMuted}` : 'frost'} radius={radius.md} inset={active && !disabled ? 2 : 1.5} /> : null}
            <Text variant="h2" maxFontSizeMultiplier={fontScaleCap.control} style={s.otpDigit}>{value[i] ? (mask ? '•' : value[i]) : ''}</Text>
          </View>
        );
      })}
      <TextInput
        ref={ref} value={value} autoFocus editable={!disabled} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp"
        onChangeText={(t) => { reportActivity(); onChange(t.replace(/\D/g, '').slice(0, length)); }}
        onFocus={reveal.onFocus} onBlur={reveal.onBlur}
        style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%' }}
        accessibilityLabel={label}
      />
    </Pressable>
    </ZippyAvoid>
  );
}

/**
 * Input text. iOS/web keep the body style as-is. On Android, a lineHeight on a single-line TextInput
 * shifts the glyphs and caret, and the native default vertical padding pushes digits off-centre
 * against the "+91" prefix — so drop both and centre vertically.
 */
const inputText: TextStyle = Platform.OS === 'android'
  ? { fontSize: type.body.fontSize, fontFamily: type.body.fontFamily, includeFontPadding: false, textAlignVertical: 'center', paddingVertical: 0 }
  : type.body;

export const s = StyleSheet.create({
  // minHeight (not height) so a 2-line label or 1.2× font scale grows the pill instead of clipping it.
  btn: { minHeight: touch.cta, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingHorizontal: space.lg, paddingVertical: space.xs },
  btnSecondary: { borderWidth: 1.5, borderColor: colors.primary },
  btnGhost: { minHeight: touch.min, paddingVertical: space.xxs },
  btnIcon: { flexShrink: 0 },
  btnLabel: { flexShrink: 1, textAlign: 'center', lineHeight: button.lineHeight },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.md, borderWidth: 1, borderColor: colors.border, ...(elevation.card as object) },
  badge: { minWidth: 20, minHeight: 20, borderRadius: radius.pill, paddingHorizontal: 5, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
  badgeText: { fontFamily: type.overline.fontFamily, lineHeight: 14, textAlign: 'center' },
  pill: { minHeight: 24, minWidth: 56, paddingHorizontal: space.sm, paddingVertical: 3, borderRadius: radius.pill, alignSelf: 'flex-start', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  pillText: { textAlign: 'center', lineHeight: 18, letterSpacing: 0 },
  banner: { flexDirection: 'row', gap: space.sm, padding: space.sm, borderRadius: radius.md, alignItems: 'flex-start' },
  otpDigit: { width: '100%', textAlign: 'center' },
  circle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface },
  prefix: { paddingLeft: space.md, paddingRight: space.xs, borderRightWidth: 1, borderRightColor: colors.border },
  input: { flex: 1, color: colors.text, minHeight: touch.cta, paddingHorizontal: space.md },
  // flex-start so a wrapped value (address, UMN, rate) keeps its first line level with the label.
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: space.xs, gap: space.sm },
  rowLabel: { flex: 1, minWidth: '35%' },
  rowValue: { flexShrink: 1, maxWidth: '62%', textAlign: 'right' },
  seg: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.md, padding: space.xxs },
  segItem: { flex: 1, minHeight: touch.min - 8, paddingVertical: space.xxs, paddingHorizontal: space.xs, flexDirection: 'row', gap: space.xs, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  segLabel: { flexShrink: 1, textAlign: 'center' },
  otpBox: { flex: 1, minWidth: 0, height: touch.cta, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
});
