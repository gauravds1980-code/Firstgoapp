import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Share, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet } from '../components/Sheet';
import { ExampleTag } from '../components/business';
import { Banner, Button, Field, Icon, Pill, PressableScale, ReadOnlyRow, Text } from '../components/ui';
import { ToastView, useToast } from '../components/Toast';
import { ConsentCheckbox, CreativePreview, PrintExportSheet, Timeline, type TimelineItem } from '../components/library';
import { festivePaper, libraryVehicle } from '../services/festiveLibrary';
import type { PrintSizeId } from '../services/creatives';
import type { RootStackParamList } from '../navigation/types';
import { delay } from '../services/mock';
import {
  creativeTitle, DEALER_OFFER_LINE, bankText, festivalById, festiveCaption, PAPER, paperAllowed, VIDEO_STATUS_LABEL, type FestiveCreative, type PaperSize,
} from '../services/festive';
import { addCreative, moveSuggestion, patchCreative, recordAck } from '../state/festiveStore';
import { useFestiveContext } from '../state/useFestive';
import { festiveChrome, videoStatusTone } from '../theme/library';
import { colors, gutter, space } from '../theme/tokens';
import { haptic } from '../utils/haptics';

const MAKING_MS = 2200;
type PostStep = 'idle' | 'uploading' | 'processing' | 'publishing' | 'posted';
type Pending = 'share' | 'download' | null;

/**
 * v1.5.0 Feature 7 — Making → player for one festive creative (library §7 `VideoPlayer` + `VideoActionBar`, on ink).
 * Making auto-advances to Ready. Post to Instagram (gold) opens the publish sheet (caption prefilled, locked brand line
 * and bank text, the "I am posting this as my dealership" acknowledgement once per template version); Share and Download
 * (half width, no Confirm) need the same acknowledgement; Print… (banners) opens PrintExportSheet. Mock: nothing is
 * uploaded, the render and Instagram are simulated.
 */
export default function FestivePlayerScreen() {
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { params } = useRoute<RouteProp<RootStackParamList, 'FestivePlayer'>>();
  const { dealerId, mobile, dealer, local, now } = useFestiveContext();
  const c = local.creatives.find((x) => x.id === params.creativeId);
  const fest = c ? festivalById(c.festivalId) : undefined;
  const brand = c ? dealer.brands.find((b) => b.oemId === c.oemId) : undefined;
  const models = useMemo(() => (c && brand ? c.modelIds.map((id) => brand.models.find((m) => m.modelId === id)!).filter(Boolean) : []), [c, brand]);
  const { toast, show } = useToast();
  const [publishOpen, setPublishOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [ackTick, setAckTick] = useState(false);
  const [step, setStep] = useState<PostStep>('idle');
  const [igStatus, setIgStatus] = useState(dealer.instagram.status);
  const cap = useMemo(() => (c && fest && brand ? festiveCaption(fest, dealer, brand, models, c.offer) : null), [c, fest, brand, dealer, models]);
  const [caption, setCaption] = useState(cap?.editable ?? '');

  // Making: the mock render finishes and the player shows (auto-advance, no tap).
  useEffect(() => {
    if (c?.status !== 'rendering') return;
    const t = setTimeout(() => { patchCreative(dealerId, mobile, c.id, { status: 'ready' }); haptic.success(); }, MAKING_MS);
    return () => clearTimeout(t);
  }, [c?.status, c?.id, dealerId, mobile]);

  if (!c || !fest || !brand || !cap) {
    return (
      <View style={{ flex: 1, backgroundColor: festiveChrome.playerBg, paddingTop: insets.top, padding: gutter.screen, gap: space.md, justifyContent: 'center' }}>
        <Text variant="h3" color={festiveChrome.playerFg}>Creative not found</Text>
        <Button label="Open Festive videos" onPress={() => nav.navigate('FestiveVideos')} />
      </View>
    );
  }

  const acked = !!local.ack[c.templateId];
  const making = c.status === 'rendering';
  const blocked = c.status === 'blocked';
  const isBanner = c.format === 'banner';
  const fullCaption = `${caption}\n\n${cap.locked}`;
  const text = bankText(c.offer, models, brand);

  const doShare = async () => {
    try { await Share.share({ message: fullCaption, title: c.title }); } catch { /* the share sheet was closed */ }
    moveSuggestion(dealerId, mobile, c.festivalId, 'shared');
  };
  const doDownload = () => {
    haptic.success();
    show(isBanner ? 'Banner JPEG saved to your gallery' : 'Video saved to your gallery');
    moveSuggestion(dealerId, mobile, c.festivalId, 'downloaded');
  };
  const gate = (what: Exclude<Pending, null>) => {
    if (acked) { if (what === 'share') void doShare(); else doDownload(); return; }
    setAckTick(false);
    setPending(what);
  };
  const post = async () => {
    if (!acked) recordAck(dealerId, mobile, c.templateId, new Date());
    for (const s of ['uploading', 'processing', 'publishing'] as const) { setStep(s); await delay(700); }
    setStep('posted');
    patchCreative(dealerId, mobile, c.id, { status: 'posted' });
    moveSuggestion(dealerId, mobile, c.festivalId, 'shared');
    haptic.success();
  };
  // Feature 4's PrintExportSheet with the festive 300 dpi gate (official vehicle image sizes).
  const assetIds = models.map((m) => m.imageAssetId ?? '');
  const sizeGate = (id: PrintSizeId) => paperAllowed(festivePaper(id), assetIds);
  const okPapers = PAPER.filter((p) => paperAllowed(p.id, assetIds).ok);
  const checkLine = (id: PrintSizeId) => (okPapers.length ? `300 dpi at ${festivePaper(id)}. Vehicle images are large enough up to ${okPapers[okPapers.length - 1]!.id}.` : 'Vehicle images are too small for any paper size. Video and banner are still available.');
  const savePrint = (paper: string, file: 'pdf' | 'jpeg', share: boolean) => {
    const pc: FestiveCreative = { ...c, id: `${c.id}-P${paper.replace(/\W/g, '')}`, format: 'print', paper: paper as PaperSize, status: 'ready', title: creativeTitle(fest, c.offer, 'print', paper as PaperSize), createdAt: new Date().toISOString() };
    addCreative(dealerId, mobile, pc);
    setPrintOpen(false);
    // Same gate as Share / Download: the dealer acknowledgement, once per template version.
    gate(share ? 'share' : 'download');
    if (!share && acked) show(`${paper} ${file === 'pdf' ? 'print-ready PDF (PDF/X-4)' : 'JPEG, 300 dpi'} saved`);
  };
  const postSteps: TimelineItem[] = (['uploading', 'processing', 'publishing'] as const).map((s, i, arr) => {
    const at = arr.indexOf(step as typeof arr[number]);
    const state = step === 'posted' || (at > i) ? 'done' : at === i ? 'current' : 'future';
    return { key: s, title: s[0]!.toUpperCase() + s.slice(1), state };
  });

  return (
    <View style={{ flex: 1, backgroundColor: festiveChrome.playerBg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: gutter.screen, paddingVertical: space.xs }}>
        <PressableScale onPress={() => (nav.canGoBack() ? nav.goBack() : nav.navigate('FestiveVideos'))} accessibilityRole="button" accessibilityLabel="Close"
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={26} color={festiveChrome.playerFg} />
        </PressableScale>
        <Text variant="bodyStrong" color={festiveChrome.playerFg} style={{ flex: 1 }} numberOfLines={1}>{c.title}</Text>
        <Pill label={VIDEO_STATUS_LABEL[c.status]} tone={videoStatusTone[c.status]} />
      </View>
      <ScrollView contentContainerStyle={{ padding: gutter.screen, gap: space.md, alignItems: 'center', paddingBottom: Math.max(insets.bottom, space.md) }}>
        <ExampleTag />
        <View style={{ opacity: making ? 0.45 : 1 }}>
          <CreativePreview format={isBanner ? 'banner' : 'video'} bg={c.bg} headline={fest.greeting[c.lang === 'none' ? 'en' : c.lang] ?? fest.greeting.en ?? Object.values(fest.greeting)[0] ?? fest.name}
            message={c.message} vehicles={models} dealer={{ name: dealer.name, place: dealer.place, localName: dealer.localName, phone: dealer.phones[0] }} oem={brand.name}
            bankText={text} dealerOffer={c.offer ? DEALER_OFFER_LINE : undefined} width={220} />
        </View>
        {making ? <Text variant="bodyStrong" color={festiveChrome.playerFg} accessibilityLiveRegion="polite">{isBanner ? 'Making your banner…' : 'Making your video…'}</Text> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center' }}>
          <Pill label={`Template ${c.templateId}`} />
          <Pill label={c.offer ? 'Offer · rate and fee text' : 'Greeting · general bank line'} tone="info" />
          {!isBanner ? <Pill label={c.lang === 'none' ? 'No voice' : 'Piper voice'} /> : null}
        </View>
        {blocked ? <Banner tone="warning" title="Blocked" body="This creative can't be posted, shared or downloaded." /> : null}
        <View style={{ alignSelf: 'stretch', gap: space.sm }}>
          <Button label="Post to Instagram" icon="instagram" disabled={making || blocked} onPress={() => { setStep('idle'); setCaption(cap.editable); setAckTick(acked); setPublishOpen(true); }} />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label="Share" variant="secondary" icon="share-variant" disabled={making || blocked} onPress={() => gate('share')} style={{ flex: 1 }} />
            <Button label="Download" variant="secondary" icon="download" disabled={making || blocked} onPress={() => gate('download')} style={{ flex: 1 }} />
          </View>
          {isBanner ? <Button label="Print…" variant="secondary" icon="printer-outline" disabled={making || blocked} onPress={() => setPrintOpen(true)} /> : null}
        </View>
      </ScrollView>
      {toast ? <ToastView text={toast.text} tone={toast.tone} side={gutter.screen} bottom={Math.max(insets.bottom, space.sm) + space.sm} /> : null}

      {/* Acknowledgement before the first Share / Download of this template version. */}
      <Sheet visible={pending !== null} onClose={() => setPending(null)} title="Before you share" subtitle={c.title}
        footer={<Button label={pending === 'share' ? 'Share' : 'Download'} disabled={!ackTick} onPress={() => {
          recordAck(dealerId, mobile, c.templateId, new Date());
          const what = pending; setPending(null);
          if (what === 'share') void doShare(); else doDownload();
        }} />}>
        <ConsentCheckbox checked={ackTick} onChange={setAckTick} label="I am posting this as my dealership." caption={`Asked once for template ${c.templateId}. Saved with the time.`} />
      </Sheet>

      <Sheet visible={publishOpen} onClose={() => { if (step === 'idle' || step === 'posted') setPublishOpen(false); }} title="Post to Instagram"
        subtitle={`${c.title} · ${isBanner ? 'Image post' : 'Reel · 15 s'}`}
        footer={step === 'posted' ? <Button label="Done" onPress={() => setPublishOpen(false)} />
          : igStatus === 'connected' ? <>
            <Button label="Post to Instagram" disabled={!ackTick || step !== 'idle'} loading={step !== 'idle'} onPress={post} />
            <Button label="Copy caption" variant="secondary" onPress={() => show('Caption copied')} />
          </> : <>
            <Button label={igStatus === 'reconnect' ? 'Reconnect Instagram' : 'Connect Instagram'}
              onPress={() => { setIgStatus('connected'); show('Instagram connected (demo). Meta login opens in the browser.'); }} />
            <Button label="Share instead" variant="secondary" onPress={() => { setPublishOpen(false); gate('share'); }} />
          </>}>
        {step === 'posted' ? <Banner tone="success" title="Posted" body={`${c.title} is on ${dealer.instagram.handle ?? 'your account'}.`} /> : step !== 'idle' ? <Timeline items={postSteps} /> : <>
          {igStatus === 'reconnect' ? <Banner tone="warning" title="Instagram needs reconnecting" body="Reconnect to post. Your caption is kept." /> : null}
          {igStatus === 'none' ? <Banner tone="info" title="Instagram is not connected" body="Connect your dealership's account, or share instead." /> : null}
          {dealer.instagram.handle ? <ReadOnlyRow label="Posting as" value={dealer.instagram.handle} /> : null}
          <Field label="Caption" value={caption} onChangeText={setCaption} multiline maxLength={2200 - cap.locked.length - 2} />
          <View style={{ flexDirection: 'row', gap: space.xs, padding: space.sm, borderRadius: 8, borderWidth: 1.5, borderColor: festiveChrome.disclosureBorder, backgroundColor: festiveChrome.disclosureBg }}>
            <Icon name="lock" size={16} color={festiveChrome.lock} />
            <Text variant="caption" color={festiveChrome.disclosureText} style={{ flex: 1 }}>{cap.locked}</Text>
          </View>
          {!acked ? <ConsentCheckbox checked={ackTick} onChange={setAckTick} label="I am posting this as my dealership." caption={`Asked once for template ${c.templateId}.`} /> : null}
          <Text variant="caption" color={colors.textSecondary}>Demo: nothing is posted. Made {new Date(c.createdAt).toDateString() === now.toDateString() ? 'today' : c.createdAt.slice(0, 10)}.</Text>
        </>}
      </Sheet>

      <PrintExportSheet visible={printOpen} title={c.title} vehicles={models.map((m) => libraryVehicle(m, c.oemId))} sizeGate={sizeGate} checkLine={checkLine}
        initial={{ size: 'A4', file: 'pdf' }} onClose={() => setPrintOpen(false)}
        onDownload={(p, f) => savePrint(festivePaper(p), f, false)} onShare={(p, f) => savePrint(festivePaper(p), f, true)} />
    </View>
  );
}
