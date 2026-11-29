import React from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { Button, Icon, PressableScale, Text } from '../ui';
import { Chip } from '../business';
import { colors, radius, space, touch } from '../../theme/tokens';
import { PRINT_FILES, type PaperSize } from '../../services/deliveryCreatives';

/**
 * Design library §7 `PrintExportSheet`: paper size chips (pixel and mm size under them; a size that fails the 300 dpi
 * gate is disabled with the reason), file radio rows (PDF/X-4 or JPEG), the resolution check line, the lock line,
 * gold Download + secondary Share. No Instagram action here: a poster is never posted.
 */
export function PrintExportSheet({ visible, onClose, subtitle, sizes, size, onSize, file, onFile, onDownload, onShare }: {
  visible: boolean; onClose: () => void; subtitle: string; sizes: { size: PaperSize; ok: boolean; reason?: string }[];
  size: PaperSize['id']; onSize: (id: PaperSize['id']) => void; file: 'pdf' | 'jpeg'; onFile: (f: 'pdf' | 'jpeg') => void;
  onDownload: () => void; onShare: () => void;
}) {
  const largest = [...sizes].reverse().find((x) => x.ok)?.size.label;
  const cur = sizes.find((x) => x.size.id === size);
  return (
    <Sheet visible={visible} onClose={onClose} title="Print" subtitle={subtitle} footer={<>
      <Button label="Download" icon="download" onPress={onDownload} disabled={!cur?.ok} />
      <Button label="Share" icon="share-variant" variant="secondary" onPress={onShare} disabled={!cur?.ok} />
    </>}>
      <Text variant="overline" color={colors.textSecondary}>PAPER SIZE</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {sizes.map(({ size: p, ok, reason }) => (
          <View key={p.id} style={{ gap: 2, opacity: ok ? 1 : 0.55 }}>
            <Chip label={p.label} on={size === p.id} onPress={() => { if (ok) onSize(p.id); }} />
            <Text variant="caption" color={colors.textSecondary}>{ok ? `${p.px[0]} × ${p.px[1]} px` : reason}</Text>
            <Text variant="caption" color={colors.textSecondary}>{p.mm}</Text>
          </View>
        ))}
      </View>
      <Text variant="overline" color={colors.textSecondary}>FILE</Text>
      <View style={{ gap: space.xs }} accessibilityRole="radiogroup">
        {PRINT_FILES.map((f) => (
          <PressableScale key={f.id} onPress={() => onFile(f.id)} accessibilityRole="radio" accessibilityState={{ checked: file === f.id }} accessibilityLabel={`${f.title}. ${f.caption}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min, padding: space.sm, borderRadius: radius.md, borderWidth: 1.5, borderColor: file === f.id ? colors.primary : colors.border }}>
            <Icon name={file === f.id ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{f.title}</Text>
              <Text variant="caption" color={colors.textSecondary}>{f.caption}</Text>
            </View>
          </PressableScale>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <Icon name="check-circle" size={18} color={colors.success} />
        <Text variant="caption" color={colors.text} style={{ flex: 1 }}>300 dpi at {cur?.size.label ?? size}. {largest ? `The live photo is large enough up to ${largest}.` : 'The live photo is too small to print.'}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <Icon name="lock" size={18} color={colors.textSecondary} />
        <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>Dealer name, brand marks and bank text are part of the file and cannot be removed.</Text>
      </View>
    </Sheet>
  );
}
