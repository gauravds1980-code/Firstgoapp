import React from 'react';
import { ScrollView, View } from 'react-native';
import { Card, EmptyState, Segmented, Text } from '../ui';
import { Chip, ExampleTag } from '../business';
import { CreativeCard, type CreativeCardModel } from './CreativeCard';
import { colors, space } from '../../theme/tokens';
import type { FormatFilter, StatusFilter } from '../../services/deliveryCreatives';

const STATUS: { id: StatusFilter; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'ready', label: 'Ready' }, { id: 'posted', label: 'Posted' }, { id: 'blocked', label: 'Blocked' }];
const FORMATS: { value: FormatFilter; label: string }[] = [{ value: 'all', label: 'All' }, { value: 'video', label: 'Video' }, { value: 'banner', label: 'Banner' }, { value: 'print', label: 'Print' }];

/**
 * Design library §7 `MyCreativesList`: ExampleTag, status Chips with counts, format Segmented, one Card of
 * CreativeCard rows (newest first). Empty and "no rows for this filter" states. Not an endless feed.
 */
export function MyCreativesList({ rows, counts, status, format, onStatus, onFormat, onOpen, banner }: {
  rows: CreativeCardModel[]; counts: Record<StatusFilter, number>; status: StatusFilter; format: FormatFilter;
  onStatus: (s: StatusFilter) => void; onFormat: (f: FormatFilter) => void; onOpen: (id: string) => void; banner?: React.ReactNode;
}) {
  const none = counts.all === 0;
  return (
    <View style={{ gap: space.md }}>
      <ExampleTag />
      {banner}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        {STATUS.map((s) => <Chip key={s.id} label={s.label} count={String(counts[s.id])} on={status === s.id} onPress={() => onStatus(s.id)} />)}
      </ScrollView>
      <Segmented options={FORMATS} value={format} onChange={onFormat} />
      {none ? (
        <EmptyState icon="movie-open-outline" title="No creatives yet" body="Delivery videos appear here when a customer who agreed gets their vehicle." />
      ) : rows.length === 0 ? (
        <Card><Text variant="body" color={colors.textSecondary} onPress={() => { onStatus('all'); onFormat('all'); }}>
          No {status === 'all' ? '' : `${status} `}creatives{format === 'all' ? '' : ` in ${format}`}. <Text variant="bodyStrong" color={colors.primary}>Show all.</Text>
        </Text></Card>
      ) : (
        <Card style={{ paddingVertical: 0 }}>
          {rows.map((r, i) => <CreativeCard key={r.id} m={r} last={i === rows.length - 1} onPress={() => onOpen(r.id)} />)}
        </Card>
      )}
    </View>
  );
}
