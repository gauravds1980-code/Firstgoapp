import React from 'react';
import { View } from 'react-native';
import { Banner, Button } from '../ui';
import { space } from '../../theme/tokens';

/**
 * Design library §7 `VideoActionBar`: Post to Instagram (gold, the one primary) · Share · Download (half width) ·
 * Print… (full width, banners only). Blocked / gate not met → every button in the disabled style and a warning
 * Banner with the reason in words. Share and Download are not destructive: no Confirm.
 */
export function VideoActionBar({ format, blockedReason, postLabel = 'Post to Instagram', onPost, onShare, onDownload, onPrint, busy }: {
  format: 'video' | 'banner' | 'print'; blockedReason?: string; postLabel?: string;
  onPost: () => void; onShare: () => void; onDownload: () => void; onPrint?: () => void; busy?: 'share' | 'download' | null;
}) {
  const off = !!blockedReason;
  return (
    <View style={{ gap: space.xs }}>
      {off ? <Banner tone="warning" title={blockedReason!} /> : null}
      {format !== 'print' && <Button label={postLabel} icon="instagram" onPress={onPost} disabled={off} />}
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <Button label="Share" icon="share-variant" variant="secondary" onPress={onShare} disabled={off} loading={busy === 'share'} style={{ flex: 1, paddingHorizontal: space.sm }} />
        <Button label="Download" icon="download" variant="secondary" onPress={onDownload} disabled={off} loading={busy === 'download'} style={{ flex: 1, paddingHorizontal: space.sm }} />
      </View>
      {format === 'banner' && onPrint ? <Button label="Print…" icon="printer" variant="secondary" onPress={onPrint} disabled={off} /> : null}
    </View>
  );
}
