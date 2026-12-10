import React, { useEffect, useState } from 'react';
import { StackActions, useIsFocused, useNavigation } from '@react-navigation/native';
import { LivePhotoCapture, type CaptureVoice, type CapturedPhoto } from '../components/library';
import { useApp } from '../state/AppState';
import { updateDelivery, useDelivery } from '../state/deliveryStore';
import { isoIst, photoHash, withPhoto } from '../services/deliveryCreatives';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { useVoiceStep } from '../voice/useAutoAdvance';
import { haptic } from '../utils/haptics';
import { DEMO_DOC_PHOTO } from '../config/demo';
import { DOC_PHOTO_LABEL } from '../config/disbursalDocs';
import { CATEGORY_ICON } from './DeliveryPhotoScreen';

/**
 * v1.5.14 (Gaurav, 10 Dec: "restore the live camera capture ... photo only"): the Docs step's "Asset delivery photo",
 * taken live with the back camera (LivePhotoCapture in `doc` mode: guide frame, stamp strip, shutter, Retake / Use photo).
 * A loan step (LOAN_JOURNEY_ROUTES), NOT the delivery video flow:
 *  - no consent pill / consent concepts (a neutral "Loan document photo" label), no video, no "Make delivery video";
 *  - Use photo → `journey.docs.deliveryPhoto = true` (+ the photo on the loan's delivery file when that file already
 *    exists, so the separate video flow can reuse it later; no file / consent is ever created here) → back to Docs.
 *    It never goes on to DeliveryCreative / VideoPlayer;
 *  - Close (X) → back to Docs, the row stays not done.
 * Demo (demoDocPhotoSimulate): a "Simulate photo" Button on the live view and on the camera-off card.
 */
export default function DocPhotoScreen() {
  const nav = useNavigation();
  const { session, journey, product, update } = useApp();
  const state = useDelivery(session);
  const loanId = journey.offer.loanApplicationNumber;

  const [phase, setPhase] = useState<'live' | 'review'>('live');
  const [voice, setVoice] = useState<CaptureVoice>(null);
  const draft = useVoiceDraft();
  const focused = useIsFocused();
  useEffect(() => {
    if (!draft || !focused || !draft.filter?.startsWith('dv_') || draft.filter === 'dv_entry') return;
    const k = voiceDraft.consume()?.filter;
    if (k === 'dv_shoot') setVoice({ kind: 'shoot', at: Date.now() });
    else if (k === 'dv_retake') setVoice({ kind: 'retake', at: Date.now() });
    else if (k === 'dv_use') setVoice({ kind: 'use', at: Date.now() });
  }, [draft, focused]);
  useVoiceStep(focused ? { route: 'DocPhoto', cta: phase === 'review'
    ? { id: 'use-photo', label: 'Use photo', destructive: false, enabled: true, press: () => setVoice({ kind: 'use', at: Date.now() }) }
    : { id: 'take-photo', label: 'Take photo', destructive: false, enabled: true, press: () => setVoice({ kind: 'shoot', at: Date.now() }) } } : null);

  /** Back to the Docs step (it is the screen below when the row / voice opened the camera). */
  const toDocs = () => {
    const st = nav.getState();
    const below = st && st.index > 0 ? st.routes[st.index - 1]?.name : undefined;
    if (below === 'Docs') nav.goBack();
    else nav.dispatch(StackActions.replace('Docs'));
  };

  const place = `${state.dealer.place} · within 40 m of showroom · accuracy ±8 m`;
  const use = (p: CapturedPhoto) => {
    const capturedAt = isoIst(p.capturedAtMs);
    // The loan file keeps the photo for the separate video flow, only when that file already exists (never created here).
    updateDelivery(session, (s) => withPhoto(s, loanId, {
      uri: p.uri, width: p.width, height: p.height, capturedAt, place: state.dealer.place, distanceM: 40, accuracyM: 8, hash: photoHash(p.uri, capturedAt),
    }));
    update({ docs: { ...journey.docs, deliveryPhoto: true } });
    haptic.success();
    toDocs();
  };

  return (
    <LivePhotoCapture mode="doc" consent={{ label: DOC_PHOTO_LABEL, tone: 'neutral' }} stampPlace={place} icon={CATEGORY_ICON[product]}
      onUse={use} onClose={toDocs} voice={voice} onPhase={setPhase}
      simulate={DEMO_DOC_PHOTO.simulate ? { label: DEMO_DOC_PHOTO.label } : null} />
  );
}
