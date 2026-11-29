import React from 'react';
import { View } from 'react-native';
import { Banner, Button } from '../ui';
import { space } from '../../theme/tokens';

/**
 * Design library §7 VideoActionBar: gold Post to Instagram (the one primary CTA), half-width Share and Download, and a
 * full-width Print… for banners. Blocked / gate not met: all disabled (DISABLED_CTA via Button) with a warning Banner in
 * words. Every Post, Share and Download is logged by the caller. No Confirm (nothing here is destructive).
 */
/** design-151: half-width buttons use 8 dp side padding so "Download MP4" fits one line at 390 dp (it wrapped to 2). */
const HALF = { paddingHorizontal: space.xs } as const;

export function VideoActionBar({ format, blockedReason, onPost, onShare, onDownload, onPrint, postLabel = 'Post to Instagram', busy }: {
  format: 'video' | 'banner' | 'print'; blockedReason?: string; onPost: () => void; onShare: () => void; onDownload: () => void; onPrint?: () => void; postLabel?: string;
  /** Feature 12: spinner on Share / Download while the file is prepared. */ busy?: 'share' | 'download' | null;
}) {
  const off = !!blockedReason;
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
