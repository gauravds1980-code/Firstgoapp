import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, ScrollView, Share, View, useWindowDimensions } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banner, Button, Icon, Pill, PressableScale, Text } from '../components/ui';
import { ToastView, useToast } from '../components/Toast';
import { CreativeFrame, InstagramPublishSheet, PrintExportSheet, sceneAt, scenesFor, VideoActionBar } from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import {
  actionGate, ackId, buildCaption, fmtDay, modelById, OEMS, PRINT_SIZES, schemeById, type Creative, type PrintSizeId, type VehicleModel,
} from '../services/creatives';
import { useApp } from '../state/AppState';
import { addCreatives, logLedger, patchCreative, recordAck, setIgState, todayIso, useCreativeDealer, useCreatives, useCreativesState } from '../state/creativesStore';
import { creativeTone, VIDEO_STATUS_LABEL, videoStatusTone } from '../theme/library';
import { effectiveStatus } from '../services/creatives';
import { gutter, space, touch } from '../theme/tokens';
import { useDelivery } from '../state/deliveryStore';
import { isDeliveryCreativeId } from '../services/deliveryLibrary';
import { useVoiceDraft } from '../voice/voiceDraft';
import { DeliveryPlayer } from './DeliveryPlayer';
import { FEATURES } from '../config/phases';
import { FeatureOff } from '../components/FeatureOff';

const DURATION = 20;
const mmss = (t: number) => `0:${String(Math.floor(t)).padStart(2, '0')}`;

/**
 * v1.5.0 Feature 4 — VideoPlayer (library §7): full-screen on ink with inverse labels. Top row: close, title, status pill.
 * The creative (video: the five scenes over 20 s with play / seek / mute; banner: the 4:5 still), context pills (valid
 * till, template), then VideoActionBar. Post opens InstagramPublishSheet; Share opens the phone share sheet; Download
 * saves; Print… opens PrintExportSheet. Every Post, Share and Download writes a ledger row. DEMO: the scenes are drawn
 * live from the template on the phone (the real MP4 / JPEG comes from the server render); Download and Instagram are
 * simulated.
 *
 * v1.5.0 Feature 12: a delivery creative id (or no id) renders DeliveryPlayer instead — same VideoActionBar, publish and
 * print sheets, with the delivery consent gate and ledger.
 */
export default function VideoPlayerScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'VideoPlayer'>>();
  const { session } = useApp();
  const delivery = useDelivery(session);
  const draft = useVoiceDraft();
  // "Ramesh ka video" while an offer creative is open: the delivery player takes over and resolves the name.
  const [spoken, setSpoken] = useState(false);
  useEffect(() => { setSpoken(false); }, [params?.at]);
  useEffect(() => { if (draft?.filter === 'dv_openVideo') setSpoken(true); }, [draft]);
  if (spoken || !params?.id || isDeliveryCreativeId(delivery, params.id)) return <DeliveryPlayer />;
  // 29 Nov 2026 FEATURES: offer (and feature-4 festive) creatives are switched off; delivery videos stay above.
  return FEATURES.creatives ? <OfferPlayer /> : <FeatureOff />;
}

/** Feature 4 player (offer and festive creatives, creatives store). */
function OfferPlayer() {
  const nav = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'VideoPlayer'>>();
  const { session } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const dealer = useCreativeDealer(session?.mobile, dealerId);
  const list = useCreatives(session?.mobile, dealerId);
  const st = useCreativesState(dealerId);
  const c = list.find((x) => x.id === params?.id);
  const today = useMemo(todayIso, []);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const toast = useToast();
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [sheet, setSheet] = useState<'post' | 'print' | null>(null);
  const [trackW, setTrackW] = useState(1);
  const viewed = useRef(false);

  useEffect(() => { if (c && !viewed.current) { viewed.current = true; logLedger(dealerId, c.id, 'viewed', null); } }, [c, dealerId]);
  useEffect(() => {
    if (!playing) return;
    const i = setInterval(() => setT((x) => { if (x + 0.25 >= DURATION) { setPlaying(false); return DURATION; } return x + 0.25; }), 250);
    return () => clearInterval(i);
  }, [playing]);

  if (!c) {
    return (
      <View style={{ flex: 1, backgroundColor: creativeTone.playerBg, paddingTop: insets.top + space.lg, padding: gutter.screen, gap: space.md }}>
        <Text variant="h2" color={creativeTone.playerFg}>Creative not found</Text>
        <Button label="Back" variant="secondary" onPress={() => nav.goBack()} />
      </View>
    );
  }
  const models = c.vehicles.map(modelById).filter((m): m is VehicleModel => !!m);
  const scheme = c.schemeId ? schemeById(c.schemeId) : undefined;
  const status = effectiveStatus(c, today, dealer);
  const gate = actionGate(c, today, dealer);
  const ack = ackId(dealerId, c);
  const isVideo = c.format === 'video';
  const frameW = Math.min(width - gutter.screen * 2, (height - insets.top - 420) * (isVideo ? 9 / 16 : 0.8), 380);
  const scene = isVideo ? sceneAt(t, models.length) : 'banner';
  const caption = (() => { try { return buildCaption(c, dealer); } catch { return null; } })();

  const share = async () => {
    if (!gate.ok || !caption) return;
    // Demo: React Native Share with the caption (expo-sharing would attach the MP4 / JPEG; it needs a new build).
    const res = await Share.share({ message: `${caption.editable}\n\n${caption.locked.join('\n')}` });
    if (res.action !== Share.dismissedAction) { logLedger(dealerId, c.id, 'shared', ack); toast.show('Shared. Logged.'); }
  };
  const download = () => {
    if (!gate.ok) return;
    logLedger(dealerId, c.id, 'downloaded', ack, isVideo ? 'mp4' : 'jpeg');
    toast.show(`Demo: ${isVideo ? 'MP4' : 'JPEG'} download simulated (needs expo-media-library). Logged.`);
  };
  const printOut = (size: PrintSizeId, file: 'pdf' | 'jpeg', how: 'downloaded' | 'shared') => {
    const label = PRINT_SIZES.find((p) => p.id === size)!.label;
    const print: Creative = { ...c, id: `${c.id}-print-${size}-${file}`, format: 'print', printSize: size, printFile: file, title: `${c.title} · ${label} poster`, createdOn: today, status: 'ready', postedUrl: undefined };
    addCreatives(dealerId, [print]);
    logLedger(dealerId, print.id, how, ack, `${size} ${file}`);
    setSheet(null);
    toast.show(`Demo: ${label} ${file === 'pdf' ? 'PDF/X-4' : 'JPEG'} ${how === 'shared' ? 'share' : 'download'} simulated. Saved in My creatives.`);
  };
  const seek = (x: number) => { setT(Math.max(0, Math.min(DURATION - 0.01, (x / trackW) * DURATION))); };

  return (
    <View style={{ flex: 1, backgroundColor: creativeTone.playerBg }}>
      <View style={{ paddingTop: insets.top + space.xs, paddingHorizontal: gutter.screen, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <PressableScale onPress={() => nav.goBack()} accessibilityRole="button" accessibilityLabel="Close" style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={28} color={creativeTone.playerFg} />
        </PressableScale>
        <Text variant="bodyStrong" color={creativeTone.playerFg} numberOfLines={2} style={{ flex: 1 }}>{c.title}</Text>
        <Pill label={VIDEO_STATUS_LABEL[status.status]} tone={videoStatusTone[status.status]} />
      </View>
      <ScrollView contentContainerStyle={{ padding: gutter.screen, gap: space.md, paddingBottom: insets.bottom + space.lg }}>
        <View style={{ alignItems: 'center' }}>
          <CreativeFrame key={scene} width={frameW} scene={scene} dealer={{ name: c.dealerName || dealer.name, place: c.dealerPlace, localName: dealer.localName, phones: dealer.phones, logo: dealer.logo }}
            oem={c.brand ? OEMS[c.brand].name : null} vehicles={models.map((model) => ({ model, scheme }))} showEmi={c.showEmi && !!scheme}
            headline={c.headline} offerLine={c.offerLine} subText={c.subText} visualId={c.visualId} badges={c.badges} offerEnds={c.offerLine ? c.offerEnds : undefined}
            mood={c.mood ?? { palette: 'brandRed', music: 'upbeat', energy: 'medium' }} />
        </View>
        {isVideo ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <PressableScale onPress={() => { if (t >= DURATION) setT(0); setPlaying((p) => !p); }} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={playing ? 'pause' : 'play'} size={30} color={creativeTone.playerFg} />
            </PressableScale>
            <Text variant="label" color={creativeTone.playerFg} style={{ fontVariant: ['tabular-nums'] }}>{mmss(t)} / {mmss(DURATION)}</Text>
            <PressableScale onPress={(e) => seek(e.nativeEvent.locationX)} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)} accessibilityRole="adjustable" accessibilityLabel={`Seek, ${scenesFor(models.length).find((s) => s.id === scene)?.label}`}
              haptics={false} style={{ flex: 1, height: touch.min, justifyContent: 'center' }}>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: creativeTone.seekTrack }}>
                <View style={{ width: `${(t / DURATION) * 100}%`, height: 4, borderRadius: 2, backgroundColor: creativeTone.seekFill }} />
              </View>
            </PressableScale>
            <PressableScale onPress={() => setMuted((m) => !m)} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'} style={{ width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={muted ? 'volume-off' : 'volume-high'} size={24} color={creativeTone.playerFg} />
            </PressableScale>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center' }}>
          {c.offerEnds ? <Pill label={`Offer valid till ${fmtDay(c.offerEnds)}`} tone="warning" /> : null}
          <Pill label={`Template ${c.templateId} v${c.templateVersion} · ${c.format === 'video' ? 'Video' : c.format === 'banner' ? 'Banner' : 'Print'}`} tone="neutral" />
        </View>
        {isVideo ? <Text variant="caption" color={creativeTone.playerFg} style={{ textAlign: 'center' }}>Demo preview drawn on the phone. The rendered MP4 carries the {c.voice === 'none' ? 'music' : c.voice === 'hinglish' ? 'Hinglish voice-over' : 'English voice-over'}.</Text> : null}
        {status.status === 'rendering' ? <Banner tone="info" icon="progress-clock" title="Making video" body="This takes about a minute. You can leave this screen." /> : null}
        {status.status === 'posted' && c.postedUrl ? (
          <View style={{ gap: space.xs }}>
            <Button label="View on Instagram" icon="instagram" onPress={() => Linking.openURL(c.postedUrl!)} />
            <View style={{ flexDirection: 'row', gap: space.xs }}>
              <View style={{ flex: 1 }}><Button label="Share" variant="secondary" icon="share-variant" onPress={share} disabled={!gate.ok} /></View>
              <View style={{ flex: 1 }}><Button label="Download" variant="secondary" icon="download" onPress={download} disabled={!gate.ok} /></View>
            </View>
          </View>
        ) : (
          <VideoActionBar format={c.format} blockedReason={gate.ok ? undefined : gate.reason}
            postLabel={dealer.instagram.state === 'none' ? 'Connect Instagram' : 'Post to Instagram'}
            onPost={() => setSheet('post')} onShare={share} onDownload={download} onPrint={() => setSheet('print')} />
        )}
      </ScrollView>
      {sheet === 'post' ? (
        <InstagramPublishSheet visible creative={c} dealer={dealer} acked={!!st.acks[ack]} onAck={() => recordAck(dealerId, ack)} onClose={() => setSheet(null)}
          onConnect={() => { setIgState(dealerId, 'connected'); toast.show('Demo: Instagram connected (simulated sign-in).'); }}
          onShareInstead={() => { setSheet(null); void share(); }}
          onPosted={(url) => { patchCreative(dealerId, c.id, { status: 'posted', postedUrl: url }); logLedger(dealerId, c.id, 'posted', ack); }} />
      ) : null}
      <PrintExportSheet visible={sheet === 'print'} title={c.title} vehicles={models} offerEnds={c.offerEnds} blockedReason={gate.ok ? undefined : gate.reason} onClose={() => setSheet(null)}
        onDownload={(s, f) => printOut(s, f, 'downloaded')} onShare={(s, f) => printOut(s, f, 'shared')} />
      {toast.toast ? <ToastView text={toast.toast.text} tone={toast.toast.tone} side={gutter.screen} bottom={insets.bottom + space.lg} /> : null}
    </View>
  );
}
