import React from 'react';
import { ScrollView, View } from 'react-native';
import { Chip } from '../business';
import { Card, EmptyState, Segmented } from '../ui';
import { CreativeCard } from './CreativeCard';
import { space } from '../../theme/tokens';
import {
  creativeCounts, effectiveStatus, endsInLabel, filterCreatives, type Creative, type CreativeDealer, type CreativeFilter, type CreativeFormat,
} from '../../services/creatives';

const FILTERS: { id: CreativeFilter; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'ready', label: 'Ready' }, { id: 'posted', label: 'Posted' }, { id: 'blocked', label: 'Blocked' }];

/**
 * Design library §7 MyCreativesList: status Chips All · Ready · Posted · Blocked with counts, a format Segmented
 * All · Video · Banner · Print, then one Card of CreativeCard rows, newest first. Empty and filtered-empty states.
 */
export function MyCreativesList({ list, dealer, today, filter, onFilter, format, onFormat, onOpen, onMake }: {
  list: Creative[]; dealer: CreativeDealer; today: string; filter: CreativeFilter; onFilter: (f: CreativeFilter) => void;
  format: 'all' | CreativeFormat; onFormat: (f: 'all' | CreativeFormat) => void; onOpen: (c: Creative) => void; onMake?: () => void;
}) {
  const counts = creativeCounts(list, format, today, dealer);
  const rows = filterCreatives(list, filter, format, today, dealer);
  return (
    <View style={{ gap: space.md }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        {FILTERS.map((f) => <Chip key={f.id} label={f.label} count={String(counts[f.id])} on={filter === f.id} onPress={() => onFilter(f.id)} />)}
      </ScrollView>
      <Segmented<'all' | CreativeFormat> value={format} onChange={onFormat}
        options={[{ value: 'all', label: 'All' }, { value: 'video', label: 'Video' }, { value: 'banner', label: 'Banner' }, { value: 'print', label: 'Print' }]} />
      {!list.length ? (
        <Card>{onMake
          ? <EmptyState icon="movie-open-plus-outline" title="No creatives yet" body="Make your first offer video." action={{ label: 'Make offer video', icon: 'plus', onPress: onMake }} />
          : <EmptyState icon="movie-open-outline" title="No delivery videos yet" body="Start one from the Delivery video card on Home. With the customer's consent, a video is made for you." />}</Card>
      ) : !rows.length ? (
        <Card><EmptyState icon="filter-off-outline" title={`No ${filter === 'all' ? '' : filter + ' '}creatives here`} body="Try another filter." action={{ label: 'Show all', onPress: () => { onFilter('all'); onFormat('all'); } }} /></Card>
      ) : (
        <Card style={{ paddingVertical: 0 }}>
          {rows.map((c, i) => {
            const s = effectiveStatus(c, today, dealer);
            const ends = s.status === 'ready' ? endsInLabel(c, today) : null;
            return <CreativeCard key={c.id} c={c} status={s.status} reason={s.reason} extraPill={ends ? { label: ends, tone: 'warning' } : null} onPress={() => onOpen(c)} last={i === rows.length - 1} />;
          })}
        </Card>
      )}
    </View>
  );
}
