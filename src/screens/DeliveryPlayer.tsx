import { FEATURES } from '../config/phases';
import { DEMO_HIDE_CREATIVES } from '../config/demo';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { useZippyHidden, ZippyAvoid } from '../components/assistant/zippyAvoid';
import { RouteProp, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Banner, Button, Icon, Text, type IconName } from '../components/ui';
import { InstagramPublishSheet, PrintExportSheet, VideoActionBar, VideoPlayer } from '../components/library';
import { ToastView, useToast } from '../components/Toast';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppState';
import { setIgState, useCreativeDealer } from '../state/creativesStore';
import { creativeById, nowIso, updateDelivery, useDelivery } from '../state/deliveryStore';
import {
  actOnCreative, BLOCKED_LABEL, checkGate, consentActive, creativeTitle, displayName, filterCreatives, findCreativeForName, fmtStamp,
  fileCategory, GATE_MESSAGE, instagramCaption, oemFor, paperAvailability, PAPER_SIZES, STATUS_LABEL,
  TEMPLATE, voiceOver, withPostingAck, type DeliveryCreative, type LedgerAction, type NameLevel,
} from '../services/deliveryCreatives';
import { deliveryAsCreative } from '../services/deliveryLibrary';
import type { PrintSizeId } from '../services/creatives';
import { videoStatusTone } from '../theme/library';
import { colors, space } from '../theme/tokens';
import { MIC_DISC, MIC_GAP } from '../voice/micDock';
import { useVoiceMicAnchor } from '../voice/VoiceMic';
import { haptic } from '../utils/haptics';
import { speak } from '../voice/piper';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { useVoiceStep } from '../voice/useAutoAdvance';
import { creativePropsFor } from './DeliveryCreativeScreen';
import { DEMO_MODE } from '../config/phases';
import { downloadDeliveryVideo, shareDeliveryVideo } from '../components/library/deliveryExport';
import { useDeliveryExit } from '../components/DeliveryEntryCard';

/** Consent sheet copy: which name the creative shows. */
const NAME_SHOWN: Record<NameLevel, string> = { first: 'first name only', initial: 'first name + initial only', full: 'full name (the customer allowed it)' };

/**
 * Feature 12 Player for a delivery creative (rendered by VideoPlayerScreen for boom://videos/:id when the id is a
 * delivery creative, or with no id). hero-template-153 layout B: the creative fills most of the screen (Hero vehicles:
 * the v5 ride template), a Consent chip in the header opens the consent sheet, a thin play strip, then the bottom bar —
 * Instagram (gold), Share, Download (and Print for banners). The voice mic is pinned above the strip + bar, over the
 * video's lower right. "I am posting this as my dealership" is asked once: inside the Instagram sheet, or in a small
 * sheet before the first Share / Download. Every action goes through the consent gate and writes a ledger row against
 * the consent id. A Blocked creative has no player: a warning Banner with the reason and "Back to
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
  // Full-screen player: floating Zippy would sit on the play strip / action bar, so it is hidden on this route while the
  // player is mounted (restored on unmount; Home and other routes keep it). The voice mic stays.
  useZippyHidden(true);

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

  const [sheet, setSheet] = useState<'post' | 'print' | 'consent' | 'ack' | null>(null);
  const [pendingAct, setPendingAct] = useState<'share' | 'download' | null>(null);
  const [busy, setBusy] = useState<'share' | 'download' | null>(null);
  // Height of the play strip + action bar from the window bottom: the voice mic sits MIC_GAP above it (over the video).
  const [bottomH, setBottomH] = useState(0);
  useVoiceMicAnchor(focused && bottomH > 0 ? bottomH + MIC_GAP : null);

  const f = c ? state.files[c.loanId] : undefined;
  const consent = c ? state.consents[c.loanId] : undefined;
  const props = useMemo(() => (c ? creativePropsFor(state, c.loanId, c.nameLevel, c.slots) : null), [state, c]);
  const oem = f ? oemFor(f.vehicle, state.dealer) : null;
  const name = f && c ? displayName(f.applicant, c.nameLevel) : null;
  const cap = f && oem ? instagramCaption({ name, vehicle: f.vehicle, dealer: state.dealer, oem, category: fileCategory(f) }) : null;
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
  const giveAck = () => { updateDelivery(session, (s) => withPostingAck(s, nowIso())); };
  const shareOrDownload = (kind: 'share' | 'download', detail?: string, acked = ackOnFile) => {
    // Not acknowledged yet: ask once in a small sheet, then carry on with this action.
    if (!acked) { setPendingAct(kind); setSheet('ack'); return; }
    setBusy(kind);
    if (DEMO_MODE && c) {
      // v1.5.9-demo: Share opens the phone's share sheet with the caption; Download copies the bundled video (Elisha) out
      // of the app. Gate first (no sheet for a blocked creative), the ledger row only when it went through.
      const pre = gateFor(kind);
      if (!pre.ok) { setBusy(null); haptic.error(); toast.show(GATE_MESSAGE[pre.reason], 'error'); return; }
      const text = cap ? `${cap.opening}\n\n${cap.hashtags}\n\n${cap.locked.join('\n')}` : creativeTitle(state, c);
      void (kind === 'share' ? shareDeliveryVideo(text) : downloadDeliveryVideo({ loanId: c.loanId, prerendered: !!props?.prerendered }))
        .then((r) => {
          setBusy(null);
          if (r.ok && act(kind, detail)) { haptic.success(); toast.show(r.text); } else if (!r.ok) toast.show(r.text, r.tone);
        });
      return;
    }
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
    if (!draft || !focused || !draft.filter?.startsWith('dv_') || draft.filter === 'dv_openVideo' || !c || draft.filter === 'dv_entry') return;
    const k = voiceDraft.consume()?.filter;
    if (k === 'dv_post') { if (c.format === 'print') toast.show('A poster is never posted to Instagram.', 'error'); else openPost(); }
    else if (k === 'dv_share') shareOrDownload('share');
    else if (k === 'dv_download') shareOrDownload('download');
    else if (k === 'dv_print') { if (c.format === 'banner') setSheet('print'); else toast.show('Print is made from a banner.', 'error'); }
    else if (k === 'dv_banner') nav.navigate('DeliveryCreative', { loanId: c.loanId, format: 'banner' });
  }, [draft, focused, c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const playable = !!c && c.status !== 'blocked' && !!props;
  useVoiceStep(focused && playable && c!.format !== 'print' ? { route: 'VideoPlayer', cta: { id: 'post', label: 'Post to Instagram', destructive: false, enabled: !blockedReason, hint: blockedReason, press: openPost } } : null);

  // v1.5.7-demo: My creatives is hidden in the demo, so "back to the list" goes Home there (full app: My creatives).
  const listLabel = DEMO_HIDE_CREATIVES ? 'Back to Home' : FEATURES.creatives ? 'Back to My creatives' : 'Back to Delivery videos';
  const toList = () => (DEMO_HIDE_CREATIVES ? nav.navigate('Home') : nav.navigate('MyCreatives'));
  const exit = useDeliveryExit();
  const back = () => { if (nav.canGoBack()) exit(); else toList(); };

  if (!c) {
    return (
      <JourneyScreen title="Player" assistant="creatives" footer={<Button label={listLabel} variant="secondary" onPress={toList} />}>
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
      <JourneyScreen title={creativeTitle(state, c)} assistant="creatives" footer={<Button label={listLabel} variant="secondary" onPress={toList} />}>
        <Banner tone="warning" title={BLOCKED_LABEL[reason]} body={body} />
      </JourneyScreen>
    );
  }

  // Print: the 300 dpi gate comes from the live photo (not the vehicle images).
  const sizes = f?.photo ? paperAvailability(f.photo) : [];
  const sizeGate = (id: PrintSizeId) => sizes.find((x) => x.size.id === id) ?? { ok: false, reason: 'No live photo to print' };
  const largest = [...sizes].reverse().find((x) => x.ok)?.size.label;
  const checkLine = (id: PrintSizeId) => `300 dpi at ${PAPER_SIZES.find((p) => p.id === id)?.label ?? id}. ${largest ? `The live photo is large enough up to ${largest}.` : 'The live photo is too small to print.'}`;
  const postLabel = igDealer.instagram.state === 'none' ? 'Connect Instagram' : 'Post to Instagram';
  const agreed = consentActive(consent);
  const chip = { tone: agreed ? 'ok' as const : 'warning' as const, label: agreed ? 'Consent' : consent?.status === 'withdrawn' ? 'Withdrawn' : 'No consent', onPress: () => setSheet('consent') };
  const consentRows: { icon: IconName; text: string }[] = agreed ? [
    { icon: 'calendar-check', text: `Customer agreed · ${fmtStamp(consent!.timestamp)}` },
    { icon: 'account', text: `Name shown: ${NAME_SHOWN[c.nameLevel]}` },
    { icon: 'cash-lock', text: 'No loan details: no amount, EMI, rate or loan number' },
  ] : [
    { icon: 'alert', text: consent?.status === 'withdrawn' ? `The customer withdrew consent${consent.withdrawnAt ? ` on ${fmtStamp(consent.withdrawnAt)}` : ''}. Do not post, share or download this creative.` : 'No customer consent on file. This creative cannot be posted, shared or downloaded.' },
  ];
  return (
    <View style={{ flex: 1 }}>
      <VideoPlayer title={creativeTitle(state, c)} status={{ label: STATUS_LABEL[c.status], tone: videoStatusTone[c.status] }} format={c.format} c={props}
        deleted={c.filesDeleted} consent={chip} onClose={back} onNarrate={f ? () => { void speak(voiceOver(f.applicant, f.vehicle)); } : undefined}
        onBottomLayout={setBottomH}
        actions={(
          <ZippyAvoid>
            <VideoActionBar variant="bar" format={c.format} blockedReason={c.status === 'rendering' ? 'Making video…' : blockedReason} postLabel={postLabel}
              onPost={openPost} onShare={() => shareOrDownload('share')} onDownload={() => shareOrDownload('download')}
              onPrint={c.format === 'banner' ? () => setSheet('print') : undefined} busy={busy} />
          </ZippyAvoid>
        )} />
      <Sheet visible={sheet === 'consent'} onClose={() => setSheet(null)} title={agreed ? 'Customer consent' : 'No customer consent'}>
        <View style={{ gap: space.sm }}>
          {consentRows.map((r) => (
            <View key={r.text} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
              <Icon name={r.icon} size={20} color={agreed ? colors.success : colors.warning} />
              <Text variant="body" style={{ flex: 1 }}>{r.text}</Text>
            </View>
          ))}
          <Text variant="caption" color={colors.textSecondary}>Every post, share and download is saved against the customer's consent.</Text>
        </View>
      </Sheet>
      <Sheet visible={sheet === 'ack'} onClose={() => { setSheet(null); setPendingAct(null); }} title="Posting as your dealership"
        footer={<Button label="Yes, I am posting as my dealership" icon="check" onPress={() => {
          const kind = pendingAct; giveAck(); setSheet(null); setPendingAct(null);
          if (kind) shareOrDownload(kind, undefined, true);
        }} />}>
        <Text variant="body">I am posting this as my dealership.</Text>
        <Text variant="caption" color={colors.textSecondary}>Asked once per template version. Needed for Post, Share and Download.</Text>
      </Sheet>
      {sheet === 'post' && cap && asLibrary ? (
        <InstagramPublishSheet visible creative={asLibrary} dealer={igDealer} acked={ackOnFile} onAck={giveAck} onClose={() => setSheet(null)}
          caption={{ editable: `${cap.opening}\n\n${cap.hashtags}`, locked: cap.locked }}
          reelLength={props.prerendered ? `${Math.floor(props.prerendered.durationSec / 60)}:${String(Math.floor(props.prerendered.durationSec % 60)).padStart(2, '0')}` : undefined}
          onConnect={() => { setIgState(dealerId, 'connected'); toast.show('Instagram connected (demo).'); }}
          onShareInstead={() => { setSheet(null); shareOrDownload('share'); }}
          onPosted={() => { if (act('post', `${igDealer.instagram.handle ?? ''}`)) haptic.success(); else { haptic.error(); setSheet(null); } }} />
      ) : null}
      <PrintExportSheet visible={sheet === 'print'} title={creativeTitle(state, c)} vehicles={[]} sizeGate={sizeGate} checkLine={checkLine}
        initial={{ size: 'A4', file: 'pdf' }} onClose={() => setSheet(null)}
        onDownload={(size, file) => { if (act('print', `${size} ${file}`)) { haptic.success(); setSheet(null); toast.show(`${size} poster saved. Saved against the customer’s consent.`); } }}
        onShare={(size, file) => { if (act('print', `${size} ${file} share`)) { haptic.success(); setSheet(null); toast.show(`${size} poster shared.`); } }} />
      {/* v1.5.9-demo: the toast sits above the voice mic (it was drawn under the mic disc); full app: as before. */}
      {toast.toast ? <ToastView text={toast.toast.text} tone={toast.toast.tone} bottom={(bottomH || space.xl * 3) + (DEMO_MODE && bottomH > 0 ? MIC_GAP + MIC_DISC + space.xs : space.sm)} side={space.md} /> : null}
    </View>
  );
}
