import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { RouteProp, StackActions, useNavigation, useRoute } from '@react-navigation/native';
import { JourneyScreen } from '../components/Screen';
import { Chip, ExampleTag } from '../components/business';
import { Banner, Button, Card, Icon, Pill, PressableScale, Segmented, Skeleton, Text } from '../components/ui';
import { useToast } from '../components/Toast';
import {
  BrandLockup, BrandPicker, CreativeFrame, DisclosureStrip, HeroVehiclePair, MarketingTextField, OfferBadgeField, PreferenceSwitch, PromptComposer,
  scenesFor, TemplateGallery, VehiclePicker, VehicleThumb, VisualPicker, type ComposerState, type Scene,
} from '../components/library';
import type { RootStackParamList } from '../navigation/types';
import { delay } from '../services/mock';
import {
  addDays, badgeIssues, brandOptions, daysBetween, dealerOfferLine, DEFAULT_MOOD, disclosureText, emiFor, fmtDay, fmtDayLong, generateCreative, heroPairFor,
  jobKey, maxOfferEnd, modelById, OEMS, renderChecks, resolveOfferEnds, schemeBadges, schemesFor, schemeTerms, screenGenerated, screenText,
  shortModel, starterById, startersFor, MISSING_NAME_MSG, type Badge, type Creative, type Mood, type OemId, type Scheme, type ShownVehicle,
  type StarterTemplate, type VehicleModel, type VisualId,
} from '../services/creatives';
import type { ProductId } from '../config/products';
import { useApp } from '../state/AppState';
import { findJob, onRenderDone, startRender, todayIso, useCreativeDealer } from '../state/creativesStore';
import { colors, gutter, space } from '../theme/tokens';
import { creativeTone } from '../theme/library';
import { inr } from '../utils/finance';

type Step = 1 | 2 | 3 | 'making';
type Format = 'video' | 'banner' | 'both';
type Voice = 'hinglish' | 'english' | 'none';
const STEP_TEXT: Record<Exclude<Step, 'making'>, string> = { 1: '1 of 3', 2: '2 of 3', 3: '3 of 3' };
/** Prompt route → the class B template its visual maps onto. */
const TEMPLATE_FOR_VISUAL: Record<VisualId, string> = {
  'VIS-HELMET-01': 'OFR-HELMET', 'VIS-PETROL-01': 'OFR-PETROL', 'VIS-SHIELD-01': 'OFR-INSURANCE', 'VIS-GIFT-01': 'OFR-GIFT', 'VIS-COIN-01': 'OFR-GIFT', 'VIS-KEYS-01': 'OFR-EXCHANGE', 'VIS-NONE': 'OFR-HELMET',
};
const REGEN_PER_HOUR = 3;

/**
 * v1.5.0 Feature 4 — Offer creative (spec 04-offer-emi-videos.md (c), library §7). Three steps on one screen:
 * 1 Choose (brand within authorisedBrands, the top two models with Change / Remove, a live scheme, Show EMI, voice,
 * format), 2 a starter template or the dealer's own message (PromptComposer → scripted generator → output screening),
 * 3 Check your creative (Video | Banner preview of every scene, locked lockup and bank text, three screened fields,
 * visual, badges, valid-till) → Make → making state → auto-advance to the Player. Mock data; render is simulated.
 */
export default function OfferVideoScreen() {
  const nav = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'OfferVideo'>>();
  const { session, profile } = useApp();
  const dealerId = session?.dealerId ?? 'anon';
  const dealer = useCreativeDealer(session?.mobile, dealerId);
  const today = useMemo(todayIso, []);
  const toast = useToast();
  const { width } = useWindowDimensions();

  /* ---- Step 1 ---- */
  const brands = useMemo(() => brandOptions(dealer), [dealer]);
  const initialBrand = (): OemId | null => {
    if (params?.brand && brands.some((b) => b.oemId === params.brand && b.ready)) return params.brand;
    const m = params?.model ? modelById(params.model) : undefined;
    if (m && brands.some((b) => b.oemId === m.oemId && b.ready)) return m.oemId;
    return brands.find((b) => b.ready)?.oemId ?? brands[0]?.oemId ?? null;
  };
  const [brand, setBrand] = useState<OemId | null>(initialBrand);
  const pairFor = (b: OemId | null): VehicleModel[] => {
    if (!b) return [];
    const pair = heroPairFor(b);
    const m = params?.model ? modelById(params.model) : undefined;
    if (m?.image && m.oemId === b && !pair.some((p) => p.modelId === m.modelId)) return [m, ...pair].slice(0, 2);
    return pair;
  };
  const [vehicles, setVehicles] = useState<VehicleModel[]>(() => pairFor(initialBrand()));
  const [schemeByProduct, setSchemeByProduct] = useState<Partial<Record<ProductId, string>>>({});
  const [showEmi, setShowEmi] = useState(true);
  const [voice, setVoice] = useState<Voice>('hinglish');
  const [format, setFormat] = useState<Format>('video');
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [step, setStep] = useState<Step>(1);
  useEffect(() => { if (params?.at) { const b = initialBrand(); setBrand(b); setVehicles(pairFor(b)); setStep(1); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [params?.at]);

  const products = useMemo(() => [...new Set(vehicles.map((v) => v.product))], [vehicles]);
  const feed = useMemo(() => Object.fromEntries(products.map((p) => [p, schemesFor(p, today)])) as Partial<Record<ProductId, Scheme[]>>, [products, today]);
  const schemeFor = (p: ProductId): Scheme | undefined => { const id = schemeByProduct[p]; const list = feed[p] ?? []; return list.find((s) => s.id === id) ?? list[0]; };
  const shown: ShownVehicle[] = vehicles.flatMap((v) => { const s = schemeFor(v.product); return s ? [{ model: v, scheme: s }] : []; });
  const noScheme = vehicles.filter((v) => !schemeFor(v.product));
  const brandName = brand ? OEMS[brand].name : null;
  const brandReady = !!brand && brands.find((b) => b.oemId === brand)?.ready;
  const step1Ok = !!dealer.name && brandReady && vehicles.length > 0 && !noScheme.length;

  const chooseBrand = (b: OemId) => { setBrand(b); setVehicles(pairFor(b)); setSchemeByProduct({}); };

  /* ---- Step 2 ---- */
  const [route2, setRoute2] = useState<'gallery' | 'prompt'>('gallery');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [mood, setMood] = useState<Mood>(DEFAULT_MOOD);
  const [composer, setComposer] = useState<ComposerState>('idle');
  const [regens, setRegens] = useState(0);
  const starters = useMemo(() => startersFor(profile?.stateCode ?? 'MH'), [profile?.stateCode]);
  const ctx = useMemo(() => ({ brand: brand ?? 'HONDA', shown: vehicles }), [brand, vehicles]);
  const promptHits = useMemo(() => screenText(prompt, 'prompt', ctx), [prompt, ctx]);

  /* ---- Step 3 ---- */
  const [tpl, setTpl] = useState<StarterTemplate | null>(null);
  const [headline, setHeadline] = useState('');
  const [offerLine, setOfferLine] = useState('');
  const [subText, setSubText] = useState('');
  const [visualId, setVisualId] = useState<VisualId>('VIS-NONE');
  const [badges, setBadges] = useState<Badge[]>([]);
  const [offerEnds, setOfferEnds] = useState<string>(addDays(today, 7));
  const [notes, setNotes] = useState<string[]>([]);
  const [preview, setPreview] = useState<'video' | 'banner'>('video');
  const [scene, setScene] = useState<Scene>('both');
  const [safe, setSafe] = useState(false);
  const schemeEnd = shown.map((s) => s.scheme.validTill).filter((d): d is string => !!d).sort()[0] ?? null;
  const maxEnd = maxOfferEnd(today, schemeEnd);
  const financeHook = !!tpl?.financeHook;
  const emiOn = showEmi || financeHook;
  const liveBadges = badges.map((b) => (b.kind === 'scheme' ? schemeBadges(shown).find((s) => s.label === b.label) ?? b : b));
  const issues = badgeIssues(liveBadges, today);

  const enterStep3 = (t: StarterTemplate | null, texts: { headline: string; offerLine: string; subText: string }, vis: VisualId, ends: string, extra: string[]) => {
    setTpl(t); setHeadline(texts.headline); setOfferLine(texts.offerLine); setSubText(texts.subText); setVisualId(vis);
    setBadges(t ? t.badges(today) : []); setOfferEnds(ends > maxEnd ? maxEnd : ends); setNotes(extra);
    setPreview(format === 'banner' ? 'banner' : 'video'); setScene(vehicles.length > 1 ? 'both' : 'v1'); setStep(3);
  };
  const useTemplate = () => {
    const t = templateId ? starterById(templateId) : null;
    if (!t || !brandName) return;
    const tx = t.text({ brand: brandName, lead: vehicles[0]!, dealerName: dealer.name ?? '' });
    const end = resolveOfferEnds('thisWeek', today, schemeEnd);
    enterStep3(t, tx, t.visualId, end.date, end.capped === 'scheme' ? [`Valid till is capped at the scheme end, ${fmtDay(end.date)}.`] : []);
  };
  const writeMyself = () => enterStep3(templateId ? starterById(templateId) ?? null : null, { headline: '', offerLine: '', subText: '' }, 'VIS-NONE', resolveOfferEnds('thisWeek', today, schemeEnd).date, []);
  const createPreview = async () => {
    if (promptHits.length || !prompt.trim() || !brand) return;
    if (regens >= REGEN_PER_HOUR) { toast.show(`You can make ${REGEN_PER_HOUR} previews an hour. Write it yourself, or try again later.`, 'error'); return; }
    setComposer('generating'); setRegens((n) => n + 1);
    await delay(900);
    // Scripted stand-in for the server model (never given the rate, EMI or fee).
    const g = generateCreative(prompt, { brand, vehicles, dealerName: dealer.name ?? '', mood });
    const { out, blanked } = screenGenerated(g, ctx);
    const end = resolveOfferEnds(out.offerEnds.value, today, schemeEnd);
    setMood(out.mood); setComposer('idle');
    const t = starterById(TEMPLATE_FOR_VISUAL[out.visualId]) ?? null;
    enterStep3(t ? { ...t, financeHook: false, badges: () => [] } : null, out, out.visualId, end.date, [
      ...out.unsupported,
      ...blanked.map((k) => `The ${k === 'offerLine' ? 'offer line' : k === 'subText' ? 'sub-text' : 'headline'} could not be written. Please write it.`),
      ...(end.capped === 'scheme' ? [`Valid till is capped at the scheme end, ${fmtDay(end.date)}.`] : []),
    ]);
  };

  /* ---- Make ---- */
  const [making, setMaking] = useState<{ ids: string[]; title: string } | null>(null);
  const makingRef = useRef<string[]>([]);
  useEffect(() => onRenderDone((ids) => {
    if (ids.some((id) => makingRef.current.includes(id))) nav.dispatch(StackActions.replace('VideoPlayer', { id: makingRef.current[0]! }));
  }), [nav]);
  const texts = { headline, offerLine, subText: format === 'banner' ? '' : subText }; // sub-text is video only
  const fieldHits = (['headline', 'offerLine', 'subText'] as const).some((k) => screenText(texts[k], k, ctx).length);
  const serverErrs = brand ? renderChecks({ dealer, brand, vehicles, texts }) : ['NO_BRAND'];
  const canMake = !!dealer.name && !!headline.trim() && !fieldHits && !serverErrs.length && issues.every((x) => !x) && !noScheme.length;
  const make = () => {
    if (!canMake || !brand) return;
    const tId = tpl?.id ?? 'OFR-HELMET'; const ver = tpl?.version ?? 1;
    const props = { brand, vehicles: vehicles.map((v) => v.modelId), schemes: shown.map((s) => s.scheme.id), showEmi: emiOn, headline, offerLine, subText, visualId, badges: liveBadges, offerEnds, mood, voice, format };
    const job = jobKey(dealerId, tId, ver, props);
    const existing = findJob(dealerId, job);
    if (existing.length) { nav.navigate('VideoPlayer', { id: existing[0]!.id }); return; } // double tap: one render only
    const title = `${vehicles.map((v) => v.name.replace(/ (XTEC 2\.0|VXi|ZXi)$/, '')).join(' + ')} · ${(tpl?.name ?? 'offer').toLowerCase()}`;
    const base: Omit<Creative, 'id' | 'format'> = {
      jobId: job, kind: 'offer', title, createdOn: today, status: 'rendering', templateId: tId, templateVersion: ver, brand, vehicles: vehicles.map((v) => v.modelId),
      schemeId: shown[0]?.scheme.id, showEmi: emiOn, headline, offerLine, subText, visualId, badges: liveBadges, offerEnds, voice, mood, dealerName: dealer.name!, dealerPlace: dealer.place,
    };
    const fmts: ('video' | 'banner')[] = format === 'both' ? ['video', 'banner'] : [format];
    const list = fmts.map((f) => ({ ...base, id: `${job}-${f}`, format: f }));
    makingRef.current = list.map((c) => c.id);
    setMaking({ ids: makingRef.current, title: vehicles.map((v) => v.name).join(' + ') });
    startRender(dealerId, list);
    setStep('making');
  };

  /* ---- Back between steps ---- */
  const back = () => { if (step === 3) { setStep(2); return true; } if (step === 2 && route2 === 'prompt') { setRoute2('gallery'); return true; } if (step === 2) { setStep(1); return true; } return false; };
  // Back (header, gesture, Android) steps back inside the flow; Home / voice navigation is never intercepted.
  useEffect(() => nav.addListener('beforeRemove', (e) => {
    const t = e.data.action.type;
    if ((t === 'GO_BACK' || t === 'POP') && step !== 1 && step !== 'making' && back()) e.preventDefault();
  }));

  /* ---- Render ---- */
  const previewW = Math.min(width - gutter.screen * 2, 320) * (preview === 'video' ? 0.78 : 0.9);
  const frame = (
    <CreativeFrame width={previewW} scene={preview === 'banner' ? 'banner' : scene} dealer={dealer} oem={brandName} vehicles={shown.length ? shown : vehicles.map((model) => ({ model }))}
      showEmi={emiOn} headline={headline || 'Your headline'} offerLine={offerLine} subText={texts.subText} visualId={visualId} badges={liveBadges}
      offerEnds={offerLine ? offerEnds : undefined} mood={mood} background={tpl?.background} foreground={tpl?.foreground} showSafeZone={preview === 'banner' && safe} />
  );

  let body: React.ReactNode; let footer: React.ReactNode; let title = 'Offer video';
  if (step === 1) {
    footer = <Button label="Next" onPress={() => setStep(2)} disabled={!step1Ok} />;
    body = (
      <>
        {!dealer.name ? <Banner tone="danger" icon="alert-circle" title="Dealership name missing" body={MISSING_NAME_MSG} /> : null}
        <View style={{ gap: space.xs }}>
          <Text variant="overline" color={colors.textSecondary}>1 · BRAND (THE ONES YOU ARE AUTHORISED FOR)</Text>
          <BrandPicker brands={brands} value={brand} onChange={chooseBrand} />
        </View>
        {brandReady ? (
          <View style={{ gap: space.xs }}>
            <Text variant="overline" color={colors.textSecondary}>2 · VEHICLES SHOWN</Text>
            <Text variant="caption" color={colors.textSecondary}>Top two {brandName} models. Change or remove either. At least one stays.</Text>
            <HeroVehiclePair vehicles={vehicles} onChange={setPickerSlot} onRemove={(i) => setVehicles((v) => (v.length > 1 ? v.filter((_, j) => j !== i) : v))}
              notes={vehicles.map((v) => (schemeFor(v.product) ? null : 'No offer for this model right now'))} />
          </View>
        ) : null}
        {brandReady ? (
          <View style={{ gap: space.xs }}>
            <Text variant="overline" color={colors.textSecondary}>3 · OFFER (LIVE SCHEME)</Text>
            {products.map((p) => (
              <Card key={p} style={{ gap: 0, paddingVertical: space.xs }}>
                {products.length > 1 ? <Text variant="label" color={colors.textSecondary}>For {vehicles.filter((v) => v.product === p).map((v) => v.name).join(', ')}</Text> : null}
                {(feed[p] ?? []).map((s, i, arr) => {
                  const on = schemeFor(p)?.id === s.id;
                  return (
                    <PressableScale key={s.id} onPress={() => setSchemeByProduct((m) => ({ ...m, [p]: s.id }))} accessibilityRole="radio" accessibilityState={{ selected: on }}
                      accessibilityLabel={`${s.name}, ${s.tenure} months, ${schemeTerms(s)}${s.validTill ? `, valid till ${fmtDay(s.validTill)}` : ''}`}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 64, ...(i < arr.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : {}) }}>
                      <Icon name={on ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={on ? colors.primary : colors.textSecondary} />
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text variant="bodyStrong">{s.name} · {s.tenure} months</Text>
                        <Text variant="caption" color={colors.textSecondary}>{schemeTerms(s)}{s.validTill ? ` · valid till ${fmtDay(s.validTill)}` : ' · open-ended'}</Text>
                      </View>
                      <Pill label="Approved" tone="success" />
                    </PressableScale>
                  );
                })}
                {!(feed[p] ?? []).length ? <Text variant="body" color={colors.textSecondary}>No offer for these models right now.</Text> : null}
              </Card>
            ))}
            <Text variant="caption" color={colors.textSecondary}>Rates and fees come from the bank's scheme feed. They cannot be typed or changed.</Text>
            <PreferenceSwitch title="Show EMI for each model" value={showEmi} onChange={setShowEmi}
              caption={showEmi ? shown.map((s) => `${shortModel(s.model)} EMI from ${inr(emiFor(s.model, s.scheme))}`).join(' · ') : 'Off: the bank’s general line is used instead of the rate and fee text'} />
          </View>
        ) : null}
        {brandReady ? (
          <View style={{ gap: space.xs }}>
            <Text variant="overline" color={colors.textSecondary}>4 · VOICE AND FORMAT</Text>
            <Segmented<Voice> value={voice} onChange={setVoice} options={[{ value: 'hinglish', label: 'Hinglish' }, { value: 'english', label: 'English' }, { value: 'none', label: 'No voice' }]} />
            <Segmented<Format> value={format} onChange={setFormat} options={[{ value: 'video', label: 'Video' }, { value: 'banner', label: 'Banner' }, { value: 'both', label: 'Both' }]} />
            <Text variant="caption" color={colors.textSecondary}>Video: a 20-second Reel. Voice applies to video only. Print is made from the banner later.</Text>
          </View>
        ) : null}
        {brand ? <VehiclePicker visible={pickerSlot !== null} slot={pickerSlot ?? 0} oem={brand} current={pickerSlot !== null ? vehicles[pickerSlot] : undefined}
          other={pickerSlot !== null ? vehicles[pickerSlot === 0 ? 1 : 0] : undefined} onClose={() => setPickerSlot(null)}
          onUse={(m) => { setVehicles((v) => v.map((x, i) => (i === pickerSlot ? m : x))); setPickerSlot(null); }} /> : null}
      </>
    );
  } else if (step === 2 && route2 === 'gallery') {
    const chosen = templateId ? starterById(templateId) : null;
    footer = (
      <>
        <Button label={chosen ? `Use ${chosen.name}` : 'Pick a starter'} onPress={useTemplate} disabled={!chosen} />
        <Button label="Or write it myself" variant="secondary" onPress={() => setRoute2('prompt')} />
      </>
    );
    body = (
      <>
        <Text variant="h2">Choose a starter</Text>
        <Text variant="body" color={colors.textSecondary}>Approved {brandName} offer templates with your two models. You can edit every word on the next step.</Text>
        <TemplateGallery templates={starters} value={templateId} onSelect={setTemplateId} dealer={dealer} oem={brandName ?? ''} vehicles={shown.length ? shown : vehicles.map((model) => ({ model }))} today={today} />
      </>
    );
  } else if (step === 2) {
    title = 'Your message';
    footer = (
      <>
        <Button label="Create preview" onPress={createPreview} disabled={!prompt.trim() || promptHits.length > 0 || composer === 'generating'} loading={composer === 'generating'} />
        <Button label="Write it myself" variant="secondary" onPress={writeMyself} />
      </>
    );
    body = (
      <>
        <Text variant="h2">Your message</Text>
        <Text variant="body" color={colors.textSecondary}>Say in your own words what to promote. We write the headline and offer line into an approved template, and you check them next.</Text>
        <PromptComposer value={prompt} onChange={setPrompt} mood={mood} onMood={setMood} ctx={ctx} brandName={brandName} state={composer}
          onReadyMade={(l) => enterStep3(null, { headline: l, offerLine: '', subText: '' }, 'VIS-NONE', resolveOfferEnds('thisWeek', today, schemeEnd).date, [])} />
        {regens ? <Text variant="caption" color={colors.textSecondary}>{REGEN_PER_HOUR - regens} more previews this hour.</Text> : null}
      </>
    );
  } else if (step === 3) {
    title = 'Check your creative';
    const label = preview === 'banner' || format === 'banner' ? 'Make banner' : format === 'both' ? 'Make video and banner' : 'Make video';
    footer = <Button label={label} onPress={make} disabled={!canMake} />;
    const ends = [3, 7, 14, 30].map((d) => addDays(today, d)).filter((d) => d <= maxEnd);
    body = (
      <>
        <Text variant="h2">Check your creative</Text>
        {format === 'both' ? <Segmented<'video' | 'banner'> value={preview} onChange={setPreview} options={[{ value: 'video', label: 'Video' }, { value: 'banner', label: 'Banner' }]} /> : null}
        <View style={{ alignItems: 'center', gap: space.sm }}>
          {frame}
          {preview === 'video' ? (
            <Segmented<Scene> value={scene} onChange={setScene} options={scenesFor(vehicles.length).map((s) => ({ value: s.id, label: s.id === 'v1' ? shortModel(vehicles[0]!) : s.id === 'v2' ? shortModel(vehicles[1]!) : s.label }))} />
          ) : <View style={{ alignSelf: 'stretch' }}><PreferenceSwitch title="Show print margin" caption="Draws the 5% safe zone that every word stays inside" value={safe} onChange={setSafe} /></View>}
        </View>
        {notes.map((n) => <Banner key={n} tone="info" icon="information" title={n} />)}
        <Card style={{ gap: space.sm }}>
          <Text variant="overline" color={colors.textSecondary}>ADDED AUTOMATICALLY</Text>
          <BrandLockup dealer={dealer} oem={brandName} variant="row" />
          {[`Bank rate and fee text for each model${emiOn ? '' : ' (general line, EMI off)'}`, '“Dealer offer. T&C apply.”'].map((l) => (
            <View key={l} style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}><Icon name="lock" size={16} color={creativeTone.lock} /><Text variant="caption" color={colors.textSecondary}>{l}</Text></View>
          ))}
          <DisclosureStrip text={disclosureText(shown, emiOn)} dealerOffer={offerLine ? dealerOfferLine(offerEnds) : undefined} />
          {financeHook ? <Text variant="caption" color={colors.textSecondary}>{tpl?.name}: the rate, fee and tenure text is always shown.</Text> : null}
        </Card>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {vehicles[0] ? <VehicleThumb model={vehicles[0]} w={56} h={40} /> : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodyStrong">{vehicles.map((v) => v.name).join(' + ')}</Text>
            <Text variant="caption" color={colors.textSecondary}>{vehicles.length > 1 ? `Top two ${brandName} models` : `One ${brandName} model`} · official images</Text>
          </View>
          <Button label="Change" variant="secondary" icon="swap-horizontal" onPress={() => setStep(1)} style={{ minWidth: 120 }} />
        </Card>
        <MarketingTextField label="Headline" kind="headline" value={headline} onChange={setHeadline} ctx={ctx} />
        <MarketingTextField label="Offer line" kind="offerLine" value={offerLine} onChange={setOfferLine} ctx={ctx} optional />
        {format !== 'banner' ? <MarketingTextField label="Sub-text" kind="subText" value={subText} onChange={setSubText} ctx={ctx} optional /> : null}
        {badges.length ? (
          <Card style={{ gap: space.sm }}>
            <Text variant="overline" color={colors.textSecondary}>OFFER BADGES</Text>
            {liveBadges.map((b, i) => <OfferBadgeField key={b.label + i} badge={b} today={today} issue={issues[i] ?? null} onChange={(nb) => setBadges((all) => all.map((x, j) => (j === i ? nb : x)))} />)}
            <Text variant="caption" color={colors.textSecondary}>Amounts are your dealership's own offer, not the bank's. The asterisk and “Dealer offer. T&C apply.” are added for you.</Text>
          </Card>
        ) : null}
        <View style={{ gap: space.xs }}>
          <Text variant="overline" color={colors.textSecondary}>VISUAL</Text>
          <VisualPicker value={visualId} onChange={setVisualId} />
        </View>
        <View style={{ gap: space.xs }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="body" color={colors.textSecondary}>Dealer offer valid till</Text>
            <Text variant="bodyStrong">{fmtDayLong(offerEnds)}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {ends.map((d) => <Chip key={d} compact label={`${daysBetween(today, d)} days`} on={d === offerEnds} onPress={() => setOfferEnds(d)} />)}
          </View>
          <Text variant="caption" color={colors.textSecondary}>Cannot run past {schemeEnd && schemeEnd === maxEnd ? `the scheme end (${fmtDay(maxEnd)})` : `30 days (${fmtDay(maxEnd)})`}.</Text>
        </View>
        {route2 === 'prompt' && prompt.trim() ? <Button label={`Regenerate (${Math.max(0, REGEN_PER_HOUR - regens)} left this hour)`} variant="ghost" icon="refresh" disabled={regens >= REGEN_PER_HOUR} onPress={() => { setStep(2); void createPreview(); }} /> : null}
        {!dealer.name ? <Banner tone="danger" icon="alert-circle" title="Dealership name missing" body={MISSING_NAME_MSG} /> : null}
      </>
    );
  } else {
    title = 'Making';
    footer = <Button label="Keep working" variant="secondary" onPress={() => nav.navigate('Home')} />;
    body = (
      <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
        <Skeleton w={120} h={format === 'banner' ? 150 : 213} r={8} />
        <Text variant="h3" style={{ textAlign: 'center' }}>Making your {making?.title} {format === 'banner' ? 'banner' : 'video'}.</Text>
        <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center' }}>This takes about a minute. You can keep working: it will be on Home and in My creatives when it is ready.</Text>
        <Text variant="caption" color={colors.textSecondary}>Demo: rendering is simulated.</Text>
      </Card>
    );
  }
  return (
    <JourneyScreen title={title} back assistant="creatives" showTerms={false} footer={footer}
      toast={toast.toast?.text} toastTone={toast.toast?.tone}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ExampleTag />
        {step !== 'making' ? <Text variant="label" color={colors.textSecondary}>Step {STEP_TEXT[step as 1 | 2 | 3]}</Text> : null}
      </View>
      {body}
    </JourneyScreen>
  );
}
