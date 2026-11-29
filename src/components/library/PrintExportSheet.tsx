import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { Chip } from '../business';
import { Banner, Button, Icon, PressableScale, Text } from '../ui';
import { creativeTone } from '../../theme/library';
import { colors, space, touch } from '../../theme/tokens';
import { fmtDay, PRINT_SIZES, printCheckLine as vehicleCheckLine, printGate as vehicleGate, type PrintSizeId, type VehicleModel } from '../../services/creatives';

/**
 * Design library §7 PrintExportSheet: paper size chips (A5 · A4 · A3 · 18 × 24 in, a size failing the 300 dpi gate is
 * disabled with the reason), file (print-ready PDF/X-4 or 300 dpi JPEG), the check line, the lock line. Footer: gold
 * Download, secondary Share. Never offered to Instagram. Printed copies cannot be recalled, so the end date is stated.
 */
export function PrintExportSheet({ visible, title, vehicles, offerEnds, initial, blockedReason, onClose, onDownload, onShare, sizeGate, checkLine }: {
  visible: boolean; title: string; vehicles: VehicleModel[]; offerEnds?: string; initial?: { size?: PrintSizeId; file?: 'pdf' | 'jpeg' }; blockedReason?: string;
  onClose: () => void; onDownload: (size: PrintSizeId, file: 'pdf' | 'jpeg') => void; onShare: (size: PrintSizeId, file: 'pdf' | 'jpeg') => void;
  /** Feature 12: the 300 dpi gate from the live photo instead of the vehicle images (and its check line). */
  sizeGate?: (size: PrintSizeId) => { ok: boolean; reason?: string }; checkLine?: (size: PrintSizeId) => string;
}) {
  const printGate = (v: VehicleModel[], size: PrintSizeId) => (sizeGate ? sizeGate(size) : vehicleGate(v, size));
  const printCheckLine = (v: VehicleModel[], size: PrintSizeId) => (checkLine ? checkLine(size) : vehicleCheckLine(v, size));
  const firstOk = PRINT_SIZES.find((p) => printGate(vehicles, p.id).ok)?.id;
  const [size, setSize] = useState<PrintSizeId | undefined>(initial?.size ?? firstOk);
  const [file, setFile] = useState<'pdf' | 'jpeg'>(initial?.file ?? 'pdf');
  useEffect(() => { if (visible) { const s = initial?.size; setSize(s && printGate(vehicles, s).ok ? s : firstOk); setFile(initial?.file ?? 'pdf'); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [visible]);
  const ok = !!size && printGate(vehicles, size).ok && !blockedReason;
  const fileRow = (id: 'pdf' | 'jpeg', label: string, cap: string) => (
    <PressableScale key={id} onPress={() => setFile(id)} accessibilityRole="radio" accessibilityState={{ selected: file === id }} accessibilityLabel={`${label}. ${cap}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min + 8 }}>
      <Icon name={file === id ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={file === id ? colors.primary : colors.textSecondary} />
      <View style={{ flex: 1 }}><Text variant="bodyStrong">{label}</Text><Text variant="caption" color={colors.textSecondary}>{cap}</Text></View>
    </PressableScale>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title="Print" subtitle={`${title} · banner`}
      footer={<><Button label="Download" icon="download" disabled={!ok} onPress={() => size && onDownload(size, file)} /><Button label="Share" variant="secondary" icon="share-variant" disabled={!ok} onPress={() => size && onShare(size, file)} /></>}>
      {blockedReason ? <Banner tone="warning" icon="alert" title="Blocked" body={blockedReason} /> : null}
      <Text variant="overline" color={colors.textSecondary}>PAPER SIZE</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {PRINT_SIZES.map((p) => {
          const g = printGate(vehicles, p.id);
          return (
            <View key={p.id} style={{ gap: 2, opacity: g.ok ? 1 : 0.6 }}>
              <Chip label={p.label} on={size === p.id} onPress={() => g.ok && setSize(p.id)} />
              <Text variant="caption" color={colors.textSecondary}>{p.mm}</Text>
              <Text variant="caption" color={colors.textSecondary}>{p.px[0]} × {p.px[1]} px</Text>
            </View>
          );
        })}
      </View>
      {PRINT_SIZES.filter((p) => !printGate(vehicles, p.id).ok).slice(0, 1).map((p) => <Text key={p.id} variant="caption" color={colors.textSecondary}>{printGate(vehicles, p.id).reason}{p.id !== '18x24' ? ' and larger' : ''}.{sizeGate ? '' : ' Production uses high-resolution studio images from the OEM.'}</Text>)}
      <Text variant="overline" color={colors.textSecondary}>FILE</Text>
      {fileRow('pdf', 'Print-ready PDF', 'PDF/X-4 · CMYK · 300 dpi · 3 mm bleed · crop marks')}
      {fileRow('jpeg', 'JPEG, 300 dpi', 'RGB · trim size')}
      <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'flex-start' }}>
        <Icon name="check-decagram" size={18} color={ok ? creativeTone.pass : colors.textSecondary} />
        <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>{size ? printCheckLine(vehicles, size) : printCheckLine(vehicles, 'A5')}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'flex-start' }}>
        <Icon name="lock" size={18} color={creativeTone.lock} />
        <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>Dealer name, brand marks and bank text are part of the file and cannot be removed.</Text>
      </View>
      {offerEnds ? <Text variant="caption" color={colors.textSecondary}>Printed copies cannot be recalled. The poster shows "Valid till {fmtDay(offerEnds)}".</Text> : null}
    </Sheet>
  );
}
