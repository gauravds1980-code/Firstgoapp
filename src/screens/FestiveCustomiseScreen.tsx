import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { RouteProp, StackActions, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Sheet } from '../components/Sheet';
import { Chip, ExampleTag } from '../components/business';
import { Banner, Button, Card, EmptyState, Field, Icon, Segmented, Text } from '../components/ui';
import {
  BrandLockup, CreativePreview, DisclosureStrip, HeroVehiclePair, MarketingTextField, PreferenceSwitch, VehiclePicker,
} from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import {
  BG_LABEL, bankText, brandReady, creativeTitle, DEALER_NAME_MISSING, DEALER_OFFER_LINE, DEFAULT_MESSAGE, festivalById, festivalsFor, heroModels,
  isAuthorisedBrand, LANG_LABEL, lockupComplete, MESSAGE_MAX, modelEmi, readyLines, screenMessage, STYLE_LABEL, templateIdFor, voiceAvailable,
  writeForMe, type BgId, type FestLang, type StyleId, type VehicleModel,
} from '../services/festive';
import { screenText } from '../services/creatives';
import { festiveModelFor, libraryOem, libraryVehicle, lockupDealerOf } from '../services/festiveLibrary';
import { addCreative, moveSuggestion } from '../state/festiveStore';
import { useFestiveContext } from '../state/useFestive';
import { festiveChrome } from '../theme/library';
import { colors, space } from '../theme/tokens';
import { inr } from '../utils/finance';
import { haptic } from '../utils/haptics';

const STYLES: StyleId[] = ['ST-RAW', 'ST-POLISHED'];

/**
 * v1.5.0 Feature 7 — Customise one festival (spec (c) "Customise", boom://videos/festive/:festivalId). Video | Banner,
 * style and background slots, language and voice, the locked dealer lockup, brand (authorised brands only) and the top
 * two hero models (swap / remove, never the last), the one screened 90-character message (typed or Write it for me),
 * Add a festive offer (class B: per-model EMI + locked rate and fee text), the locked bank line, a live preview, and
 * gold Make video / Make banner (no Confirm). Make goes to Making, which auto-advances to the player.
 */
export default function FestiveCustomiseScreen() {
  const nav = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'FestiveCustomise'>>();
  const { dealerId, mobile, dealer, local, now } = useFestiveContext();
  const fest = festivalById(params.festivalId);
  const applies = !!fest && festivalsFor(dealer.stateCode, dealer.trades, [fest]).length > 0 && fest.status === 'approved';

  const firstBrand = dealer.brands.find(brandReady) ?? dealer.brands[0];
  const [format, setFormat] = useState<'video' | 'banner'>(params.format ?? 'video');
  const [style, setStyle] = useState<StyleId>('ST-RAW');
  const [bg, setBg] = useState<BgId>(fest?.backgrounds[0] ?? 'BG-CREAM');
  const [lang, setLang] = useState<FestLang>(fest?.languages.includes('en') ? 'en' : fest?.languages[0] ?? 'en');
  const [voiceOn, setVoiceOn] = useState(true);
  const [oemId, setOemId] = useState(firstBrand?.oemId ?? '');
  const brand = dealer.brands.find((b) => b.oemId === oemId) ?? firstBrand;
  const [modelIds, setModelIds] = useState<string[]>(() => (brand ? heroModels(brand).map((m) => m.modelId) : []));
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [offer, setOffer] = useState(!!params.offer && !!brand?.scheme);
  const [margin, setMargin] = useState(false);
  const [picker, setPicker] = useState<number | null>(null);
  const [writeOpen, setWriteOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [promptError, setPromptError] = useState<string | undefined>();
  const [touched, setTouched] = useState(false);

  // Brand change → that brand's top two (one OEM per creative); its scheme decides whether an offer is possible.
  useEffect(() => {
    if (!brand) return;
    setModelIds(heroModels(brand).map((m) => m.modelId));
    if (!brand.scheme) setOffer(false);
  }, [brand?.oemId]); // eslint-disable-line react-hooks/exhaustive-deps

  // First edit → Customised (the Ready row stays, nudges continue until Finalised).
  const edit = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    if (!touched && fest) { setTouched(true); moveSuggestion(dealerId, mobile, fest.id, 'customised'); }
  };

  const models = useMemo(() => (brand ? modelIds.map((id) => brand.models.find((m) => m.modelId === id)).filter((m): m is VehicleModel => !!m) : []), [brand, modelIds]);
  const screen = screenMessage(message);
  const already = fest ? local.creatives.some((c) => c.festivalId === fest.id) : false;

  if (!fest || !applies || !brand) {
    return (
      <JourneyScreen title="Festive videos" assistant="home" showTerms={false}>
        <EmptyState icon="calendar-remove-outline" title={!fest ? 'Festival not found' : !brand ? 'No brand on your profile' : 'Not available for your dealership'}
          body={!fest ? 'This festival is not in the calendar.' : !brand ? 'Contact IDFC to add your authorised brand.' : 'This festival has no approved template for your state yet.'}
          action={{ label: 'Open the calendar', onPress: () => nav.navigate('FestiveVideos') }} />
      </JourneyScreen>
    );
  }

  const emiOf = (m: VehicleModel) => (offer && brand.scheme ? `EMI ${inr(modelEmi(m, brand.scheme))}/mo*` : undefined);
  const heroes = models.map((m) => ({ ...m, emi: emiOf(m) }));
  // Feature 4's library components work on the creatives catalogue: the same models and official images.
  const libModels = models.map((m) => libraryVehicle(m, brand.oemId));
  const msgCtx = { brand: libraryOem(brand.oemId), shown: libModels };
  // Both screens must pass: the festive rules (90 characters, greeting only) and the library's marketing-text check.
  const libHits = screenText(message, 'subText', msgCtx);
  const templateId = templateIdFor(offer);
  const text = bankText(offer, models, brand);
  const greeting = fest.greeting[lang] ?? fest.greeting.en ?? fest.name;
  const hasVoice = voiceAvailable(lang);
  const canMake = lockupComplete(dealer) && screen.ok && !libHits.length && models.length > 0 && brandReady(brand) && isAuthorisedBrand(dealer, brand.oemId);
  const makeLabel = format === 'video' ? 'Make video' : 'Make banner';

  const make = () => {
    if (!canMake) return;
    haptic.success();
    const id = `FC-${fest.id}-${Date.now().toString(36)}`;
    addCreative(dealerId, mobile, {
      id, festivalId: fest.id, title: creativeTitle(fest, offer, format), format, offer, lang: format === 'video' && voiceOn && hasVoice ? lang : 'none',
      oemId: brand.oemId, modelIds: models.map((m) => m.modelId), message: message.trim(), style, bg, status: 'rendering', createdAt: now.toISOString(), templateId,
    });
    moveSuggestion(dealerId, mobile, fest.id, 'finalised');
    nav.dispatch(StackActions.replace('FestivePlayer', { creativeId: id }));
  };

  const useWritten = () => {
    const r = writeForMe(fest, prompt);
    if (!r.ok) { setPromptError(r.reason); return; }
    edit(setMessage)(r.message);
    setWriteOpen(false);
  };

  return (
    <JourneyScreen title={`${fest.name} ${offer ? 'offer' : 'greeting'}`} assistant="home" showTerms={false}
      footer={<>
        {already ? <Text variant="caption" color={colors.textSecondary} style={{ textAlign: 'center' }}>You already made one for {fest.name}. This makes another.</Text> : null}
        <Button label={makeLabel} disabled={!canMake} onPress={make}
          accessibilityHint={!lockupComplete(dealer) ? DEALER_NAME_MISSING : !screen.ok ? screen.reason : libHits.length ? libHits[0]!.message : undefined} />
      </>}>
      <ExampleTag />
      <Segmented options={[{ value: 'video', label: 'Video' }, { value: 'banner', label: 'Banner' }]} value={format} onChange={edit(setFormat)} />

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ gap: space.xs, alignItems: 'center' }}>
          <CreativePreview format={format} bg={bg} headline={greeting} message={screen.ok && !libHits.length ? message.trim() : undefined} vehicles={heroes}
            dealer={{ name: dealer.name, place: dealer.place, localName: dealer.localName, phone: dealer.phones[0] }} oem={brand.name}
            bankText={text} dealerOffer={offer ? DEALER_OFFER_LINE : undefined} showMargin={format === 'banner' && margin} />
          <Text variant="caption" color={colors.textSecondary}>{format === 'video' ? '9:16 · 15 s' : '4:5 · 1080 × 1350'}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: space.sm }}>
          <Text variant="overline" color={colors.textSecondary}>Style</Text>
          <Segmented options={STYLES.map((s) => ({ value: s, label: STYLE_LABEL[s] }))} value={style} onChange={edit(setStyle)} />
          <Text variant="overline" color={colors.textSecondary}>Background</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xxs }}>
            {fest.backgrounds.map((b) => <Chip key={b} compact label={BG_LABEL[b]} on={bg === b} onPress={() => edit(setBg)(b)} />)}
          </View>
        </View>
      </View>
      {format === 'banner' ? <PreferenceSwitch title="Show print margin" caption="The 5% safe zone. Everything stays inside it." value={margin} onChange={setMargin} /> : null}

      <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>Language{format === 'video' ? ' and voice' : ''}</Text>
        {fest.languages.length > 1 ? (
          <Segmented options={fest.languages.map((l) => ({ value: l, label: LANG_LABEL[l] }))} value={lang} onChange={edit(setLang)} />
        ) : <Text variant="body">{LANG_LABEL[lang]}</Text>}
        {format === 'video' ? (
          <PreferenceSwitch title="Voice-over" caption="Spoken by the local Piper voice. Your message is on screen only."
            value={voiceOn && hasVoice} onChange={setVoiceOn} locked={!hasVoice} lockedReason="Voice not available in this language yet. On-screen text only." />
        ) : null}
      </View>

      <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>Added automatically</Text>
        <Card><BrandLockup variant="row" dealer={lockupDealerOf(dealer)} oem={brand.name} /></Card>
      </View>

      <View style={{ gap: space.xs }}>
        <Text variant="overline" color={colors.textSecondary}>Brand and vehicles</Text>
        {dealer.brands.length > 1 ? (
          <View style={{ gap: space.xxs }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {dealer.brands.map((b) => {
                const ok = brandReady(b);
                return <View key={b.oemId} style={{ opacity: ok ? 1 : 0.5 }}><Chip label={b.name} on={b.oemId === brand.oemId} onPress={() => ok && edit(setOemId)(b.oemId)} /></View>;
              })}
            </View>
            {dealer.brands.filter((b) => !brandReady(b)).map((b) => <Text key={b.oemId} variant="caption" color={colors.textSecondary}>{b.name}: Images coming soon</Text>)}
            <Text variant="caption" color={colors.textSecondary}>Your authorised brands only. To greet with another brand, make another creative.</Text>
          </View>
        ) : (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{brand.name}</Text>
              <Text variant="caption" color={colors.textSecondary}>Your authorised brand. No other brand is offered.</Text>
            </View>
            <Icon name="lock" size={18} color={festiveChrome.lock} />
          </Card>
        )}
        {brandReady(brand) ? (
          <HeroVehiclePair vehicles={libModels} onChange={setPicker}
            onRemove={(slot) => { if (modelIds.length > 1) edit(setModelIds)(modelIds.filter((_, i) => i !== slot)); }} />
        ) : <Banner tone="warning" title="Images coming soon" body={`${brand.name} has no approved vehicle images yet, so it cannot be used for a festive creative.`} />}
        {modelIds.length < 2 && brand.models.filter((m) => m.imageAssetId).length > 1 ? (
          <Button label="Add a second vehicle" variant="secondary" icon="plus" onPress={() => setPicker(modelIds.length)} />
        ) : null}
      </View>

      <View style={{ gap: space.xs }}>
        <MarketingTextField label="Your message" kind="subText" optional value={message} onChange={(v) => edit(setMessage)(v.slice(0, MESSAGE_MAX))} ctx={msgCtx} />
        {!screen.ok && !libHits.length ? <Text variant="caption" color={colors.danger}>{screen.reason}</Text> : null}
        <Button label="Write it for me" variant="secondary" icon="pencil-outline" onPress={() => { setPrompt(''); setPromptError(undefined); setWriteOpen(true); }} />
      </View>

      <Card>
        <PreferenceSwitch title="Add a festive offer" value={offer} onChange={edit(setOffer)} locked={!brand.scheme} lockedReason="No offer available for your models right now."
          caption="Adds an EMI for each model and the bank's rate and fee text." />
      </Card>

      <DisclosureStrip text={text} title={`Bank text (locked) · ${templateId}`} dealerOffer={offer ? DEALER_OFFER_LINE : undefined} />
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        <Icon name="shield-check-outline" size={18} color={colors.success} />
        <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
          {offer ? `Offer. Rate and fee text added and locked. Template ${templateId}, approved.` : `Greeting. The bank's general line is added and locked. Template ${templateId}, approved.`}
        </Text>
      </View>

      <VehiclePicker visible={picker !== null} slot={picker ?? 0} oem={libraryOem(brand.oemId)} current={picker !== null ? libModels[picker] : undefined}
        other={picker !== null ? libModels.find((_, i) => i !== picker) : undefined}
        onClose={() => setPicker(null)}
        onUse={(m) => {
          const id = festiveModelFor(brand, m)?.modelId;
          if (picker === null || !id) { setPicker(null); return; }
          const next = [...modelIds];
          next[picker] = id;
          edit(setModelIds)(next.filter(Boolean));
          setPicker(null);
        }} />

      <Sheet visible={writeOpen} onClose={() => setWriteOpen(false)} title="Write it for me" subtitle="Greeting only. No offer, no rate, no vehicle names."
        footer={<>
          <Button label="Use this message" disabled={!prompt.trim()} onPress={useWritten} />
          <Button label="Write it myself" variant="secondary" onPress={() => setWriteOpen(false)} />
        </>}>
        <Field label="What do you want to say?" value={prompt} onChangeText={(t) => { setPrompt(t); setPromptError(undefined); }} maxLength={200} multiline
          placeholder="Warm wishes for our customers, keep it simple" error={promptError} />
        <Banner tone="info" title="Always added for you" body={`Your name and logo, ${brand.name}, and the bank's ${offer ? 'rate and fee text' : 'general line'}. They cannot be changed.`} />
        <Text variant="overline" color={colors.textSecondary}>Or pick a ready-made line</Text>
        <View style={{ gap: space.xs }}>
          {readyLines(fest).map((l) => <Chip key={l} label={l} on={message === l} onPress={() => { edit(setMessage)(l); setWriteOpen(false); }} />)}
        </View>
      </Sheet>
    </JourneyScreen>
  );
}
