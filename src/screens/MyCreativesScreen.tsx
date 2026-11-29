import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { ExampleTag } from '../components/business';
import { Banner, Button } from '../components/ui';
import { useToast } from '../components/Toast';
import { MyCreativesList, PrintExportSheet } from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import { ackId, actionGate, modelById, PRINT_SIZES, type Creative, type CreativeFilter, type CreativeFormat, type VehicleModel } from '../services/creatives';
import { useApp } from '../state/AppState';
import { useAlertPrefs } from '../state/stores';
import { logLedger, todayIso, useCreativeDealer, useCreatives } from '../state/creativesStore';
import { useDelivery } from '../state/deliveryStore';
import { useFestiveContext } from '../state/useFestive';
import { isDeliveryCreativeId, mergedCreatives } from '../services/deliveryLibrary';
import { creativeKindVisible, FEATURES } from '../config/phases';

/**
 * v1.5.0 Feature 4 — My creatives (boom://creatives): every video, banner and print file. Status chips with counts, a
 * format filter, CreativeCard rows. Video and banner rows open the Player; print rows open the PrintExportSheet.
 * Feature 12: delivery videos, banners and posters (delivery store) sit in the same list and open the Player, which
 * runs their consent gate. Feature 7: festive greetings and offers (festive store) too; they open the festive player. Voice opens a row with "Ramesh ka video" (deliveryVoice.ts → VideoPlayer by name).
 */
export default function MyCreativesScreen() {
  const nav = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'MyCreatives'>>();
  const { session } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const dealer = useCreativeDealer(session?.mobile, dealerId);
  const library = useCreatives(session?.mobile, dealerId);
  const delivery = useDelivery(session);
  const festive = useFestiveContext();
  // 29 Nov 2026 FEATURES: offer / festive rows only while their flag is on; delivery videos always.
  const list = useMemo(() => mergedCreatives(library, delivery, { creatives: festive.local.creatives, dealer: festive.dealer }).filter((c) => creativeKindVisible(c.kind)), [library, delivery, festive.local.creatives, festive.dealer]);
  const isFestive = (id: string) => festive.local.creatives.some((x) => x.id === id);
  const today = useMemo(todayIso, []);
  const [filter, setFilter] = useState<CreativeFilter>(params?.filter ?? 'all');
  // A fresh open (Home card, voice) with a filter applies it even when this screen is already on the stack.
  useEffect(() => { if (params?.filter) setFilter(params.filter); }, [params?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const [format, setFormat] = useState<'all' | CreativeFormat>('all');
  const [print, setPrint] = useState<Creative | null>(null);
  const prefs = useAlertPrefs(dealerId);
  const toast = useToast();
  const pushOff = !prefs.push;
  // Festive rows open the festive player (its own publish and print flow); offer prints open the PrintExportSheet here.
  const open = (c: Creative) => (isFestive(c.id) ? nav.navigate('FestivePlayer', { creativeId: c.id })
    : c.format === 'print' && !isDeliveryCreativeId(delivery, c.id) ? setPrint(c) : nav.navigate('VideoPlayer', { id: c.id, at: Date.now() }));
  const withdrawal = delivery.alerts[0];
  const printModels = (print?.vehicles ?? []).map(modelById).filter((m): m is VehicleModel => !!m);
  const gate = print ? actionGate(print, today, dealer) : { ok: true as const };
  const out = (how: 'downloaded' | 'shared', size: string, file: string) => {
    if (!print) return;
    logLedger(dealerId, print.id, how, ackId(dealerId, print), `${size} ${file}`);
    setPrint(null);
    toast.show(`Demo: ${PRINT_SIZES.find((p) => p.id === size)?.label ?? size} ${file === 'pdf' ? 'PDF/X-4' : 'JPEG'} ${how === 'shared' ? 'share' : 'download'} simulated. Logged.`);
  };
  return (
    <JourneyScreen title={FEATURES.creatives ? 'My creatives' : 'Delivery videos'} assistant="creatives" showTerms={false} toast={toast.toast?.text} toastTone={toast.toast?.tone}
      footer={FEATURES.creatives ? <Button label="Make offer video" icon="plus" onPress={() => nav.navigate('OfferVideo', { at: Date.now() })} /> : undefined}>
      <View style={{ flexDirection: 'row' }}><ExampleTag /></View>
      {pushOff ? <Banner tone="info" icon="bell-outline" title="Turn on video alerts in Notification settings" body="The list here always updates. A push needs a development build." /> : null}
      {withdrawal ? <Banner tone="warning" icon="account-cancel" title={withdrawal.title} body="Posts on Instagram, files shared on WhatsApp and printed posters cannot be pulled back by us." /> : null}
      <MyCreativesList list={list} dealer={dealer} today={today} filter={filter} onFilter={setFilter} format={format} onFormat={setFormat} onOpen={open}
        onMake={FEATURES.creatives ? () => nav.navigate('OfferVideo', { at: Date.now() }) : undefined} />
      <PrintExportSheet visible={!!print} title={print?.title ?? ''} vehicles={printModels} offerEnds={print?.offerEnds} initial={{ size: print?.printSize, file: print?.printFile }}
        blockedReason={gate.ok ? undefined : gate.reason} onClose={() => setPrint(null)} onDownload={(s, f) => out('downloaded', s, f)} onShare={(s, f) => out('shared', s, f)} />
    </JourneyScreen>
  );
}
