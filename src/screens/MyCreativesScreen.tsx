import React, { useEffect, useState } from 'react';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Banner } from '../components/ui';
import { MyCreativesList, type CreativeCardModel } from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppState';
import { useDelivery } from '../state/deliveryStore';
import {
  BLOCKED_LABEL, creativeTitle, filterCreatives, fmtShort, FORMAT_LABEL, statusCounts, STATUS_LABEL,
  type DeliveryCreative, type DeliveryState, type FormatFilter, type StatusFilter,
} from '../services/deliveryCreatives';
import { creativePropsFor } from './DeliveryCreativeScreen';

/** One CreativeCard row. Blocked rows: reason in words, plain placeholder (no photo), no consent pill. */
export function creativeCardModel(s: DeliveryState, c: DeliveryCreative): CreativeCardModel {
  const when = c.status === 'posted' && c.postedAt ? `posted ${fmtShort(c.postedAt)}` : fmtShort(c.readyAt ?? c.createdAt);
  return {
    id: c.id,
    title: creativeTitle(s, c),
    caption: `${FORMAT_LABEL[c.format]} · ${c.status === 'ready' ? 'Ready to post' : when}`,
    format: c.format,
    status: c.status,
    statusLabel: STATUS_LABEL[c.status],
    blockedLabel: c.blocked ? BLOCKED_LABEL[c.blocked] : undefined,
    extraPill: c.status !== 'blocked' ? 'Consent on file' : undefined,
    thumb: c.status !== 'blocked' && !c.filesDeleted ? creativePropsFor(s, c.loanId, c.nameLevel, c.slots) ?? undefined : undefined,
  };
}

/**
 * Feature 12 (with feature 4's list): My creatives — Ready · Posted · Blocked, and Video · Banner · Print. Voice opens a
 * row with "Ramesh ka video" (deliveryVoice.ts → VideoPlayer by name).
 */
export default function MyCreativesScreen() {
  const nav = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'MyCreatives'>>();
  const { session } = useApp();
  const state = useDelivery(session);
  const [status, setStatus] = useState<StatusFilter>(route.params?.status ?? 'all');
  const [format, setFormat] = useState<FormatFilter>('all');
  useEffect(() => { if (route.params?.status) setStatus(route.params.status); }, [route.params?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = filterCreatives(state.creatives, status, format);
  const alert = state.alerts[0];
  return (
    <JourneyScreen title="My creatives" assistant="home">
      <MyCreativesList rows={rows.map((c) => creativeCardModel(state, c))} counts={statusCounts(state.creatives)} status={status} format={format}
        onStatus={setStatus} onFormat={setFormat} onOpen={(id) => nav.navigate('VideoPlayer', { id, at: Date.now() })}
        banner={alert ? <Banner tone="warning" title={alert.title} body="Posts on Instagram, files shared on WhatsApp and printed posters cannot be pulled back by us." /> : undefined} />
    </JourneyScreen>
  );
}
