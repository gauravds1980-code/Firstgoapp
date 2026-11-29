import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../Sheet';
import { Chip } from '../business';
import { Button, Icon, PressableScale, Text } from '../ui';
import { creativeChrome } from '../../theme/library';
import { colors, space, touch } from '../../theme/tokens';

export type PrintFile = 'pdf' | 'jpeg';
export interface PaperOption { id: string; px: string; mm: string; ok: boolean; reason?: string }

/**
 * Design library §7 `PrintExportSheet`: paper size chips (a size failing the 300 dpi resolution gate is disabled with
 * its reason), Print-ready PDF (PDF/X-4 · CMYK · 300 dpi · 3 mm bleed · crop marks) or JPEG 300 dpi, a check line, the
 * lock line, gold Download and secondary Share. Never an Instagram action.
 */
export function PrintExportSheet({ visible, subtitle, papers, onDownload, onShare, onClose }: {
  visible: boolean; subtitle: string; papers: readonly PaperOption[];
  onDownload: (paper: string, file: PrintFile) => void; onShare: (paper: string, file: PrintFile) => void; onClose: () => void;
}) {
  const firstOk = papers.find((p) => p.id === 'A4' && p.ok)?.id ?? papers.find((p) => p.ok)?.id;
  const [paper, setPaper] = useState<string | undefined>(firstOk);
  const [file, setFile] = useState<PrintFile>('pdf');
  useEffect(() => { if (visible) { setPaper(firstOk); setFile('pdf'); } }, [visible, firstOk]);
  const sel = papers.find((p) => p.id === paper);
  const largest = [...papers].reverse().find((p) => p.ok);
  const blocked = papers.filter((p) => !p.ok);
  const radio = (id: PrintFile, title: string, caption: string) => (
    <PressableScale onPress={() => setFile(id)} accessibilityRole="radio" accessibilityState={{ checked: file === id }} accessibilityLabel={`${title}. ${caption}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: touch.min }}>
      <Icon name={file === id ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={file === id ? creativeChrome.selectedBorder : colors.textSecondary} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" color={colors.textSecondary}>{caption}</Text>
      </View>
    </PressableScale>
  );
  return (
    <Sheet visible={visible} onClose={onClose} title="Print" subtitle={subtitle}
      footer={<>
        <Button label="Download" disabled={!sel?.ok} onPress={() => sel && onDownload(sel.id, file)} />
        <Button label="Share" variant="secondary" disabled={!sel?.ok} onPress={() => sel && onShare(sel.id, file)} />
      </>}>
      <Text variant="overline" color={colors.textSecondary}>Paper size</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
        {papers.map((p) => (
          <View key={p.id} style={{ opacity: p.ok ? 1 : 0.5 }} accessibilityState={{ disabled: !p.ok }}>
            <Chip label={p.id} on={paper === p.id} onPress={() => p.ok && setPaper(p.id)} compact />
          </View>
        ))}
      </View>
      {sel ? <Text variant="caption" color={colors.textSecondary}>{sel.mm} · {sel.px}</Text> : null}
      {blocked.map((p) => <Text key={p.id} variant="caption" color={colors.textSecondary}>{p.id}: {p.reason}</Text>)}
      <Text variant="overline" color={colors.textSecondary}>File</Text>
      {radio('pdf', 'Print-ready PDF', 'PDF/X-4 · CMYK · 300 dpi · 3 mm bleed · crop marks')}
      {radio('jpeg', 'JPEG, 300 dpi', 'RGB · trim size')}
      {sel && largest ? <Text variant="caption" color={colors.textSecondary}>300 dpi at {sel.id}. Vehicle images are large enough up to {largest.id}.</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <Icon name="lock" size={16} color={creativeChrome.lock} />
        <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>Dealer name, brand marks and bank text are part of the file and cannot be removed.</Text>
      </View>
    </Sheet>
  );
}
