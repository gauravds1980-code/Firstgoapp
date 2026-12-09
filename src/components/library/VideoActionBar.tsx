import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Banner, Button, GLASS_CONTROLS, Icon, PressableScale, Text, type IconName } from '../ui';
import { GlassSurface } from '../Glass';
import { InstagramMark } from '../InstagramMark';
import { DEMO_INSTAGRAM_ICON } from '../../config/demo';
import { darkSurface } from '../../theme/library';
import { colors, fontScaleCap, space, touch } from '../../theme/tokens';

/**
 * Design library §7 VideoActionBar: gold Post to Instagram (the one primary CTA), half-width Share and Download, and a
 * full-width Print… for banners. Blocked / gate not met: all disabled (DISABLED_CTA via Button) with a warning Banner in
 * words. Every Post, Share and Download is logged by the caller. No Confirm (nothing here is destructive).
 */
/** design-151: half-width buttons use 8 dp side padding so "Download MP4" fits one line at 390 dp (it wrapped to 2). */
const HALF = { paddingHorizontal: space.xs } as const;

export function VideoActionBar({ format, blockedReason, onPost, onShare, onDownload, onPrint, postLabel = 'Post to Instagram', busy, variant = 'stack' }: {
  format: 'video' | 'banner' | 'print'; blockedReason?: string; onPost: () => void; onShare: () => void; onDownload: () => void; onPrint?: () => void; postLabel?: string;
  /** Feature 12: spinner on Share / Download while the file is prepared. */ busy?: 'share' | 'download' | null;
  /**
   * hero-template-153: 'bar' = the delivery player's layout B (equal icon + label columns on the dark bar: Instagram in
   * gold, Share, Download, and Print for banners). 'stack' (default) = the offer / festive players' stacked buttons.
   */
  variant?: 'stack' | 'bar';
}) {
  const off = !!blockedReason;
  if (variant === 'bar') {
    const items: { key: string; label: string; a11y: string; icon: IconName; onPress: () => void; gold?: boolean; loading?: boolean }[] = [
      ...(format !== 'print' ? [{ key: 'post', label: 'Instagram', a11y: postLabel, icon: 'instagram' as IconName, onPress: onPost, gold: true }] : []),
      { key: 'share', label: 'Share', a11y: 'Share', icon: 'share-variant', onPress: onShare, loading: busy === 'share' },
      { key: 'download', label: 'Download', a11y: format === 'video' ? 'Download MP4' : format === 'banner' ? 'Download JPEG' : 'Download', icon: 'download', onPress: onDownload, loading: busy === 'download' },
      ...(format === 'banner' && onPrint ? [{ key: 'print', label: 'Print', a11y: 'Print…', icon: 'printer' as IconName, onPress: onPrint }] : []),
    ];
    return (
      <View style={{ gap: space.xs }}>
        {blockedReason ? <Banner tone="warning" icon="alert" title="Blocked" body={blockedReason} /> : null}
        <View style={{ flexDirection: 'row' }}>
          {items.map((it) => (
            <PressableScale key={it.key} onPress={it.onPress} disabled={off || it.loading} accessibilityRole="button" accessibilityLabel={it.a11y} accessibilityState={{ disabled: off, busy: !!it.loading }} dimDisabled={false}
              style={{ flex: 1, alignItems: 'center', gap: space.xxs, minHeight: touch.min, paddingVertical: space.xxs, opacity: off ? 0.4 : 1 }}>
              {/* v1.5.12-demo: glass wells on the dark bar — gold glass for Instagram, white-tinted glass for Share / Download / Print. */}
              {GLASS_CONTROLS ? (
                <GlassSurface width={touch.min + 8} height={touch.min - 4} radius={(touch.min - 4) / 2} tint={it.gold ? colors.cta : '#3A3A40'} shadow="none" sheen="soft" rimWidth={1}
                  rimColor={it.gold ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.35)'} contentStyle={{ alignItems: 'center', justifyContent: 'center' }}>
                  {it.loading ? <ActivityIndicator color={it.gold ? colors.onCta : darkSurface.fg} />
                    : it.key === 'post' && DEMO_INSTAGRAM_ICON ? <InstagramMark size={28} />
                    : <Icon name={it.icon} size={26} color={it.gold ? colors.onCta : darkSurface.fg} />}
                </GlassSurface>
              ) : (
              <View style={{ width: touch.min + 8, height: touch.min - 4, borderRadius: (touch.min - 4) / 2, backgroundColor: it.gold ? colors.cta : darkSurface.well, alignItems: 'center', justifyContent: 'center' }}>
                {it.loading ? <ActivityIndicator color={darkSurface.fg} /> : <Icon name={it.icon} size={26} color={it.gold ? colors.onCta : darkSurface.fg} />}
              </View>
              )}
              <Text variant="label" color={it.gold ? colors.cta : darkSurface.fg} numberOfLines={1} maxFontSizeMultiplier={fontScaleCap.control}>{it.label}</Text>
            </PressableScale>
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={{ gap: space.xs }}>
      {blockedReason ? <Banner tone="warning" icon="alert" title="Blocked" body={blockedReason} /> : null}
      {format !== 'print' ? <Button label={postLabel} icon="instagram" onPress={onPost} disabled={off} /> : null}
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <View style={{ flex: 1 }}><Button label="Share" variant="secondary" icon="share-variant" onPress={onShare} disabled={off} loading={busy === 'share'} style={HALF} /></View>
        <View style={{ flex: 1 }}><Button label={format === 'video' ? 'Download MP4' : format === 'banner' ? 'Download JPEG' : 'Download'} variant="secondary" icon="download" onPress={onDownload} disabled={off} loading={busy === 'download'} style={HALF} /></View>
      </View>
      {format === 'banner' && onPrint ? <Button label="Print…" variant="secondary" icon="printer" onPress={onPrint} disabled={off} /> : null}
    </View>
  );
}
