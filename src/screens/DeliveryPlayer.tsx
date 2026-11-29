import { FEATURES } from '../config/phases';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { RouteProp, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Banner, Button, Card } from '../components/ui';
import { ConsentCheckbox, InstagramPublishSheet, PrintExportSheet, VideoActionBar, VideoPlayer } from '../components/library';
import { ToastView, useToast } from '../components/Toast';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppState';
import { setIgState, useCreativeDealer } from '../state/creativesStore';
import { creativeById, nowIso, updateDelivery, useDelivery, withdrawDeliveryConsent } from '../state/deliveryStore';
import {
  actOnCreative, BLOCKED_LABEL, checkGate, creativeTitle, displayName, filterCreatives, findCreativeForName, fmtShort,
  GATE_MESSAGE, instagramCaption, NAME_LEVEL_PILL, oemFor, paperAvailability, PAPER_SIZES, STATUS_LABEL,
  TEMPLATE, voiceOver, withPostingAck, type DeliveryCreative, type LedgerAction,
} from '../services/deliveryCreatives';
import { deliveryAsCreative } from '../services/deliveryLibrary';
import type { PrintSizeId } from '../services/creatives';
import { videoStatusTone } from '../theme/library';
import { space } from '../theme/tokens';
import { haptic } from '../utils/haptics';
import { speak } from '../voice/piper';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { useVoiceStep } from '../voice/useAutoAdvance';
import { creativePropsFor } from './DeliveryCreativeScreen';

/**
 * Feature 12 Player for a delivery creative (rendered by VideoPlayerScreen for boom://videos/:id when the id is a
 * delivery creative, or with no id): the class C creative with its consent pills, then feature 4's VideoActionBar —
 * Post to Instagram (gold), Share, Download and Print… (banner). Every action goes through the consent gate and writes
 * a ledger row against the consent id. A Blocked creative has no player: a warning Banner with the reason and "Back to
 * My creatives". No id → the newest ready creative. "Ramesh ka video" opens by first name (voice draft). Instagram
 * connection and the publish sheet are feature 4's (one Instagram account per dealer).
 */
export function DeliveryPlayer() {
  const nav = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'VideoPlayer'>>();
  const { session } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const state = useDelivery(session);
  const igDealer = useCreativeDealer(session?.mobile, dealerId);
  const draft = useVoiceDraft();
  const focused = useIsFocused();
  const toast = useToast();

  // Which creative: route id → spoken name → newest ready.
  const [spokenId, setSpokenId] = useState<string | undefined>();
  // A new open (route `at`) forgets the spoken pick. Declared before the voice effect so a spoken name wins on mount.
  useEffect(() => { setSpokenId(undefined); }, [route.params?.at]);
  useEffect(() => {
    if (!draft || !focused || draft.filter !== 'dv_openVideo') return;
    const name = voiceDraft.consume()?.slots.customerName;
    const hit = name ? findCreativeForName(state, name) : undefined;
    if (hit) setSpokenId(hit.id); else toast.show(`No delivery creative for ${name ?? 'that name'}.`, 'error');
  }, [draft, focused]); // eslint-disable-line react-hooks/exhaustive-deps
  const c: DeliveryCreative | undefined = creativeById(state, spokenId ?? route.params?.id)
    ?? filterCreatives(state.creatives, 'ready', 'all').find((x) => x.status === 'ready');

  const [sheet, setSheet] = useState<'post' | 'print' | null>(null);
  const [ack, setAck] = useState(!!state.postingAck && state.postingAck.templateVersion === TEMPLATE.version);
  const [busy, setBusy] = useState<'share' | 'download' | null>(null);

  const f = c ? state.files[c.loanId] : undefined;
  const consent = c ? state.consents[c.loanId] : undefined;
  const props = useMemo(() => (c ? creativePropsFor(state, c.loanId, c.nameLevel, c.slots) : null), [state, c]);
  const oem = f ? oemFor(f.vehicle, state.dealer) : null;
  const name = f && c ? displayName(f.applicant, c.nameLevel) : null;
  const cap = f && oem ? instagramCaption({ name, vehicle: f.vehicle, dealer: state.dealer, oem }) : null;
  const asLibrary = useMemo(() => (c ? deliveryAsCreative(state, c) : null), [state, c]);

  // The gate for Post / Share / Download, ignoring the one-time posting tick (it is asked inside the sheet).
  const gateFor = (action: 'post' | 'share' | 'download') => {
    if (!c) return { ok: false as const, reason: 'NOT_READY' as const };
    const withAck = state.postingAck ? state : withPostingAck(state, nowIso());
    return checkGate(withAck, { action, loanId: c.loanId, format: c.format, nameLevel: c.nameLevel, creative: c });
  };
  const g = gateFor('share');
  const blockedReason = !c || c.status === 'blocked' ? undefined : g.ok ? undefined : GATE_MESSAGE[g.reason];

  const act = (action: Exclude<LedgerAction, 'render'>, detail?: string): boolean => {
    if (!c) return false;
    let ok = false;
    updateDelivery(session, (s) => {
      const r = actOnCreative(s, { id: c.id, action, at: nowIso(), detail });
      ok = r.gate.ok;
      if (!r.gate.ok) toast.show(GATE_MESSAGE[r.gate.reason], 'error');
      return r.gate.ok ? r.state : s;
    });
    return ok;
  };
  const ackOnFile = state.postingAck?.templateVersion === TEMPLATE.version;
  const giveAck = (v: boolean) => { setAck(v); if (v) updateDelivery(session, (s) => withPostingAck(s, nowIso())); };
  const shareOrDownload = (kind: 'share' | 'download', detail?: string) => {
    if (!ackOnFile) { haptic.error(); toast.show(GATE_MESSAGE.NO_ACK, 'error'); return; }
    setBusy(kind);
    setTimeout(() => {
      setBusy(null);
      if (act(kind, detail)) { haptic.success(); toast.show(kind === 'share' ? 'Shared. Saved against the customer’s consent.' : 'Saved to your phone. Saved against the customer’s consent.'); }
    }, 400);
  };
  const openPost = () => {
    const pg = gateFor('post');
    if (!pg.ok) { haptic.error(); toast.show(GATE_MESSAGE[pg.reason], 'error'); return; }
    setSheet('post');
  };

  // Voice: "post karo" / "share karo" / "download karo" / "poster print karo" / "banner banao".
  useEffect(() => {
    if (!draft || !focused || !draft.filter?.startsWith('dv_') || draft.filter === 'dv_openVideo' || !c) return;
    const k = voiceDraft.consume()?.filter;
    if (k === 'dv_post') { if (c.format === 'print') toast.show('A poster is never posted to Instagram.', 'error'); else openPost(); }
    else if (k === 'dv_share') shareOrDownload('share');
    else if (k === 'dv_download') shareOrDownload('download');
    else if (k === 'dv_print') { if (c.format === 'banner') setSheet('print'); else toast.show('Print is made from a banner.', 'error'); }
    else if (k === 'dv_banner') nav.navigate('DeliveryCreative', { loanId: c.loanId, format: 'banner' });
  }, [draft, focused, c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const playable = !!c && c.status !== 'blocked' && !!props;
  useVoiceStep(focused && playable && c!.format !== 'print' ? { route: 'VideoPlayer', cta: { id: 'post', label: 'Post to Instagram', destructive: false, enabled: !blockedReason, hint: blockedReason, press: openPost } } : null);

  const back = () => { if (nav.canGoBack()) nav.goBack(); else nav.navigate('MyCreatives'); };

  if (!c) {
    return (
      <JourneyScreen title="Player" assistant="creatives" footer={<Button label={FEATURES.creatives ? 'Back to My creatives' : 'Back to Delivery videos'} variant="secondary" onPress={() => nav.navigate('MyCreatives')} />}>
        <Banner tone="info" title="Nothing ready to play yet" body="A delivery video appears here once it is made from a delivery photo." />
      </JourneyScreen>
    );
  }
  if (c.status === 'blocked' || !props) {
    const reason = c.blocked ?? 'NO_CONSENT';
    const body = reason === 'NO_CONSENT' ? 'No video. The customer did not agree to a photo and video when they gave the OTP.'
      : reason === 'CONSENT_WITHDRAWN' ? 'The customer withdrew consent. The video, banner, poster files and the photo copy were deleted. Please remove any posts and any posters.'
      : GATE_MESSAGE[reason];
    return (
      <JourneyScreen title={creativeTitle(state, c)} assistant="creatives" footer={<Button label={FEATURES.creatives ? 'Back to My creatives' : 'Back to Delivery videos'} variant="secondary" onPress={() => nav.navigate('MyCreatives')} />}>
        <Banner tone="warning" title={BLOCKED_LABEL[reason]} body={body} />
      </JourneyScreen>
    );
  }

  const pills = [
    consent && consent.status === 'active' ? { label: `Customer consent · ${fmtShort(consent.timestamp)}`, tone: 'success' as const } : { label: 'No customer consent', tone: 'warning' as const },
    { label: NAME_LEVEL_PILL[c.nameLevel], tone: 'neutral' as const },
    { label: 'No loan details', tone: 'neutral' as const },
  ];
  // Print: the 300 dpi gate comes from the live photo (not the vehicle images).
  const sizes = f?.photo ? paperAvailability(f.photo) : [];
  const sizeGate = (id: PrintSizeId) => sizes.find((x) => x.size.id === id) ?? { ok: false, reason: 'No live photo to print' };
  const largest = [...sizes].reverse().find((x) => x.ok)?.size.label;
  const checkLine = (id: PrintSizeId) => `300 dpi at ${PAPER_SIZES.find((p) => p.id === id)?.label ?? id}. ${largest ? `The live photo is large enough up to ${largest}.` : 'The live photo is too small to print.'}`;
  const postLabel = igDealer.instagram.state === 'none' ? 'Connect Instagram' : 'Post to Instagram';
  return (
    <View style={{ flex: 1 }}>
      <VideoPlayer title={creativeTitle(state, c)} status={{ label: STATUS_LABEL[c.status], tone: videoStatusTone[c.status] }} format={c.format} c={props}
        deleted={c.filesDeleted} pills={pills} onClose={back} onNarrate={f ? () => { void speak(voiceOver(f.applicant, f.vehicle)); } : undefined}
        caption="Every post, share and download is saved against the customer's consent.">
        {!ackOnFile && !blockedReason && c.status !== 'rendering' ? (
          <Card style={{ paddingVertical: space.xxs }}>
            <ConsentCheckbox checked={ack} onChange={giveAck} label="I am posting this as my dealership." caption="Asked once per template version. Needed for Post, Share and Download." />
          </Card>
        ) : null}
        <VideoActionBar format={c.format} blockedReason={c.status === 'rendering' ? 'Making video…' : blockedReason} postLabel={postLabel}
          onPost={openPost} onShare={() => shareOrDownload('share')} onDownload={() => shareOrDownload('download')}
          onPrint={c.format === 'banner' ? () => setSheet('print') : undefined} busy={busy} />
        {consent?.status === 'active' ? (
          <Button label="Demo: customer withdraws consent" icon="account-cancel" variant="secondary" onPress={() => { withdrawDeliveryConsent(session, c.loanId); haptic.warning(); }} style={{ marginTop: space.xs }} />
        ) : null}
      </VideoPlayer>
      {sheet === 'post' && cap && asLibrary ? (
        <InstagramPublishSheet visible creative={asLibrary} dealer={igDealer} acked={ackOnFile} onAck={() => giveAck(true)} onClose={() => setSheet(null)}
          caption={{ editable: `${cap.opening}\n\n${cap.hashtags}`, locked: cap.locked }}
          onConnect={() => { setIgState(dealerId, 'connected'); toast.show('Instagram connected (demo).'); }}
          onShareInstead={() => { setSheet(null); shareOrDownload('share'); }}
          onPosted={() => { if (act('post', `${igDealer.instagram.handle ?? ''}`)) haptic.success(); else { haptic.error(); setSheet(null); } }} />
      ) : null}
      <PrintExportSheet visible={sheet === 'print'} title={creativeTitle(state, c)} vehicles={[]} sizeGate={sizeGate} checkLine={checkLine}
        initial={{ size: 'A4', file: 'pdf' }} onClose={() => setSheet(null)}
        onDownload={(size, file) => { if (act('print', `${size} ${file}`)) { haptic.success(); setSheet(null); toast.show(`${size} poster saved. Saved against the customer’s consent.`); } }}
        onShare={(size, file) => { if (act('print', `${size} ${file} share`)) { haptic.success(); setSheet(null); toast.show(`${size} poster shared.`); } }} />
      {toast.toast ? <ToastView text={toast.toast.text} tone={toast.toast.tone} bottom={space.xl * 3} side={space.md} /> : null}
    </View>
  );
}
