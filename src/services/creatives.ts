/**
 * v1.5.0 Feature 4 — Offer creatives (spec 04-offer-emi-videos.md; library §7). PURE logic, no React Native, so the
 * Node tests can load it. Mock data only: brand scope per login, the `heroModels` config and the demo vehicle-image
 * registry, the scheme feed, per-model EMI and the bank disclosure, text screening (MarketingTextField rules), a
 * scripted stand-in for the prompt-to-template generator, the ten starter templates, My creatives seeds, the kill
 * switch (Blocked reasons), the caption builder and the print resolution gate.
 *
 * In production every one of these is decided on the server; the app's checks are the instant pre-check only.
 */
import { PRODUCTS, type ProductId } from '../config/products';
import { DEMO_MODE } from '../config/phases';
import { HONDA_DEMO_DEALER_IDENTITY, isHondaDemoMobile } from '../config/demoDealers';
import { emi, inr } from '../utils/finance';
import type { VideoBlockedReason, VideoStatus } from '../theme/libraryTones';

/* ---------------- Dates (local calendar days, ISO yyyy-mm-dd) ---------------- */
const MS_DAY = 86_400_000;
export const isoDay = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (iso: string): Date => { const [y, m, d] = iso.split('-').map(Number); return new Date(y!, m! - 1, d!); };
export const addDays = (iso: string, n: number): string => isoDay(new Date(parseDay(iso).getTime() + n * MS_DAY + MS_DAY / 2));
export const daysBetween = (fromIso: string, toIso: string): number => Math.round((parseDay(toIso).getTime() - parseDay(fromIso).getTime()) / MS_DAY);
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Sat 5 Dec 2026" */
export const fmtDayLong = (iso: string): string => { const d = parseDay(iso); return `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
/** "5 Dec 2026" */
export const fmtDay = (iso: string): string => { const d = parseDay(iso); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };

/* ---------------- Brands, models and the vehicle-image registry ---------------- */
export type OemId = 'HONDA' | 'HERO' | 'MARUTI' | 'TATA';
export interface Oem { id: OemId; name: string; /** Approved OEM mark in the brand-asset library (demo: drawn as a text plate). */ markAssetId: string | null }
export const OEMS: Record<OemId, Oem> = {
  HONDA: { id: 'HONDA', name: 'Honda', markAssetId: 'OEM-HONDA-WORDMARK' },
  HERO: { id: 'HERO', name: 'Hero', markAssetId: 'OEM-HERO-WORDMARK' },
  MARUTI: { id: 'MARUTI', name: 'Maruti Suzuki', markAssetId: 'OEM-MARUTI-WORDMARK' },
  TATA: { id: 'TATA', name: 'Tata Motors', markAssetId: 'OEM-TATA-WORDMARK' },
};

/** Demo vehicle image (public OEM web image, assets/creatives-demo/, demo flag only). `key` maps to a bundled file in the UI. */
export interface VehicleImage { assetId: string; key: string; px: [number, number]; official: true; demo: true }
export interface VehicleModel { modelId: string; oemId: OemId; name: string; product: ProductId; onRoad: number; image: VehicleImage | null }

const img = (key: string, w: number, h: number): VehicleImage => ({ assetId: `VEH-${key.toUpperCase()}`, key, px: [w, h], official: true, demo: true });

/** The authorised model list per OEM (dealer master) with the demo image registry. `image: null` = "Image coming soon". */
export const MODELS: VehicleModel[] = [
  { modelId: 'honda-activa-6g', oemId: 'HONDA', name: 'Activa 6G', product: 'twoWheeler', onRoad: 98_000, image: img('honda-activa', 360, 240) },
  { modelId: 'honda-shine-125', oemId: 'HONDA', name: 'Shine 125', product: 'twoWheeler', onRoad: 105_000, image: img('honda-shine', 360, 240) },
  { modelId: 'honda-unicorn', oemId: 'HONDA', name: 'Unicorn', product: 'twoWheeler', onRoad: 128_000, image: img('honda-unicorn', 360, 240) },
  { modelId: 'honda-dio-110', oemId: 'HONDA', name: 'Dio 110', product: 'twoWheeler', onRoad: 86_000, image: img('honda-dio', 360, 240) },
  { modelId: 'honda-sp-125', oemId: 'HONDA', name: 'SP 125', product: 'twoWheeler', onRoad: 102_000, image: null },
  { modelId: 'hero-splendor-plus', oemId: 'HERO', name: 'Splendor+ XTEC 2.0', product: 'twoWheeler', onRoad: 92_000, image: img('hero-splendor', 992, 644) },
  { modelId: 'hero-hf-deluxe', oemId: 'HERO', name: 'HF Deluxe', product: 'twoWheeler', onRoad: 72_000, image: img('hero-hf-deluxe', 991, 643) },
  { modelId: 'hero-glamour', oemId: 'HERO', name: 'Glamour', product: 'twoWheeler', onRoad: 99_000, image: img('hero-glamour', 1239, 803) },
  { modelId: 'hero-hf-100', oemId: 'HERO', name: 'HF 100', product: 'twoWheeler', onRoad: 68_000, image: img('hero-hf-100', 489, 308) },
  { modelId: 'hero-passion-plus', oemId: 'HERO', name: 'Passion+', product: 'twoWheeler', onRoad: 84_000, image: null },
  { modelId: 'maruti-swift', oemId: 'MARUTI', name: 'Swift VXi', product: 'car', onRoad: 780_000, image: img('maruti-swift', 430, 260) },
  { modelId: 'maruti-brezza', oemId: 'MARUTI', name: 'Brezza ZXi', product: 'car', onRoad: 1_240_000, image: img('maruti-brezza', 430, 260) },
  { modelId: 'maruti-baleno', oemId: 'MARUTI', name: 'Baleno Zeta', product: 'car', onRoad: 890_000, image: null },
  // Tata: no approved vehicle image in the demo library yet → the brand cannot be used for a creative ("Images coming soon").
  { modelId: 'tata-ace-gold', oemId: 'TATA', name: 'Ace Gold', product: 'cv', onRoad: 620_000, image: null },
  { modelId: 'tata-intra-v30', oemId: 'TATA', name: 'Intra V30', product: 'cv', onRoad: 890_000, image: null },
];
export const modelById = (id: string): VehicleModel | undefined => MODELS.find((m) => m.modelId === id);
/** Short spoken / headline name: "Activa 6G" → "Activa", "Splendor+ XTEC 2.0" → "Splendor+". */
export const shortModel = (m: VehicleModel): string => m.name.split(' ')[0]!;

/** Mock `heroModels` config (owner IDFC Marketing): ranked model ids per OEM. The first two with an image are the defaults. */
export const HERO_MODELS: Record<OemId, { ranked: string[]; approvedBy: string; validTill: string }> = {
  HONDA: { ranked: ['honda-activa-6g', 'honda-shine-125', 'honda-sp-125'], approvedBy: 'IDFC Marketing', validTill: '2027-02-28' },
  HERO: { ranked: ['hero-splendor-plus', 'hero-hf-deluxe', 'hero-glamour'], approvedBy: 'IDFC Marketing', validTill: '2027-02-28' },
  MARUTI: { ranked: ['maruti-swift', 'maruti-brezza', 'maruti-baleno'], approvedBy: 'IDFC Marketing', validTill: '2027-02-28' },
  TATA: { ranked: ['tata-ace-gold', 'tata-intra-v30'], approvedBy: 'IDFC Marketing', validTill: '2027-02-28' },
};
/** Every model of `oem` in the dealer's authorised list (the picker never shows another maker). */
export const modelsFor = (oem: OemId): VehicleModel[] => MODELS.filter((m) => m.oemId === oem);
/** Defaults: the first two ranked models that have an approved image (one if only one has). */
export function heroPairFor(oem: OemId): VehicleModel[] {
  const ranked = HERO_MODELS[oem].ranked.map(modelById).filter((m): m is VehicleModel => !!m?.image);
  const rest = modelsFor(oem).filter((m) => m.image && !ranked.includes(m));
  return [...ranked, ...rest].slice(0, 2);
}
export const brandHasImages = (oem: OemId): boolean => modelsFor(oem).some((m) => !!m.image);

/* ---------------- Dealer (creative profile: dealer master + brand scope) ---------------- */
export type IgState = 'connected' | 'reconnect' | 'none';
export interface CreativeDealer {
  /** Mandatory on every creative. null = missing in the dealer master (demo switch) → Next / Make disabled. */
  name: string | null; place: string; localName?: string; phones: string[];
  logo: 'none' | 'pending' | 'approved'; authorisedBrands: OemId[];
  instagram: { state: IgState; handle?: string; renewsOn?: string };
}
/** Mock dealer master by login (same endings as services/dealer.ts). */
export function creativeDealerFor(mobile: string | undefined, opts: { noName?: boolean } = {}, demo: boolean = DEMO_MODE): CreativeDealer {
  const m = mobile ?? '';
  // v1.5.8-demo: the Honda demo dealer (ends 4444): Honda only, its (fictional) identity, Instagram connected (simulated).
  const honda = isHondaDemoMobile(m, demo);
  const base: CreativeDealer = honda
    ? { name: HONDA_DEMO_DEALER_IDENTITY.name, place: HONDA_DEMO_DEALER_IDENTITY.branch, phones: [HONDA_DEMO_DEALER_IDENTITY.phone], logo: 'none', authorisedBrands: ['HONDA'], instagram: { state: 'connected', handle: HONDA_DEMO_DEALER_IDENTITY.instagramHandle, renewsOn: '2027-01-20' } }
    : m.endsWith('1111')
    ? { name: 'Shree Auto Mall', place: 'Baner, Pune', localName: 'श्री ऑटो मॉल', phones: ['98220 11111'], logo: 'none', authorisedBrands: ['HONDA', 'HERO', 'MARUTI'], instagram: { state: 'connected', handle: 'shreeautomall.pune', renewsOn: '2027-01-20' } }
    : m.endsWith('2222')
      ? { name: 'Sai Motors', place: 'Thane West', phones: ['98200 22222'], logo: 'none', authorisedBrands: ['MARUTI'], instagram: { state: 'none' } }
      : m.endsWith('3333')
        ? { name: 'Tata CV Hub', place: 'Chakan, Pune', phones: ['98230 33333'], logo: 'pending', authorisedBrands: ['TATA'], instagram: { state: 'none' } }
        : { name: 'ABC Motors', place: 'Andheri East, Mumbai', localName: 'एबीसी मोटर्स', phones: ['98190 44444'], logo: 'none', authorisedBrands: ['HERO'], instagram: { state: 'reconnect', handle: 'abcmotors.mumbai' } };
  return opts.noName ? { ...base, name: null } : base;
}
export const MISSING_NAME_MSG = 'Your dealership name is missing from your profile. Contact IDFC to fix it.';
export const dealerMonogram = (name: string | null): string => (name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
/** Brand chips for BrandPicker: only authorised brands; `ready` false when there is no approved image. */
export const brandOptions = (d: CreativeDealer): { oemId: OemId; name: string; ready: boolean; reason?: string }[] =>
  d.authorisedBrands.map((id) => ({ oemId: id, name: OEMS[id].name, ready: brandHasImages(id), reason: brandHasImages(id) ? undefined : 'Images coming soon' }));
/** Server-style scope check (BRAND_NOT_AUTHORISED). */
export const brandAllowed = (d: CreativeDealer, oem: OemId): boolean => d.authorisedBrands.includes(oem);

/* ---------------- Scheme feed (mock; indicative rates from config/products.ts) ---------------- */
export interface Scheme { id: string; name: string; product: ProductId; tenure: number; rate: number; feePct: number; validTill: string | null; templateId: string; templateVersion: number }
export const SCHEMES: Scheme[] = [
  { id: 'TW-STD', name: 'TW standard', product: 'twoWheeler', tenure: 36, rate: 0.165, feePct: 2, validTill: null, templateId: 'OFR-TW', templateVersion: 3 },
  { id: 'TW-FEST', name: 'TW festive scheme', product: 'twoWheeler', tenure: 24, rate: 0.165, feePct: 2, validTill: '2026-11-30', templateId: 'OFR-TW', templateVersion: 3 },
  { id: 'CAR-STD', name: 'Car standard', product: 'car', tenure: 60, rate: 0.095, feePct: 1, validTill: null, templateId: 'OFR-CAR', templateVersion: 2 },
  { id: 'CV-STD', name: 'CV standard', product: 'cv', tenure: 48, rate: 0.115, feePct: 1.5, validTill: null, templateId: 'OFR-CV', templateVersion: 1 },
];
export const schemeById = (id: string): Scheme | undefined => SCHEMES.find((s) => s.id === id);
/** Live schemes for a product on `today` (ended ones drop out of the feed). */
export const schemesFor = (product: ProductId, today: string): Scheme[] => SCHEMES.filter((s) => s.product === product && (!s.validTill || s.validTill >= today));
export const pct = (r: number): string => `${(r * 100).toFixed(2)}%`;
export const feeText = (f: number): string => `${Number.isInteger(f) ? f : f.toFixed(1)}%`;
/** "16.50% · fee 2% · 36 months" */
export const schemeTerms = (s: Scheme): string => `${pct(s.rate)} · fee ${feeText(s.feePct)} · ${s.tenure} months`;

/** Representative loan amount for a model: LTV share of its on-road price (catalogue). Activa 6G ₹98,000 × 90% = ₹88,200. */
export const loanFor = (m: VehicleModel): number => Math.round(PRODUCTS[m.product].ltv * m.onRoad);
/** EMI from the app's own emi(), rounded to the rupee. Activa 6G @ TW standard = ₹3,123. */
export const emiFor = (m: VehicleModel, s: Scheme): number => Math.round(emi(loanFor(m), s.rate, s.tenure));

/* ---------------- Disclosure (DisclosureStrip text; built per vehicle from the scheme feed) ---------------- */
export const DISC_TAIL = 'Subject to credit approval. T&C apply. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans';
export const DISC_GENERAL = 'Vehicle loans from IDFC FIRST Bank. Interest rate, fees and T&C apply. Subject to credit approval. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans';
export const DEALER_OFFER_LINE = 'Dealer offer. T&C apply.';
export interface ShownVehicle { model: VehicleModel; scheme: Scheme }
/**
 * Rate disclosure: one sentence per scheme naming each vehicle's loan, in the order the vehicles appear, then the
 * fixed tail. `showEmi` false → the approved general line DISC-G-1 (no figures).
 */
export function disclosureText(vehicles: ShownVehicle[], showEmi: boolean): string {
  if (!showEmi || !vehicles.length) return DISC_GENERAL;
  const order: string[] = [];
  vehicles.forEach((v) => { if (!order.includes(v.scheme.id)) order.push(v.scheme.id); });
  const parts = order.map((sid) => {
    const vs = vehicles.filter((v) => v.scheme.id === sid);
    const s = vs[0]!.scheme;
    const loans = vs.map((v) => `${inr(loanFor(v.model))} (${v.model.name})`);
    const which = loans.length === 1 ? `a loan of ${loans[0]}` : `loans of ${loans.slice(0, -1).join(', ')} and ${loans[loans.length - 1]}`;
    return `EMI on ${which} for ${s.tenure} months at ${pct(s.rate)} p.a. (reducing). Processing fee ${feeText(s.feePct)} + GST.`;
  });
  return `${parts.join(' ')} ${DISC_TAIL}`;
}
/** Dealer-offer line with the validity: "Dealer offer. T&C apply. Valid till 5 Dec 2026." */
export const dealerOfferLine = (offerEnds?: string): string => (offerEnds ? `${DEALER_OFFER_LINE} Valid till ${fmtDay(offerEnds)}.` : DEALER_OFFER_LINE);

/* ---------------- Screening (MarketingTextField + prompt; the server re-runs it and decides) ---------------- */
export type TextKind = 'prompt' | 'headline' | 'offerLine' | 'subText';
export const TEXT_MAX: Record<TextKind, number> = { prompt: 200, headline: 90, offerLine: 60, subText: 90 };
export type ScreenReason = 'PHONE' | 'LINK' | 'HANDLE' | 'PERCENT' | 'NUMBER' | 'FINANCE' | 'CLAIM' | 'LENDER' | 'OTHER_BRAND' | 'MISBRAND' | 'LOCKED' | 'PLAIN' | 'LOTTERY' | 'LENGTH' | 'MODEL_NOT_SHOWN';
export interface ScreenHit { reason: ScreenReason; word: string; start: number; end: number; message: string }
/** Category lines for the prompt's danger Banner (closed list). */
export const REASON_CATEGORY: Record<ScreenReason, string> = {
  PHONE: 'Phone numbers come from your profile.', LINK: 'Links are not allowed.', HANDLE: 'Handles are not allowed.',
  PERCENT: 'Rates and EMI come from the bank-approved scheme.', NUMBER: 'Numbers and amounts are not allowed in text. Use the offer badges.',
  FINANCE: 'Rates and EMI come from the bank-approved scheme.', CLAIM: 'Claims like this are not allowed.', LENDER: 'Another lender cannot be named.',
  OTHER_BRAND: 'Only your authorised brand can be named.', MISBRAND: 'The brand of a model comes from the model list.',
  LOCKED: 'Your name, logo, brand mark and bank text are always added and cannot be changed.', PLAIN: 'Plain text only: no emoji or line breaks.',
  LOTTERY: 'This offer is not available in your state yet.', LENGTH: 'Too long.', MODEL_NOT_SHOWN: 'The offer names a model that is not shown.',
};
interface Rule { reason: ScreenReason; re: RegExp; message: (w: string) => string }
const W = (words: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const LENDERS = ['hdfc', 'icici', 'sbi', 'axis', 'kotak', 'bajaj finance', 'bajaj finserv', 'tata capital', 'hero fincorp', 'l&t finance', 'muthoot', 'shriram', 'mahindra finance', 'au small finance', 'cholamandalam'];
/** Every maker name the screen knows; the featured brand's own name is allowed. "hero" is only a brand in "Hero MotoCorp" / "Hero Honda". */
const OEM_WORDS: { oem: OemId | null; re: string }[] = [
  { oem: 'HONDA', re: 'honda' }, { oem: 'HERO', re: 'hero motocorp|hero honda' }, { oem: 'MARUTI', re: 'maruti suzuki|maruti|suzuki' }, { oem: 'TATA', re: 'tata motors|tata' },
  { oem: null, re: 'tvs|bajaj|yamaha|royal enfield|hyundai|mahindra|kia|toyota|ather|ola electric|ola|renault|skoda|volkswagen|mg motor|ashok leyland|eicher|piaggio' },
];
const RULES: Rule[] = [
  { reason: 'PHONE', re: /\+?\d[\d\s-]{8,}\d/g, message: () => 'Remove the phone number' },
  { reason: 'LINK', re: /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|in|net|org|co|io|app)\b/giu, message: () => 'Remove the link' },
  { reason: 'HANDLE', re: /@[\p{L}\p{N}_.]+/gu, message: () => 'Remove the link' },
  { reason: 'PERCENT', re: /%|\bper ?cent\b|\bprati?shat\b/giu, message: () => 'Remove the % sign' },
  { reason: 'FINANCE', re: W(['interest', 'rates?', 'emis?', 'fees?', 'down ?payment', 'loans?', 'finance', 'financing', 'cash ?back', 'apr', 'processing', 'byaj', 'kist']), message: (w) => `This claim isn't allowed: ${w}` },
  { reason: 'CLAIM', re: W(['zero cost', 'no cost', 'guaranteed?', 'guarantee', 'instant approval', 'pakka approval', 'lowest', 'cheapest', 'best', 'no hidden charges', 'official', 'authori[sz]ed', 'number one', 'no\\.? ?1']), message: (w) => `This claim isn't allowed: ${w}` },
  { reason: 'NUMBER', re: /[₹]|\b(?:rs\.?|inr|rupees?)(?![\p{L}])|\d+|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|lakhs?|crores?|hazaa?r)\b/giu, message: () => 'Remove the number' },
  { reason: 'LOTTERY', re: W(['lucky draw', 'lottery', 'raffle', 'prize']), message: () => 'This offer is not available in your state yet.' },
  { reason: 'LOCKED', re: W(['remove my name', 'without my name', 'my name off', 'hide (?:the )?small print', 'small print', 'no disclaimer', 'without (?:the )?disclaimer', 'hide (?:the )?bank', 'remove (?:the )?logo', 'no t&c']), message: () => 'Your name, logo and the bank text are always shown' },
  { reason: 'PLAIN', re: /[\n\r]|\p{Extended_Pictographic}/gu, message: () => 'Plain text only: remove the emoji or line break' },
];

/** Normalise for matching while keeping a map back to the original indices (lower case, zero-width out, Devanagari digits in). */
function normalise(text: string): { s: string; map: number[] } {
  let s = ''; const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (/[​-‍﻿]/.test(ch)) continue;
    const code = ch.charCodeAt(0);
    const out = code >= 0x0966 && code <= 0x096f ? String(code - 0x0966) : ch.toLowerCase().length === 1 ? ch.toLowerCase() : ch;
    s += out; map.push(i);
  }
  map.push(text.length);
  return { s, map };
}

export interface ScreenContext { brand: OemId; /** Models drawn on the creative (offer line must not name another). */ shown?: VehicleModel[] }
/**
 * Screen one text slot or the prompt. Returns the hits (with original-text ranges for underlining) in reading order.
 * Prompt: LOCKED requests are not hits (they are ignored and reported as a note by the generator).
 */
export function screenText(text: string, kind: TextKind, ctx: ScreenContext): ScreenHit[] {
  const { s, map } = normalise(text);
  const hits: ScreenHit[] = [];
  // The featured brand's own model names are allowed even with digits ("Activa 6G", "Shine 125").
  const allowed: [number, number][] = [];
  for (const model of modelsFor(ctx.brand)) {
    for (const nm of [model.name, shortModel(model)]) {
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${nm.toLowerCase().replace(/[.+]/g, (c) => `\\${c}`)}(?![\\p{L}\\p{N}])`, 'gu');
      for (const m of s.matchAll(re)) allowed.push([map[m.index!]!, map[m.index! + m[0].length] ?? text.length]);
    }
  }
  const covered = (a: number, b: number) => hits.some((h) => a < h.end && b > h.start) || allowed.some(([x, y]) => a >= x && b <= y);
  const push = (reason: ScreenReason, a: number, b: number, message: string) => {
    const start = map[a]!, end = map[b] ?? text.length;
    if (!covered(start, end)) hits.push({ reason, word: text.slice(start, end), start, end, message });
  };
  for (const r of RULES) {
    if (kind === 'prompt' && r.reason === 'LOCKED') continue;
    for (const m of s.matchAll(new RegExp(r.re.source, r.re.flags))) push(r.reason, m.index!, m.index! + m[0].length, r.message(text.slice(map[m.index!]!, map[m.index! + m[0].length] ?? text.length)));
  }
  for (const m of s.matchAll(W(LENDERS))) push('LENDER', m.index!, m.index! + m[0].length, "Another brand's name isn't allowed");
  const brandName = OEMS[ctx.brand].name;
  // "Hero Activa": the brand of a model comes from the model master.
  for (const m of s.matchAll(/(?<![\p{L}])hero\s+([\p{L}+]+)/gu)) {
    const model = MODELS.find((x) => shortModel(x).toLowerCase() === m[1]!.toLowerCase());
    if (model && model.oemId !== 'HERO') push('MISBRAND', m.index!, m.index! + m[0].length, `“${shortModel(model)}” is a ${OEMS[model.oemId].name} model, not Hero`);
  }
  for (const o of OEM_WORDS) {
    if (o.oem === ctx.brand) continue;
    for (const m of s.matchAll(W([o.re]))) push('OTHER_BRAND', m.index!, m.index! + m[0].length, "Another brand's name isn't allowed");
  }
  // Another brand's model ("Activa" for a Hero dealer).
  for (const model of MODELS) {
    if (model.oemId === ctx.brand) continue;
    for (const m of s.matchAll(W([shortModel(model).toLowerCase().replace(/[+]/g, '\\+')]))) {
      push('OTHER_BRAND', m.index!, m.index! + m[0].length, `“${shortModel(model)}” is not a ${brandName} model. Your dealership is authorised for ${brandName} only.`);
    }
  }
  if (kind === 'offerLine' && ctx.shown) {
    for (const model of modelsFor(ctx.brand)) {
      if (ctx.shown.some((v) => v.modelId === model.modelId)) continue;
      // A model named in the offer line that is not on the creative (a shown model sharing the word is fine: "Activa").
      if (ctx.shown.some((v) => shortModel(v).toLowerCase() === shortModel(model).toLowerCase())) continue;
      for (const m of s.matchAll(W([shortModel(model).toLowerCase().replace(/[+]/g, '\\+')]))) {
        const start = map[m.index!]!, end = map[m.index! + m[0].length] ?? text.length;
        if (!hits.some((h) => start < h.end && end > h.start)) hits.push({ reason: 'MODEL_NOT_SHOWN', word: text.slice(start, end), start, end, message: `Add ${model.name} to the vehicles, or reword` });
      }
    }
  }
  if (text.length > TEXT_MAX[kind]) hits.push({ reason: 'LENGTH', word: '', start: TEXT_MAX[kind], end: text.length, message: `Keep it to ${TEXT_MAX[kind]} characters` });
  return hits.sort((a, b) => a.start - b.start);
}
/** Distinct category lines for a blocked prompt ("Rates and EMI come from the bank-approved scheme. Please reword."). */
export const hitCategories = (hits: ScreenHit[]): string[] => [...new Set(hits.map((h) => h.reason === 'OTHER_BRAND' ? h.message : REASON_CATEGORY[h.reason]))];
/** Does the prompt ask to change a locked part ("remove my name", "hide the small print")? Ignored, with a note. */
export const asksLockedChange = (prompt: string): boolean => new RegExp(RULES.find((r) => r.reason === 'LOCKED')!.re.source, 'iu').test(normalise(prompt).s);

/* ---------------- Approved visuals, mood ---------------- */
export type VisualId = 'VIS-NONE' | 'VIS-HELMET-01' | 'VIS-PETROL-01' | 'VIS-GIFT-01' | 'VIS-KEYS-01' | 'VIS-SHIELD-01' | 'VIS-COIN-01';
export const VISUALS: { id: VisualId; label: string; item?: string }[] = [
  { id: 'VIS-HELMET-01', label: 'Helmet', item: 'helmet' }, { id: 'VIS-PETROL-01', label: 'Petrol can', item: 'petrol' },
  { id: 'VIS-GIFT-01', label: 'Gift box', item: 'gift' }, { id: 'VIS-COIN-01', label: 'Gold coin', item: 'coin' },
  { id: 'VIS-SHIELD-01', label: 'Insurance shield', item: 'insurance' }, { id: 'VIS-KEYS-01', label: 'Keys', item: 'keys' },
  { id: 'VIS-NONE', label: 'None' },
];
export type MoodPalette = 'brandRed' | 'warmGold' | 'freshGreen';
export type MoodMusic = 'upbeat' | 'warm' | 'calm' | 'none';
export type MoodEnergy = 'calm' | 'medium' | 'high';
export interface Mood { palette: MoodPalette; music: MoodMusic; energy: MoodEnergy }
export const DEFAULT_MOOD: Mood = { palette: 'brandRed', music: 'upbeat', energy: 'medium' };
export const PROMPT_EXAMPLES = ['Free helmet with every Activa', 'Free first tank of petrol this week', 'Exchange your old bike this month'];
/** Ready-made lines (approved list) when the generator is down. */
export const READY_MADE_LINES = ['Ride home this week', 'Visit us for this week’s offer', 'Book your test ride today'];

/* ---------------- Prompt-to-template (scripted stand-in for the server model; output is screened like typed text) ---------------- */
export type OfferEndsRel = 'today' | 'thisWeekend' | 'thisWeek' | 'twoWeeks' | 'thisMonth';
const REL_DAYS: Record<OfferEndsRel, number> = { today: 0, thisWeekend: 2, thisWeek: 7, twoWeeks: 14, thisMonth: 30 };
const REL_PHRASE: Record<OfferEndsRel, string> = { today: 'today', thisWeekend: 'this weekend', thisWeek: 'this week', twoWeeks: 'these two weeks', thisMonth: 'this month' };
/** Server conversion: relative → a real date, capped at the scheme end and 30 days. */
export function resolveOfferEnds(rel: OfferEndsRel, today: string, schemeEnd: string | null): { date: string; capped: 'scheme' | 'max' | null } {
  let date = addDays(today, REL_DAYS[rel]); let capped: 'scheme' | 'max' | null = null;
  const max = addDays(today, 30);
  if (date > max) { date = max; capped = 'max'; }
  if (schemeEnd && date > schemeEnd) { date = schemeEnd; capped = 'scheme'; }
  return { date, capped };
}
/** Latest allowed "valid till" for a creative (the dealer can shorten, never extend past this). */
export const maxOfferEnd = (today: string, schemeEnd: string | null): string => (schemeEnd && schemeEnd < addDays(today, 30) ? schemeEnd : addDays(today, 30));

export interface Generated {
  headline: string; offerLine: string; subText: string; visualId: VisualId;
  offerEnds: { type: 'relative'; value: OfferEndsRel }; mood: Mood; unsupported: string[];
}
export interface GenContext { brand: OemId; vehicles: VehicleModel[]; dealerName: string; mood?: Partial<Mood> }

function detectRel(p: string): OfferEndsRel {
  if (/\b(today|aaj)\b/.test(p)) return 'today';
  if (/\bweekend\b/.test(p)) return 'thisWeekend';
  if (/\b(this month|is mahine|month)\b/.test(p)) return 'thisMonth';
  if (/\b(two weeks|do hafte)\b/.test(p)) return 'twoWeeks';
  return 'thisWeek';
}
function detectMood(p: string, base: Partial<Mood> = {}): Mood {
  const m: Mood = { ...DEFAULT_MOOD, ...base };
  if (/\b(gold|golden|sunehra)\b/.test(p)) m.palette = 'warmGold';
  if (/\b(green|hara)\b/.test(p)) m.palette = 'freshGreen';
  if (/\b(red|laal|lal)\b/.test(p)) m.palette = 'brandRed';
  if (/\b(energetic|josh|high energy|fast)\b/.test(p)) m.energy = 'high';
  if (/\b(calm|shaant|slow)\b/.test(p)) { m.energy = 'calm'; if (!base.music) m.music = 'calm'; }
  if (/\b(no music|bina music)\b/.test(p)) m.music = 'none';
  return m;
}
/**
 * The scripted generator: same JSON contract as the server's schema-constrained model. It is never given the rate, EMI or
 * fee and its output has no field for them. Call only after the prompt passed screenText. Fields are screened again by
 * `screenGenerated`; a failing one is blanked.
 */
export function generateCreative(prompt: string, ctx: GenContext): Generated {
  const p = normalise(prompt).s;
  const rel = detectRel(p);
  const named = ctx.vehicles.find((v) => new RegExp(`\\b${shortModel(v).toLowerCase().replace(/[+]/g, '\\+')}\\b`).test(p));
  const lead = named ?? ctx.vehicles[0]!;
  const vis = VISUALS.find((v) => v.item && new RegExp(`\\b${v.item}`).test(p) || (v.item === 'petrol' && /\b(tank|fuel)\b/.test(p)) || (v.item === 'coin' && /\bgold\b/.test(p) && /\bcoin\b/.test(p)));
  const visualId: VisualId = vis?.id ?? (/\bexchange\b/.test(p) ? 'VIS-KEYS-01' : 'VIS-NONE');
  const when = REL_PHRASE[rel];
  const headline = `Ride home your ${shortModel(lead)} ${when}`;
  const every = named ? ` with every ${named.name}` : ` ${when}`;
  const offerLine = visualId === 'VIS-HELMET-01' ? `Free helmet${every}`
    : visualId === 'VIS-PETROL-01' ? `Free first tank of petrol${every}`
      : visualId === 'VIS-SHIELD-01' ? `Free insurance${every}`
        : visualId === 'VIS-GIFT-01' || visualId === 'VIS-COIN-01' ? `A gift${every}`
          : /\bexchange\b/.test(p) ? `Exchange your old vehicle ${when}` : `Special offer ${when}`;
  const sub = `${when[0]!.toUpperCase()}${when.slice(1)} only at ${ctx.dealerName}`;
  const unsupported: string[] = [];
  if (/\b(phone|number|call|whatsapp)\b/.test(p)) unsupported.push('Your phone numbers come from your profile and are already in the footer.');
  if (asksLockedChange(prompt)) unsupported.push(REASON_CATEGORY.LOCKED);
  return {
    headline: headline.slice(0, TEXT_MAX.headline), offerLine: offerLine.slice(0, TEXT_MAX.offerLine), subText: sub.slice(0, TEXT_MAX.subText),
    visualId, offerEnds: { type: 'relative', value: rel }, mood: detectMood(p, ctx.mood), unsupported,
  };
}
/** Output screening: each text field screened exactly like typed text; a failing field is blanked (dealer asked to write it). */
export function screenGenerated(g: Generated, ctx: ScreenContext): { out: Generated; blanked: ('headline' | 'offerLine' | 'subText')[] } {
  const out = { ...g }; const blanked: ('headline' | 'offerLine' | 'subText')[] = [];
  (['headline', 'offerLine', 'subText'] as const).forEach((k) => { if (screenText(out[k], k, ctx).length) { out[k] = ''; blanked.push(k); } });
  if (!VISUALS.some((v) => v.id === out.visualId)) out.visualId = 'VIS-NONE';
  return { out, blanked };
}

/* ---------------- Starter templates (step 2 gallery; library "Modular slots" presets) ---------------- */
export type BadgeLabel = 'Down payment' | 'Exchange bonus' | 'Discount' | 'Corporate' | 'Insurance off' | 'Gift' | 'Delivery by' | 'Price protected till' | 'EMI from' | 'Tenure' | 'Rate';
export interface Badge { label: BadgeLabel; kind: 'inr' | 'gift' | 'date' | 'scheme'; value: string }
export const GIFT_LIST = ['1 g gold coin', '10 g silver', 'Tablet', 'Speaker', 'Smart watch'];
export interface StarterTemplate {
  id: string; version: number; name: string; hook: string; background: 'BG-CREAM' | 'BG-YELLOW'; foreground: 'FG-NONE' | 'FG-BURST' | 'FG-COIN';
  visualId: VisualId; financeHook: boolean; /** Lucky-draw variants are hidden until Legal clears the state. */ luckyDraw?: boolean;
  text: (c: { brand: string; lead: VehicleModel; dealerName: string }) => { headline: string; offerLine: string; subText: string };
  badges: (today: string) => Badge[];
}
const inrBadge = (label: BadgeLabel, n: number): Badge => ({ label, kind: 'inr', value: String(n) });
export const STARTERS: StarterTemplate[] = [
  { id: 'OFR-HELMET', version: 3, name: 'Free helmet', hook: 'A helmet with every bike', background: 'BG-CREAM', foreground: 'FG-BURST', visualId: 'VIS-HELMET-01', financeHook: false,
    text: ({ brand, lead }) => ({ headline: `Ride home a ${brand} this week`, offerLine: `Free helmet with every ${lead.name}`, subText: 'This week only' }), badges: () => [] },
  { id: 'OFR-PETROL', version: 2, name: 'Free petrol', hook: 'First tank on the dealer', background: 'BG-CREAM', foreground: 'FG-BURST', visualId: 'VIS-PETROL-01', financeHook: false,
    text: ({ brand, lead }) => ({ headline: `Ride home a ${brand} this week`, offerLine: `Free first tank of petrol with every ${shortModel(lead)}`, subText: 'This week only' }), badges: () => [] },
  { id: 'OFR-LOWDP', version: 1, name: 'Low down payment', hook: 'Small first payment', background: 'BG-CREAM', foreground: 'FG-NONE', visualId: 'VIS-NONE', financeHook: true,
    text: ({ lead }) => ({ headline: `Take your ${shortModel(lead)} home for a small first payment`, offerLine: '', subText: 'Book today' }), badges: () => [inrBadge('Down payment', 5999)] },
  { id: 'OFR-EXCHANGE', version: 1, name: 'Exchange bonus', hook: 'Bring your old vehicle', background: 'BG-CREAM', foreground: 'FG-BURST', visualId: 'VIS-KEYS-01', financeHook: false,
    text: () => ({ headline: 'Swap your old vehicle for a new ride', offerLine: 'Exchange bonus on your old vehicle', subText: 'This month only' }), badges: () => [inrBadge('Exchange bonus', 5000)] },
  { id: 'OFR-STACK', version: 1, name: 'Benefits stack', hook: 'Every benefit itemised', background: 'BG-CREAM', foreground: 'FG-NONE', visualId: 'VIS-NONE', financeHook: false,
    text: ({ brand }) => ({ headline: `Big benefits on every ${brand}`, offerLine: '', subText: 'This month only' }),
    badges: () => [inrBadge('Discount', 3000), inrBadge('Exchange bonus', 5000), inrBadge('Corporate', 2000)] },
  { id: 'OFR-EMI', version: 1, name: 'EMI / easy payments', hook: 'Monthly figures from the scheme', background: 'BG-CREAM', foreground: 'FG-NONE', visualId: 'VIS-NONE', financeHook: true,
    text: ({ lead }) => ({ headline: `Your ${shortModel(lead)}, on easy monthly instalments`, offerLine: 'Easy monthly instalments with IDFC FIRST Bank', subText: 'Ask us for the scheme details' }),
    badges: () => [{ label: 'EMI from', kind: 'scheme', value: '' }, { label: 'Tenure', kind: 'scheme', value: '' }, { label: 'Rate', kind: 'scheme', value: '' }] },
  { id: 'OFR-INSURANCE', version: 1, name: 'Free insurance', hook: 'Dealer pays the insurance', background: 'BG-CREAM', foreground: 'FG-BURST', visualId: 'VIS-SHIELD-01', financeHook: false,
    text: ({ brand }) => ({ headline: `Ride home a ${brand} this week`, offerLine: 'Insurance on us this week', subText: 'This week only' }), badges: () => [inrBadge('Insurance off', 2500)] },
  { id: 'OFR-GIFT', version: 1, name: 'Free gift', hook: 'A gift with every booking', background: 'BG-YELLOW', foreground: 'FG-COIN', visualId: 'VIS-COIN-01', financeHook: false,
    text: () => ({ headline: 'Book now and take home a gift', offerLine: 'A gift with every booking', subText: 'While stocks last' }), badges: () => [{ label: 'Gift', kind: 'gift', value: GIFT_LIST[0]! }] },
  { id: 'OFR-GIFT-DRAW', version: 1, name: 'Lucky draw', hook: 'Prize draw for buyers', background: 'BG-YELLOW', foreground: 'FG-COIN', visualId: 'VIS-GIFT-01', financeHook: false, luckyDraw: true,
    text: () => ({ headline: 'Book now', offerLine: '', subText: '' }), badges: () => [] },
  { id: 'OFR-DELIVER', version: 1, name: 'Assured festive delivery', hook: 'Delivered before the festival', background: 'BG-YELLOW', foreground: 'FG-NONE', visualId: 'VIS-KEYS-01', financeHook: false,
    text: () => ({ headline: 'Book today, ride home in time', offerLine: 'Assured delivery from our showroom', subText: 'Delivery promise from your dealer' }), badges: (t) => [{ label: 'Delivery by', kind: 'date', value: addDays(t, 10) }] },
  { id: 'OFR-PROTECT', version: 1, name: 'Price protection', hook: 'Book before the price changes', background: 'BG-CREAM', foreground: 'FG-NONE', visualId: 'VIS-NONE', financeHook: false,
    text: () => ({ headline: 'Book now, beat the price change', offerLine: 'Today’s price held for your booking', subText: 'Price promise from your dealer' }), badges: (t) => [{ label: 'Price protected till', kind: 'date', value: addDays(t, 30) }] },
];
/** States where Legal has cleared lucky draws (none yet). */
export const LUCKY_DRAW_STATES: string[] = [];
/** The gallery for a dealer: ten starters; lucky draw only where cleared. */
export const startersFor = (stateCode = 'MH'): StarterTemplate[] => STARTERS.filter((t) => !t.luckyDraw || LUCKY_DRAW_STATES.includes(stateCode));
export const starterById = (id: string): StarterTemplate | undefined => STARTERS.find((t) => t.id === id);
/** Date caps for badges: delivery within 45 days, price protection within 60 days, both in the future. */
export const BADGE_DATE_CAP: Partial<Record<BadgeLabel, number>> = { 'Delivery by': 45, 'Price protected till': 60 };
/** OfferBadgeField validation (C7). Returns a reason per invalid badge index. */
export function badgeIssues(badges: Badge[], today: string): (string | null)[] {
  return badges.map((b) => {
    if (b.kind === 'inr') { const n = Number(b.value); return !/^\d{1,7}$/.test(b.value) || n <= 0 ? 'Enter an amount in rupees' : null; }
    if (b.kind === 'gift') return GIFT_LIST.includes(b.value) || (b.value.length > 0 && b.value.length <= 24 && !screenText(b.value, 'offerLine', { brand: 'HONDA' }).some((h) => h.reason !== 'OTHER_BRAND')) ? null : 'Pick a gift from the list';
    if (b.kind === 'date') {
      if (!b.value || b.value <= today) return 'Pick a date in the future';
      const cap = BADGE_DATE_CAP[b.label]; return cap && daysBetween(today, b.value) > cap ? `Pick a date within ${cap} days` : null;
    }
    return null;
  });
}
/** Scheme badges (EMI from / Tenure / Rate) filled from the live scheme, never typed. EMI from = lowest EMI shown. */
export function schemeBadges(vehicles: ShownVehicle[]): Badge[] {
  if (!vehicles.length) return [];
  const low = vehicles.reduce((a, v) => (emiFor(v.model, v.scheme) < emiFor(a.model, a.scheme) ? v : a));
  return [{ label: 'EMI from', kind: 'scheme', value: inr(emiFor(low.model, low.scheme)) }, { label: 'Tenure', kind: 'scheme', value: `${low.scheme.tenure} months` }, { label: 'Rate', kind: 'scheme', value: `${pct(low.scheme.rate)} p.a.` }];
}
export const badgeValueText = (b: Badge): string => (b.kind === 'inr' ? inr(Number(b.value) || 0) : b.kind === 'date' ? fmtDay(b.value) : b.value);

/* ---------------- Creatives (My creatives), kill switch, ledger ---------------- */
export type CreativeKind = 'offer' | 'festive' | 'delivery';
export type CreativeFormat = 'video' | 'banner' | 'print';
export type PrintSizeId = 'A5' | 'A4' | 'A3' | '18x24';
export interface Creative {
  id: string; /** One Make job can produce a video and a banner (Format: Both). */ jobId: string; kind: CreativeKind; format: CreativeFormat; title: string; createdOn: string;
  status: VideoStatus; blockedReason?: VideoBlockedReason; templateId: string; templateVersion: number;
  brand?: OemId; vehicles: string[]; schemeId?: string; showEmi: boolean; headline: string; offerLine: string; subText: string; visualId: VisualId;
  badges?: Badge[]; offerEnds?: string; voice: 'hinglish' | 'english' | 'none'; mood?: Mood; dealerName: string; dealerPlace: string;
  printSize?: PrintSizeId; printFile?: 'pdf' | 'jpeg'; postedUrl?: string; /** Delivery: first name + surname initial only. */ customer?: string;
}
/** Templates Compliance has withdrawn (kill switch, mock: none). */
export const WITHDRAWN_TEMPLATES = new Set<string>();
/** Vehicle / OEM assets withdrawn (kill switch, mock: none). */
export const WITHDRAWN_ASSETS = new Set<string>();

/**
 * Status as shown: Posted stays Posted (it cannot be recalled). Otherwise the kill switch moves an unposted creative to
 * Blocked: offer ended (its valid-till or the scheme's end has passed), template withdrawn, asset withdrawn, brand no
 * longer authorised.
 */
export function effectiveStatus(c: Creative, today: string, dealer: CreativeDealer): { status: VideoStatus; reason?: VideoBlockedReason } {
  if (c.status === 'posted') return { status: 'posted' };
  if (c.status === 'blocked') return { status: 'blocked', reason: c.blockedReason };
  if (c.status === 'rendering' || c.status === 'failed') return { status: c.status };
  const scheme = c.schemeId ? schemeById(c.schemeId) : undefined;
  if ((c.offerEnds && c.offerEnds < today) || (scheme?.validTill && scheme.validTill < today)) return { status: 'blocked', reason: 'OFFER_ENDED' };
  if (WITHDRAWN_TEMPLATES.has(`${c.templateId}@${c.templateVersion}`)) return { status: 'blocked', reason: 'TEMPLATE_WITHDRAWN' };
  if (c.vehicles.some((v) => { const m = modelById(v); return !m?.image || WITHDRAWN_ASSETS.has(m.image.assetId); })) return { status: 'blocked', reason: 'ASSET_WITHDRAWN' };
  if (c.brand && !brandAllowed(dealer, c.brand)) return { status: 'blocked', reason: 'BRAND_NOT_AUTHORISED' };
  return { status: 'ready' };
}
/** "Ends in 2 days" for a Ready offer close to its end (0–3 days). */
export function endsInLabel(c: Creative, today: string): string | null {
  if (!c.offerEnds) return null;
  const d = daysBetween(today, c.offerEnds);
  return d < 0 || d > 3 ? null : d === 0 ? 'Ends today' : `Ends in ${d} day${d === 1 ? '' : 's'}`;
}
export const FORMAT_LABEL: Record<CreativeFormat, string> = { video: 'Video', banner: 'Banner', print: 'Print' };
export const KIND_LABEL: Record<CreativeKind, string> = { offer: 'Offer', festive: 'Festive', delivery: 'Delivery' };

/** Mock My creatives per login (newest first). `today` anchors relative dates. */
export function seedCreativesFor(mobile: string | undefined, today: string, demo: boolean = DEMO_MODE): Creative[] {
  const m = mobile ?? '';
  // v1.5.8-demo: the Honda demo dealer has no seeded library creatives (its one delivery video is the Elisha video).
  if (isHondaDemoMobile(m, demo)) return [];
  const d = creativeDealerFor(m);
  const base = { dealerName: d.name ?? '', dealerPlace: d.place, voice: 'hinglish' as const, showEmi: true, badges: [] as Badge[] };
  if (m.endsWith('1111')) {
    const helmet = { ...base, kind: 'offer' as const, jobId: 'JOB-1111-02', title: 'Activa 6G + Shine 125 · free helmet', createdOn: addDays(today, -1), status: 'ready' as const, templateId: 'OFR-HELMET', templateVersion: 3, brand: 'HONDA' as const,
      vehicles: ['honda-activa-6g', 'honda-shine-125'], schemeId: 'TW-STD', headline: 'Ride home your Activa this week', offerLine: 'Free helmet with every Activa 6G', subText: 'This week only at Shree Auto Mall', visualId: 'VIS-HELMET-01' as const, offerEnds: addDays(today, 6), mood: DEFAULT_MOOD };
    return [
      { ...base, id: 'CR-1111-01', jobId: 'JOB-1111-01', kind: 'delivery', format: 'video', title: 'Ramesh K. · Splendor+ delivery', createdOn: today, status: 'ready', templateId: 'DLV-CELEBRATE', templateVersion: 1, brand: 'HERO', vehicles: ['hero-splendor-plus'], showEmi: false, headline: 'Congratulations Ramesh K.!', offerLine: '', subText: '', visualId: 'VIS-KEYS-01', customer: 'Ramesh K.' },
      { ...helmet, id: 'CR-1111-02', format: 'video' },
      { ...helmet, id: 'CR-1111-03', format: 'banner' },
      { ...base, id: 'CR-1111-04', jobId: 'JOB-1111-04', kind: 'festive', format: 'print', title: 'Christmas greeting · A4 poster', createdOn: addDays(today, -2), status: 'ready', templateId: 'FST-CHRISTMAS', templateVersion: 1, brand: 'HONDA', vehicles: ['honda-activa-6g', 'honda-shine-125'], showEmi: false, headline: 'Merry Christmas from Shree Auto Mall', offerLine: '', subText: '', visualId: 'VIS-GIFT-01', printSize: 'A4', printFile: 'pdf' },
      { ...base, id: 'CR-1111-05', jobId: 'JOB-1111-05', kind: 'festive', format: 'video', title: 'Diwali greeting', createdOn: '2026-10-28', status: 'posted', templateId: 'FST-DIWALI', templateVersion: 2, brand: 'HONDA', vehicles: ['honda-activa-6g', 'honda-shine-125'], showEmi: false, headline: 'Happy Diwali', offerLine: '', subText: '', visualId: 'VIS-NONE', postedUrl: 'https://www.instagram.com/shreeautomall.pune/' },
      { ...base, id: 'CR-1111-06', jobId: 'JOB-1111-06', kind: 'offer', format: 'video', title: 'Swift + Brezza · free petrol', createdOn: addDays(today, -9), status: 'posted', templateId: 'OFR-PETROL', templateVersion: 2, brand: 'MARUTI', vehicles: ['maruti-swift', 'maruti-brezza'], schemeId: 'CAR-STD', headline: 'Drive home a Maruti Suzuki this week', offerLine: 'Free first tank of petrol with every Swift', subText: 'This week only', visualId: 'VIS-NONE', offerEnds: addDays(today, -2), postedUrl: 'https://www.instagram.com/shreeautomall.pune/' },
      { ...base, id: 'CR-1111-07', jobId: 'JOB-1111-07', kind: 'delivery', format: 'video', title: 'Sunita · Brezza delivery', createdOn: addDays(today, -3), status: 'blocked', blockedReason: 'NO_CONSENT', templateId: 'DLV-CELEBRATE', templateVersion: 1, brand: 'MARUTI', vehicles: ['maruti-brezza'], showEmi: false, headline: 'Congratulations Sunita!', offerLine: '', subText: '', visualId: 'VIS-KEYS-01', customer: 'Sunita' },
    ];
  }
  if (m.endsWith('2222')) return [
    { ...base, id: 'CR-2222-01', jobId: 'JOB-2222-01', kind: 'offer', format: 'banner', title: 'Swift + Brezza · free petrol', createdOn: addDays(today, -1), status: 'ready', templateId: 'OFR-PETROL', templateVersion: 2, brand: 'MARUTI', vehicles: ['maruti-swift', 'maruti-brezza'], schemeId: 'CAR-STD', headline: 'Drive home a Maruti Suzuki this week', offerLine: 'Free first tank of petrol with every Swift', subText: 'This week only at Sai Motors', visualId: 'VIS-PETROL-01', offerEnds: addDays(today, 6) },
  ];
  if (m.endsWith('3333') || m.endsWith('0000') || m.endsWith('9999')) return [];
  return [
    { ...base, id: 'CR-HERO-01', jobId: 'JOB-HERO-01', kind: 'offer', format: 'video', title: 'Splendor+ + HF Deluxe · exchange bonus', createdOn: addDays(today, -1), status: 'ready', templateId: 'OFR-EXCHANGE', templateVersion: 1, brand: 'HERO', vehicles: ['hero-splendor-plus', 'hero-hf-deluxe'], schemeId: 'TW-STD', headline: 'Swap your old vehicle for a new ride', offerLine: 'Exchange bonus on your old vehicle', subText: 'This month only', visualId: 'VIS-KEYS-01', badges: [inrBadge('Exchange bonus', 5000)], offerEnds: addDays(today, 12) },
  ];
}

/** Home Creatives card: "2 ready to post · 1 blocked". Ready-to-post counts Make jobs (video + banner of one job = 1), never print. */
export function creativesSummary(list: Creative[], today: string, dealer: CreativeDealer): { readyJobs: number; blocked: number; newestReady?: Creative } {
  const withStatus = list.map((c) => ({ c, s: effectiveStatus(c, today, dealer) }));
  const ready = withStatus.filter((x) => x.s.status === 'ready' && x.c.format !== 'print');
  return { readyJobs: new Set(ready.map((x) => x.c.jobId)).size, blocked: withStatus.filter((x) => x.s.status === 'blocked').length, newestReady: ready[0]?.c };
}
export type CreativeFilter = 'all' | 'ready' | 'posted' | 'blocked';
export function filterCreatives(list: Creative[], f: CreativeFilter, format: 'all' | CreativeFormat, today: string, dealer: CreativeDealer): Creative[] {
  return list.filter((c) => (format === 'all' || c.format === format) && (f === 'all' || effectiveStatus(c, today, dealer).status === f));
}
export function creativeCounts(list: Creative[], format: 'all' | CreativeFormat, today: string, dealer: CreativeDealer): Record<CreativeFilter, number> {
  const l = list.filter((c) => format === 'all' || c.format === format);
  const n = (s: VideoStatus) => l.filter((c) => effectiveStatus(c, today, dealer).status === s).length;
  return { all: l.length, ready: n('ready'), posted: n('posted'), blocked: n('blocked') };
}

/** Action gate (Post / Share / Download): template approved, offer not ended, not blocked, and the dealer acknowledgement for Post. */
export function actionGate(c: Creative, today: string, dealer: CreativeDealer): { ok: boolean; reason?: string } {
  if (!dealer.name) return { ok: false, reason: MISSING_NAME_MSG };
  const s = effectiveStatus(c, today, dealer);
  if (s.status === 'blocked') return { ok: false, reason: s.reason ? BLOCKED_COPY[s.reason] : 'Blocked' };
  if (s.status !== 'ready' && s.status !== 'posted') return { ok: false, reason: 'Not ready yet' };
  return { ok: true };
}
export const BLOCKED_COPY: Record<VideoBlockedReason, string> = {
  NO_CONSENT: 'The customer did not give consent for this video, so it cannot be posted, shared or downloaded.',
  CONSENT_WITHDRAWN: 'The customer withdrew consent, so this video cannot be used any more.',
  OFFER_ENDED: 'This offer has ended, so the video cannot be posted, shared or downloaded. Already-posted copies cannot be recalled.',
  TEMPLATE_WITHDRAWN: 'Compliance withdrew this template version. Make a new creative from an approved template.',
  ASSET_WITHDRAWN: 'A vehicle image or brand mark in this creative was withdrawn. Make a new creative.',
  BRAND_NOT_AUTHORISED: 'Your dealership is no longer authorised for this brand.',
  BRAND_NOT_IN_STOCK: 'This used vehicle\'s brand is not in your stock record, so no brand can be shown.',
  DEALER_NAME_MISSING: MISSING_NAME_MSG,
};

export type LedgerEvent = 'rendered' | 'viewed' | 'posted' | 'shared' | 'downloaded' | 'blocked' | 'unblocked';
export interface LedgerRow { videoId: string; event: LedgerEvent; at: string; dealerId: string; consentId: string | null; detail?: string }
export const ledgerRow = (videoId: string, event: LedgerEvent, dealerId: string, consentId: string | null, at: Date, detail?: string): LedgerRow =>
  ({ videoId, event, at: at.toISOString(), dealerId, consentId, ...(detail ? { detail } : {}) });
/** Dealer acknowledgement id, kept per dealer per template version ("I am posting this as my dealership, and I will honour this offer"). */
export const ackId = (dealerId: string, c: Pick<Creative, 'templateId' | 'templateVersion'>): string => `ACK-${dealerId}-${c.templateId}-v${c.templateVersion}`;

/* ---------------- Caption (InstagramPublishSheet) ---------------- */
const tag = (s: string) => `#${s.replace(/[^\p{L}\p{N}]/gu, '')}`;
/**
 * Caption = editable part (headline, offer line, sub-text, hashtags) + locked lines (brand line, dealer-offer line,
 * disclosure). Throws without a dealer name (the server rejects such a caption).
 */
export function buildCaption(c: Creative, dealer: CreativeDealer): { editable: string; locked: string[] } {
  if (!dealer.name) throw new Error('DEALER_NAME_REQUIRED');
  const models = c.vehicles.map(modelById).filter((m): m is VehicleModel => !!m);
  const brand = c.brand ? OEMS[c.brand].name : '';
  const brandLine = [`${dealer.name}, ${dealer.place}`, brand, models.map((m) => m.name).join(', ')].filter(Boolean).join(' · ');
  const scheme = c.schemeId ? schemeById(c.schemeId) : undefined;
  const shown = scheme ? models.map((model) => ({ model, scheme })) : [];
  const locked = [brandLine, ...(c.kind === 'offer' ? [dealerOfferLine(c.offerEnds)] : []), disclosureText(shown, c.showEmi && !!scheme)];
  const tags = [tag(dealer.name), brand ? tag(brand) : '', ...models.map((m) => tag(m.name.split(' ').slice(0, 2).join('')))].filter(Boolean).join(' ');
  const editable = [c.headline, c.offerLine, c.subText].filter(Boolean).join('\n') + `\n\n${tags}`;
  return { editable, locked };
}
export const CAPTION_MAX = 2200;

/* ---------------- Print (PrintExportSheet) ---------------- */
export const PRINT_SIZES: { id: PrintSizeId; label: string; mm: string; px: [number, number] }[] = [
  { id: 'A5', label: 'A5', mm: '148 × 210 mm', px: [1748, 2480] },
  { id: 'A4', label: 'A4', mm: '210 × 297 mm', px: [2480, 3508] },
  { id: 'A3', label: 'A3', mm: '297 × 420 mm', px: [3508, 4961] },
  { id: '18x24', label: '18 × 24 in', mm: '457 × 610 mm', px: [5400, 7200] },
];
/** Each vehicle plate is ~42% of the trim width (about 1,040 px at A4); the image's long edge must reach it at 300 dpi. */
export const PLATE_SHARE = 0.42;
export function printGate(vehicles: VehicleModel[], size: PrintSizeId): { ok: boolean; reason?: string } {
  const s = PRINT_SIZES.find((p) => p.id === size)!;
  const need = Math.round(s.px[0] * PLATE_SHARE);
  const small = vehicles.find((v) => !v.image || Math.max(...v.image.px) < need);
  return small ? { ok: false, reason: `${small.name} image is too small for ${s.label}` } : { ok: true };
}
/** "300 dpi at A4. Vehicle images are large enough up to A5." */
export function printCheckLine(vehicles: VehicleModel[], size: PrintSizeId): string {
  const okSizes = PRINT_SIZES.filter((p) => printGate(vehicles, p.id).ok);
  const label = PRINT_SIZES.find((p) => p.id === size)!.label;
  return okSizes.length ? `300 dpi at ${label}. Vehicle images are large enough up to ${okSizes[okSizes.length - 1]!.label}.` : 'Vehicle images are too small for any paper size. Video and banner are still available.';
}

/* ---------------- Make (render job; mock) ---------------- */
/** Idempotent job key: same dealer, template version and props → same job (a double tap makes one video). */
export function jobKey(dealerId: string, templateId: string, version: number, props: object): string {
  const s = JSON.stringify(props);
  let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return `JOB-${dealerId}-${templateId}-v${version}-${(h >>> 0).toString(36)}`;
}
/** Server pre-render checks (mock): dealer name, brand scope, approved images, a bank line, text screening. */
export function renderChecks(input: { dealer: CreativeDealer; brand: OemId; vehicles: VehicleModel[]; texts: Record<'headline' | 'offerLine' | 'subText', string> }): string[] {
  const errs: string[] = [];
  if (!input.dealer.name) errs.push('DEALER_NAME_REQUIRED');
  if (!brandAllowed(input.dealer, input.brand)) errs.push('BRAND_NOT_AUTHORISED');
  if (!input.vehicles.length) errs.push('NO_VEHICLE');
  if (input.vehicles.some((v) => v.oemId !== input.brand)) errs.push('BRAND_NOT_AUTHORISED');
  if (input.vehicles.some((v) => !v.image?.official)) errs.push('VEHICLE_IMAGE_NOT_APPROVED');
  (['headline', 'offerLine', 'subText'] as const).forEach((k) => { if (screenText(input.texts[k], k, { brand: input.brand, shown: input.vehicles }).length) errs.push(`SCREEN_${k}`); });
  return [...new Set(errs)];
}
