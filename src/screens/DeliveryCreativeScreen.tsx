import React, { useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { RouteProp, StackActions, useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Banner, Button, Field, GLASS_CONTROLS, GlassBox, Icon, Pill, Segmented, Text } from '../components/ui';
import { Chip, ExampleTag } from '../components/business';
import { BrandLockup, CustomerNameControl, DeliveryFrame, DeliveryVideoFrame, DisclosureStrip, heroTemplateFor, type CreativeProps } from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import { useApp } from '../state/AppState';
import { startCreative, useDelivery } from '../state/deliveryStore';
import { useDeliveryExit } from '../components/DeliveryEntryCard';
import {
  BACKGROUND_OPTIONS, checkGate, consentActive, creativePhoto, DEFAULT_NAME_LEVEL, DEFAULT_SLOTS, displayName, FIXED_SLOTS, fileCategory, fmtShort, FOREGROUND_OPTIONS,
  GATE_MESSAGE, GENERAL_LINE, headline, kickerFor, modelLine, nameLevelAllowed, nameOptions, oemFor, sanitiseSpokenName,
  type DeliverySlots, type DeliveryState, type NameLevel,
} from '../services/deliveryCreatives';
import { heroCopy, isHeroVehicle } from '../services/heroDeliveryTemplate';
import { prerenderedVideoFor } from '../services/elishaVideo';
import { CATEGORY_ICON } from './DeliveryPhotoScreen';
import { colors, elevation, radius, space } from '../theme/tokens';
import { haptic } from '../utils/haptics';
import { useVoiceDraft, voiceDraft } from '../voice/voiceDraft';
import { useVoiceStep } from '../voice/useAutoAdvance';
import { voiceSay } from '../voice/voiceAsk';
import { DEMO_DELIVERY_ENTRY, DEMO_HIDE_CREATIVES } from '../config/demo';

/** Template props for a loan's delivery creative (the same props make the video, banner and poster). */
export function creativePropsFor(s: DeliveryState, loanId: string, nameLevel: NameLevel, slots: DeliverySlots): CreativeProps | null {
  const f = s.files[loanId];
  if (!f) return null;
  const name = displayName(f.applicant, nameLevel);
  const live = creativePhoto(s, loanId);
  const pre = prerenderedVideoFor(s.dealer);
  return {
    photoUri: live.photoUri,
    vehicleIcon: CATEGORY_ICON[fileCategory(f)],
    headline: headline(name, f.vehicle),
    model: modelLine(f.vehicle),
    kicker: kickerFor(slots),
    dealer: { name: s.dealer.name, place: s.dealer.place, phones: s.dealer.phones, branches: s.dealer.branches },
    oem: oemFor(f.vehicle, s.dealer),
    slots,
    nameLine: name ? `Congratulations ${name}` : undefined,
    vehicle: f.vehicle,
    // hero-template-153: Hero vehicles get the v5 ride template for the video (banners / print stay on the card).
    // v1.5.8-demo: a dealer with a pre-rendered video (Honda demo dealer: the Elisha video) never gets the Hero template.
    hero: !pre && isHeroVehicle(f.vehicle) ? heroCopy({ name, first: displayName(f.applicant, 'first'), vehicle: f.vehicle, dealer: s.dealer }) : undefined,
    consentActive: live.consentActive,
    ...(pre ? { prerendered: pre } : {}),
  };
}

/**
 * Feature 12 "Check delivery creative" (the review step after Use photo): Video | Banner, live preview, the name from
 * the loan file (read-only), the locked layers, Name shown (first + initial by default; full name only with consent),
 * the swappable slots (background, foreground) and the fixed ones, then Make video / Make banner (gold). One tap when
 * the defaults are right. No Confirm on Make (not destructive).
 */
export default function DeliveryCreativeScreen() {
  const nav = useNavigation();
  const exit = useDeliveryExit();
  const route = useRoute<RouteProp<RootStackParamList, 'DeliveryCreative'>>();
  const { session, journey } = useApp();
  const state = useDelivery(session);
  const loanId = route.params?.loanId ?? journey.offer.loanApplicationNumber;
  const file = state.files[loanId];
  const consent = state.consents[loanId];
  const [format, setFormat] = useState<'video' | 'banner'>(route.params?.format ?? 'video');
  const [nameLevel, setNameLevel] = useState<NameLevel>(DEFAULT_NAME_LEVEL);
  const [slots, setSlots] = useState<DeliverySlots>(DEFAULT_SLOTS);
  const [printMargin, setPrintMargin] = useState(false);
  const [sayAs, setSayAs] = useState('');
  const { width } = useWindowDimensions();
  const props = useMemo(() => creativePropsFor(state, loanId, nameLevel, slots), [state, loanId, nameLevel, slots]);
  const gate = checkGate(state, { action: 'render', loanId, format, nameLevel });
  const business = file?.applicant.kind === 'business';

  // Voice: "naam sirf pehla" / "naam ke saath initial" / "pura naam" / "banner banao" (the full name only if consent allows).
  const draft = useVoiceDraft();
  const focused = useIsFocused();
  useEffect(() => {
    if (!draft || !focused || !draft.filter?.startsWith('dv_') || draft.filter === 'dv_entry') return;
    const k = voiceDraft.consume()?.filter;
    if (k === 'dv_banner') setFormat('banner');
    else if (k === 'dv_nameFirst') setNameLevel('first');
    else if (k === 'dv_nameInitial') setNameLevel('initial');
    else if (k === 'dv_nameFull') {
      if (nameLevelAllowed('full', consent)) setNameLevel('full');
      else voiceSay('Customer ne pura naam dikhane ki permission nahi di.');
    }
  }, [draft, focused]); // eslint-disable-line react-hooks/exhaustive-deps

  const make = () => {
    const r = startCreative(session, { loanId, format, nameLevel, slots });
    if (!r.gate.ok) { haptic.error(); return; }
    haptic.success();
    // v1.5.12-demo: Make video goes straight to the player (it shows "Making video…" until ready). Full app: back.
    if (DEMO_DELIVERY_ENTRY.homeCard) { nav.dispatch(StackActions.replace('VideoPlayer', { id: r.creative.id, at: Date.now() })); return; }
    if (nav.canGoBack()) exit(); else if (DEMO_HIDE_CREATIVES) nav.navigate('Home'); else nav.navigate('MyCreatives');
  };
  const label = format === 'video' ? 'Make video' : 'Make banner';
  useVoiceStep(focused ? { route: 'DeliveryCreative', cta: { id: 'make', label, destructive: false, enabled: gate.ok, hint: gate.ok ? undefined : GATE_MESSAGE[gate.reason], press: make } } : null);

  if (!file || !props) {
    return (
      <JourneyScreen title="Delivery creative" assistant="creatives" footer={<Button label="Back" variant="secondary" onPress={exit} />}>
        <Banner tone="warning" title="No delivery photo for this loan yet" body="Take the delivery photo from the Delivery video card on Home first." />
      </JourneyScreen>
    );
  }
  const previewW = Math.min(150, (width - 40) * 0.42);
  // v1.5.8-demo: the Honda demo dealer's video is the fixed Elisha video (no name / slot choices apply to it).
  const fixedVideo = format === 'video' ? props.prerendered ?? null : null;
  return (
    <JourneyScreen title="Delivery creative" assistant="creatives" footer={<Button label={label} icon={format === 'video' ? 'movie-open-play' : 'image'} onPress={make} disabled={!gate.ok} />}>
      <View style={{ gap: space.xs }}>
        <Text variant="h1">Check delivery creative</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          <ExampleTag />
          {gate.ok ? <Pill label="Customer consent on file" tone="success" /> : null}
        </View>
      </View>
      {!gate.ok ? <Banner tone="warning" title={GATE_MESSAGE[gate.reason]} body={gate.reason === 'BRAND_NOT_AUTHORISED' ? 'Ask IDFC to fix the loan file or your brand authorisation. No brand mark is drawn.' : undefined} /> : null}
      <Segmented options={[{ value: 'video', label: 'Video' }, { value: 'banner', label: 'Banner' }]} value={format} onChange={setFormat} />

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ gap: space.xs }}>
          {/* Hero video: the v5 ride template, a still at 3 s (muted); other brands and banners: the class C card. */}
          {/* v1.5.8-demo: a pre-rendered video (Honda dealer: the Elisha video) previews a still of the video itself. */}
          {/* v1.5.13-demo: the preview sits in a frost glass frame (rim, sheen, soft shadow). Flag off: a plain wrapper. */}
          <GlassBox kind="frost" style={GLASS_CONTROLS ? [{ padding: 5, borderRadius: radius.lg + 5, alignSelf: 'flex-start' }, elevation.card as object] : undefined}>
          {format === 'video' && props.prerendered
            ? <DeliveryVideoFrame width={previewW} c={props} t={props.prerendered.billboardSec} />
            : format === 'video' && heroTemplateFor(props, 'video')
            ? <DeliveryVideoFrame width={previewW} c={props} t={3} />
            : <DeliveryFrame width={previewW} aspect={format === 'video' ? '9:16' : '4:5'} c={props} printMargin={format === 'banner' && printMargin} />}
          </GlassBox>
          {format === 'banner' ? <Chip compact label="Print margin" icon={printMargin ? 'check' : undefined} on={printMargin} onPress={() => setPrintMargin((v) => !v)} /> : null}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: space.xs }}>
          <Text variant="overline" color={colors.textSecondary}>FROM THE LOAN FILE</Text>
          <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
            <Icon name={business ? 'domain' : 'account'} size={16} color={colors.textSecondary} />
            <Text variant="bodyStrong" style={{ flex: 1 }}>{file.applicant.name}</Text>
          </View>
          {file.photo ? (
            <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
              <Icon name="camera" size={16} color={colors.textSecondary} />
              <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>Live photo · {fmtShort(file.photo.capturedAt)}</Text>
            </View>
          ) : null}
          <Text variant="overline" color={colors.textSecondary} style={{ marginTop: space.xs }}>ADDED AUTOMATICALLY</Text>
          <BrandLockup variant="row" dealer={{ name: props.dealer.name || null, place: props.dealer.place, phones: props.dealer.phones ?? [], logo: 'none' }} oem={props.oem.kind === 'blocked' ? null : props.oem.label} />
          <View style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
            <Icon name="lock" size={14} color={colors.textSecondary} />
            <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>Bank rate and fee line (general)</Text>
          </View>
        </View>
      </View>

      {fixedVideo ? (
        <Banner tone="info" title="Ready-made delivery video" body={`Your delivery video is the ready-made ${fixedVideo.vehicle.make} ${fixedVideo.vehicle.model.replace(/\s*6G$/, '')} welcome video, played exactly as it is. Name, background and foreground do not change it.`} />
      ) : business ? (
        <Banner tone="info" title="No personal name" body={`A business applicant has no name line: "${props.headline}"`} />
      ) : (
        <>
          <CustomerNameControl options={nameOptions(file.applicant, consent)} value={nameLevel} onChange={setNameLevel} />
          <Banner tone="info" title="The name comes from the loan file and cannot be typed." body="The full name is allowed only when the customer ticked it at the OTP step." />
          <Field label="Say the name as" hint="Voice only. Letters only. Fixes how the voice-over says it; the written name stays as on the loan file."
            value={sayAs} onChangeText={(t) => setSayAs(sanitiseSpokenName(t))} placeholder={displayName(file.applicant, 'first') ?? ''} autoCapitalize="words" />
        </>
      )}

      {fixedVideo ? null : <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>BACKGROUND</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {BACKGROUND_OPTIONS.map((o) => <Chip key={o.id} label={o.label} on={slots.background === o.id} onPress={() => setSlots((s) => ({ ...s, background: o.id }))} />)}
        </View>
        <Text variant="overline" color={colors.textSecondary}>FOREGROUND</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {FOREGROUND_OPTIONS.map((o) => <Chip key={o.id} label={o.label} on={slots.foreground === o.id} onPress={() => setSlots((s) => ({ ...s, foreground: o.id }))} />)}
        </View>
        {FIXED_SLOTS.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}>
            <Icon name="lock" size={14} color={colors.textSecondary} />
            <Text variant="caption" color={colors.textSecondary}>{f.label} · fixed</Text>
          </View>
        ))}
      </View>}
      <DisclosureStrip text={GENERAL_LINE} />
      <Text variant="caption" color={colors.textSecondary}>No loan amount, EMI, rate or loan number is ever shown. The poster is made from the banner with Print… in the player.</Text>
    </JourneyScreen>
  );
}
