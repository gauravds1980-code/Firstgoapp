import React, { useEffect, useMemo, useState } from 'react';
import { RouteProp, StackActions, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { LivePhotoCapture, type CaptureVoice, type CapturedPhoto } from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppState';
import { updateDelivery, useDelivery } from '../state/deliveryStore';
import {
  afterCapture, consentActive, fileCategory, fmtShort, isoIst, photoHash, withFile, withPhoto, type DeliveryFile,
} from '../services/deliveryCreatives';
import type { IconName } from '../components/ui';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { useVoiceStep } from '../voice/useAutoAdvance';
import { haptic } from '../utils/haptics';
import { useDeliveryExit } from '../components/DeliveryEntryCard';

export const CATEGORY_ICON: Record<'twoWheeler' | 'car' | 'cv', IconName> = { twoWheeler: 'motorbike', car: 'car-side', cv: 'truck' };

/** The journey's loan as a delivery file (name and vehicle from the loan file; source = OTP when a consent record exists). */
export function journeyFile(j: ReturnType<typeof useApp>['journey'], product: ReturnType<typeof useApp>['product'], hasConsent: boolean): DeliveryFile {
  return {
    loanId: j.offer.loanApplicationNumber,
    applicant: { name: j.offer.customerName, kind: 'individual' },
    vehicle: { make: j.asset.brand, model: j.asset.model, condition: j.condition },
    source: hasConsent ? 'otp' : 'qr',
    category: product,
  };
}

/**
 * Feature 12: the delivery video's live photo (LivePhotoCapture). v1.5.13: opened only from the separate video doors
 * (Home "Delivery video" card / "Make a new one", Profile → Delivery videos, voice "delivery video"), never from the
 * loan's Docs step (its "Asset delivery photo" is a plain upload now) and it no longer marks the Docs row done. Use
 * photo → with consent agreed, Check delivery creative; otherwise back out of the video flow (Home / Profile).
 */
export default function DeliveryPhotoScreen() {
  const nav = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'DeliveryPhoto'>>();
  const { session, journey, product } = useApp();
  const exit = useDeliveryExit();
  const state = useDelivery(session);
  const loanId = route.params?.loanId ?? journey.offer.loanApplicationNumber;
  // Make sure the journey's loan has a delivery file (name and vehicle are read from the loan, never typed).
  // hero-template-153: also when the loan id is passed in (Disbursal / Home "Make delivery video") and that loan is the
  // current journey's with no delivery file yet. Another loan's file is never rebuilt from this journey.
  useEffect(() => {
    const isJourneyLoan = loanId === journey.offer.loanApplicationNumber;
    updateDelivery(session, (s) => (isJourneyLoan && (!route.params?.loanId || !s.files[loanId])
      ? withFile(s, journeyFile(journey, product, !!s.consents[loanId])) : s));
  }, [loanId]); // eslint-disable-line react-hooks/exhaustive-deps
  const file = state.files[loanId];
  const consent = state.consents[loanId];
  const agreed = consentActive(consent);
  const pill = useMemo(() => (agreed
    ? { label: `Customer agreed · ${fmtShort(consent!.timestamp)}`, tone: 'success' as const }
    : consent?.status === 'withdrawn' ? { label: 'Customer withdrew consent: photo goes to the loan file only', tone: 'warning' as const }
    : consent ? { label: 'Customer did not agree: photo goes to the loan file only', tone: 'warning' as const }
    : { label: 'No customer consent: photo goes to the loan file only', tone: 'warning' as const }), [agreed, consent]);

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
  useVoiceStep(focused ? { route: 'DeliveryPhoto', cta: phase === 'review'
    ? { id: 'use-photo', label: 'Use photo', destructive: false, enabled: true, press: () => setVoice({ kind: 'use', at: Date.now() }) }
    : { id: 'take-photo', label: 'Take photo', destructive: false, enabled: true, press: () => setVoice({ kind: 'shoot', at: Date.now() }) } } : null);

  const place = `${state.dealer.place} · within 40 m of showroom · accuracy ±8 m`;
  const use = (p: CapturedPhoto) => {
    const capturedAt = isoIst(p.capturedAtMs);
    const next = updateDelivery(session, (s) => withPhoto(s, loanId, {
      uri: p.uri, width: p.width, height: p.height, capturedAt, place: state.dealer.place, distanceM: 40, accuracyM: 8, hash: photoHash(p.uri, capturedAt),
    }));
    haptic.success();
    const d = afterCapture(next, loanId);
    if (d.kind === 'review') nav.dispatch(StackActions.replace('DeliveryCreative', { loanId }));
    else exit();
  };

  return (
    <LivePhotoCapture consent={pill} stampPlace={place} icon={CATEGORY_ICON[file ? fileCategory(file) : product]}
      onUse={use} onClose={exit} voice={voice} onPhase={setPhase} />
  );
}
