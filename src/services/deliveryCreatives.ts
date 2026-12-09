/**
 * v1.5.0 Feature 12 — Delivery celebration videos (spec 12-delivery-videos.md, approved by Gaurav 29 Nov 2026).
 * Pure module (no React Native): unit-tested in Node (services/__tests__/deliveryCreatives.test.ts).
 *
 * What lives here (the "server" rules, mocked on the phone for the demo):
 *  - the DV-1 consent text, the consent record built when the customer OTP is verified (never the OTP: only a keyed
 *    hash of the OTP *transaction id*), declined records, withdrawal;
 *  - the customer's name as it is on the loan file: first name / first name + surname initial (default) / full name
 *    (only with `nameLevel: 'full'`), titles dropped, 20-character first name, business applicants have no name;
 *  - brand scope: the OEM mark is the delivered vehicle's maker, only when it is in the dealer's authorisedBrands
 *    (BRAND_NOT_AUTHORISED otherwise); used deliveries show the brand as text from the stock record (BRAND_NOT_IN_STOCK);
 *  - the consent gate for render / post / share / download (consent agreed + active, live capture, approved template,
 *    scope covers the format and the name level, dealer acknowledgement for post / share / download, dealer name);
 *  - print sizes with the 300 effective dpi gate, the Instagram caption with its locked lines, the voice-over line;
 *  - mock data per login (1111 Shree Auto Mall, 2222 Sai Motors, 3333 Tata CV Hub, any other ending = ABC Motors Hero).
 *
 * Never shown or said anywhere in a creative: loan amount, EMI, rate, tenure, loan number, mobile, address, or that the
 * customer took a loan. The only finance words are the bank's approved general line (DISC-G-1).
 */
import { DEMO_MODE } from '../config/phases';
import type { DemoDealer } from '../config/demoDealers';
import { ELISHA_HASHTAGS, prerenderedVideoFor } from './elishaVideo';

/* ---------------- Consent text (DV-1) ---------------- */

export const DELIVERY_CONSENT_ID = 'DELIVERY_MEDIA';
export const CONSENT_TEXT_VERSION = 'DV-1';

/** The English consent text shown on the customer OTP screen (fixed, versioned; owned by Legal and Data Privacy). */
export function consentText(dealerName: string): string {
  const d = dealerName.trim() || 'the dealership';
  return `I allow ${d} to take my photo when I get my vehicle, and to use it with my first name, the first letter of my surname `
    + 'and my vehicle in a video, a picture or a printed poster. They may post it on social media, share it and show it in their '
    + 'showroom. It will show the names of the dealership, the vehicle maker and IDFC FIRST Bank. Nothing about my loan will be '
    + 'shown. If I say no, my loan is not affected. I can take back my consent any time through IDFC FIRST Bank.';
}

/** The same text in Hinglish for "Listen" (local Piper). It never contains the OTP. */
export function consentTextHinglish(dealerName: string): string {
  const d = dealerName.trim() || 'dealership';
  return `Main ${d} ko permission deta hoon ki gaadi lete waqt meri photo lein, aur use mere pehle naam, surname ke pehle akshar `
    + 'aur meri gaadi ke saath video, picture ya printed poster mein use karein. Woh ise social media par post, share aur showroom '
    + 'mein dikha sakte hain. Isme dealership, gaadi company aur IDFC FIRST Bank ka naam dikhega. Mere loan ki koi detail nahi '
    + 'dikhegi. Agar main mana karoon, toh mere loan par koi asar nahi padega. Main IDFC FIRST Bank se kabhi bhi consent wapas le sakta hoon.';
}

export const FULL_NAME_EXTRA = {
  id: 'FULL_NAME' as const,
  label: 'Also show my full name',
  caption: 'Without this, only my first name and the first letter of my surname are shown.',
};

/** Footnote under the block on the OTP screen. */
export const CONSENT_SAVE_NOTE = "Verifying the OTP saves the customer's choice. We never save the OTP itself.";

/* ---------------- Consent record ---------------- */

export type CreativeFormat = 'video' | 'banner' | 'print';
export const ALL_FORMATS: readonly CreativeFormat[] = ['video', 'banner', 'print'];
export type ConsentNameLevel = 'initial' | 'full';

export interface ConsentScope { photo: boolean; nameLevel: ConsentNameLevel; formats: CreativeFormat[] }

export interface ConsentRecord {
  consentId: typeof DELIVERY_CONSENT_ID;
  loanId: string;
  textVersion: string;
  scope: ConsentScope;
  choice: 'agreed' | 'declined';
  /** Server time of OTP verification (ISO, +05:30). */
  timestamp: string;
  dealerId: string;
  /** Keyed hash of the OTP transaction id. Never the OTP. */
  otpTxnHash: string;
  status: 'active' | 'withdrawn';
  withdrawnAt?: string;
  withdrawnChannel?: 'customerCare' | 'smsLink' | 'demo';
}

/** Demo key only; production computes HMAC-SHA256 on the server with a managed key. */
const DEMO_HMAC_KEY = 'firstgo-demo-consent-key';

/**
 * Keyed hash of the OTP **transaction id** (FNV-1a over key + id, twice with different seeds → 16 hex chars).
 * Takes the transaction id only: there is no parameter for the OTP, so it can never be hashed or stored.
 */
export function otpTxnHash(txnId: string, key = DEMO_HMAC_KEY): string {
  const fnv = (s: string, seed: number) => {
    let h = seed >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  };
  const msg = `${key}|${txnId}`;
  return `h1:${fnv(msg, 0x811c9dc5)}${fnv(msg.split('').reverse().join(''), 0x01234567)}`;
}

/**
 * The record written when the customer OTP is verified. `agreed` = the "I agree" box; `fullName` counts only when the
 * main box is ticked (the second box is disabled until then). Unticked is recorded as "declined".
 */
export function buildConsentRecord(a: { loanId: string; dealerId: string; otpTxnId: string; agreed: boolean; fullName: boolean; at: string }): ConsentRecord {
  return {
    consentId: DELIVERY_CONSENT_ID,
    loanId: a.loanId,
    textVersion: CONSENT_TEXT_VERSION,
    scope: { photo: a.agreed, nameLevel: a.agreed && a.fullName ? 'full' : 'initial', formats: a.agreed ? [...ALL_FORMATS] : [] },
    choice: a.agreed ? 'agreed' : 'declined',
    timestamp: a.at,
    dealerId: a.dealerId,
    otpTxnHash: otpTxnHash(a.otpTxnId),
    status: 'active',
  };
}

export const consentActive = (c: ConsentRecord | undefined | null): boolean => !!c && c.choice === 'agreed' && c.status === 'active';

/* ---------------- Time (IST, no device timezone) ---------------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST_MS = 330 * 60 * 1000;
function istParts(iso: string) {
  const d = new Date(new Date(iso).getTime() + IST_MS);
  const h = d.getUTCHours(); const m = d.getUTCMinutes();
  return { day: d.getUTCDate(), mon: MONTHS[d.getUTCMonth()]!, year: d.getUTCFullYear(), time: `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` };
}
/** "24 Nov, 10:42 AM" */
export const fmtShort = (iso: string) => { const p = istParts(iso); return `${p.day} ${p.mon}, ${p.time}`; };
/** "28 Nov 2026 · 4:12 PM" */
export const fmtStamp = (iso: string) => { const p = istParts(iso); return `${p.day} ${p.mon} ${p.year} · ${p.time}`; };
/** "4:18 PM" */
export const fmtTimeOnly = (iso: string) => istParts(iso).time;
/** An ISO instant as +05:30 (for the demo's "server time"). */
export function isoIst(ms: number): string {
  const d = new Date(ms + IST_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00+05:30`;
}

/* ---------------- Customer name (from the loan file only) ---------------- */

export type NameLevel = 'first' | 'initial' | 'full';
export interface Applicant { name: string; kind: 'individual' | 'business' }

export const FIRST_NAME_MAX = 20;
const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'smt', 'shri', 'shrimati', 'sri', 'dr', 'kumari', 'km', 'mx']);

/** Latin-script parts with titles dropped; null when the loan file has no usable Latin name. */
export function nameParts(full: string): { first: string; surname?: string; full: string } | null {
  const words = full.replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean).filter((w) => !TITLES.has(w.toLowerCase()));
  if (!words.length || !words.every((w) => /^[A-Za-z][A-Za-z'-]*$/.test(w))) return null;
  const first = words[0]!.slice(0, FIRST_NAME_MAX);
  const surname = words.length > 1 ? words[words.length - 1] : undefined;
  return { first, surname, full: [first, ...words.slice(1)].join(' ') };
}

/** The name as shown at a level. Business applicants and unusable names → null (the template uses no name). */
export function displayName(a: Applicant, level: NameLevel): string | null {
  if (a.kind === 'business') return null;
  const p = nameParts(a.name);
  if (!p) return null;
  if (level === 'first' || !p.surname) return p.first;
  if (level === 'initial') return `${p.first} ${p.surname[0]!.toUpperCase()}.`;
  return p.full;
}

/** Whether the consent record allows a name level. First name and initial need an agreed consent; full needs 'full'. */
export function nameLevelAllowed(level: NameLevel, consent: ConsentRecord | undefined | null): boolean {
  if (!consentActive(consent)) return false;
  return level !== 'full' || consent!.scope.nameLevel === 'full';
}

export interface NameOption { level: NameLevel; title: string; caption: string; locked: boolean }
/** The three CustomerNameControl cards. Full name is locked with "Customer did not allow" unless consent says 'full'. */
export function nameOptions(a: Applicant, consent: ConsentRecord | undefined | null): NameOption[] {
  const fullOk = nameLevelAllowed('full', consent);
  return [
    { level: 'first', title: displayName(a, 'first') ?? '—', caption: 'First name', locked: false },
    { level: 'initial', title: displayName(a, 'initial') ?? '—', caption: 'Default', locked: false },
    { level: 'full', title: fullOk ? (displayName(a, 'full') ?? 'Full name') : 'Full name', caption: fullOk ? 'Customer allowed' : 'Customer did not allow', locked: !fullOk },
  ];
}
export const DEFAULT_NAME_LEVEL: NameLevel = 'initial';
export const NAME_LEVEL_PILL: Record<NameLevel, string> = { first: 'Name: first name', initial: 'Name: first name + initial', full: 'Name: full name' };

/** "Say the name as" (voice only): letters and spaces, at most 30. Anything else is dropped. */
export const sanitiseSpokenName = (s: string) => s.replace(/[^A-Za-z ]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, 30);

/* ---------------- Vehicle, brand scope ---------------- */

export interface DeliveryVehicle { make: string; model: string; condition: 'new' | 'used'; year?: number }

/** Short mark label drawn on the white plate (demo stand-in for the approved OEM asset). */
const MARK_LABEL: Record<string, string> = {
  'Hero MotoCorp': 'HERO', Hero: 'HERO', Honda: 'HONDA', 'Maruti Suzuki': 'MARUTI SUZUKI', 'Tata Motors': 'TATA MOTORS',
  Bajaj: 'BAJAJ', TVS: 'TVS', 'Royal Enfield': 'ROYAL ENFIELD', Hyundai: 'HYUNDAI', Mahindra: 'MAHINDRA', Ather: 'ATHER',
};
/** Brand short name for copy: "Hero MotoCorp" → "Hero", "Tata Motors" → "Tata", "Maruti Suzuki" → "Maruti Suzuki". */
export const brandShort = (make: string) => (make === 'Hero MotoCorp' ? 'Hero' : make === 'Tata Motors' ? 'Tata' : make);
/** "Hero Splendor+" (new) · "Honda Activa 110 · 2022" (used, from the stock record). Never another maker's model. */
export const vehicleLabel = (v: DeliveryVehicle) => `${brandShort(v.make)} ${v.model}${v.condition === 'used' && v.year ? ` · ${v.year}` : ''}`;

export type BrandBlock = 'BRAND_NOT_AUTHORISED' | 'BRAND_NOT_IN_STOCK';
export type OemDisplay = { kind: 'mark'; label: string; brand: string } | { kind: 'text'; label: string; brand: string } | { kind: 'blocked'; reason: BrandBlock };

/**
 * New vehicle: the maker's mark, only if the make is in authorisedBrands (else BRAND_NOT_AUTHORISED, nothing drawn).
 * Used vehicle: no OEM mark; the brand as text from the stock record, only if it is in stockBrands.
 */
export function oemFor(v: DeliveryVehicle, d: { authorisedBrands: readonly string[]; stockBrands: readonly string[] }): OemDisplay {
  if (v.condition === 'used') return d.stockBrands.includes(v.make) ? { kind: 'text', label: brandShort(v.make), brand: v.make } : { kind: 'blocked', reason: 'BRAND_NOT_IN_STOCK' };
  if (!d.authorisedBrands.includes(v.make)) return { kind: 'blocked', reason: 'BRAND_NOT_AUTHORISED' };
  const label = MARK_LABEL[v.make];
  return label ? { kind: 'mark', label, brand: v.make } : { kind: 'text', label: brandShort(v.make), brand: v.make };
}

/* ---------------- Dealer (dealer master, mock) ---------------- */

export interface DeliveryDealer {
  dealerId: string;
  /** Mandatory. Empty = missing from the profile: nothing can be rendered. */
  name: string;
  place: string;
  authorisedBrands: string[];
  stockBrands: string[];
  phones: string[];
  branches: string[];
  instagram: { status: 'connected' | 'needsReconnect' | 'notConnected'; handle?: string };
  /**
   * v1.5.8-demo: every delivery video of this dealer is this fixed pre-rendered file (services/elishaVideo.ts), played
   * as-is: no composition, no photo overlay. Only the Honda demo dealer has it.
   */
  prerenderedVideo?: 'elisha';
}

export const DEALER_NAME_MISSING = 'Your dealership name is missing from your profile. Contact IDFC to fix it.';

/* ---------------- Bank line, slots ---------------- */

export const GENERAL_LINE_ID = 'DISC-G-1';
export const GENERAL_LINE = 'Vehicle loans from IDFC FIRST Bank. Interest rate, fees and T&C apply. Subject to credit approval. IDFC FIRST Bank Ltd. Terms: idfcfirstbank.com/vehicle-loans';

export const TEMPLATE = { id: 'DLV-CELEBRATE', klass: 'C', version: 1, status: 'approved' as 'approved' | 'withdrawn', validTill: '2027-03-31' };

export type DeliveryBackground = 'BG-CREAM' | 'BG-YELLOW' | 'BG-MAROON';
export type DeliveryForeground = 'FG-FRAME-DELIVERY' | 'FG-FRAME-GOLD' | 'FG-SPARKLES' | 'FG-DIYA-CORNERS';
export interface DeliverySlots { background: DeliveryBackground; foreground: DeliveryForeground }
export const DEFAULT_SLOTS: DeliverySlots = { background: 'BG-CREAM', foreground: 'FG-FRAME-DELIVERY' };
export const BACKGROUND_OPTIONS: { id: DeliveryBackground; label: string }[] = [
  { id: 'BG-CREAM', label: 'Cream' }, { id: 'BG-YELLOW', label: 'Yellow' }, { id: 'BG-MAROON', label: 'Maroon' },
];
export const FOREGROUND_OPTIONS: { id: DeliveryForeground; label: string; kicker?: string }[] = [
  { id: 'FG-FRAME-DELIVERY', label: 'Congratulations frame' }, { id: 'FG-FRAME-GOLD', label: 'Gold frame' },
  { id: 'FG-SPARKLES', label: 'Sparkles' }, { id: 'FG-DIYA-CORNERS', label: 'Diwali', kicker: 'Happy Diwali' },
];
/** Fixed for delivery (rule C10): shown as locked rows, never swappable. */
export const FIXED_SLOTS = [
  { id: 'IM-LIVE-DELIVERY', label: "Customer's live photo" }, { id: 'VH-LIVE', label: 'Delivered vehicle' }, { id: 'PL-LIVE-FULL', label: 'Photo fills the picture' },
] as const;
/** The festival kicker comes only from the approved list (the foreground), never typed. */
export const kickerFor = (s: DeliverySlots) => FOREGROUND_OPTIONS.find((f) => f.id === s.foreground)?.kicker;

/** Headline from the template (TX-H-CONGRATS); business / no name: "Congratulations on your new Tata Ace!". */
export function headline(name: string | null, v: DeliveryVehicle): string {
  return name ? `Congratulations ${name}!` : `Congratulations on your new ${vehicleLabel(v)}!`;
}
/** TX-S-MODEL. */
export const modelLine = (v: DeliveryVehicle) => `Your new ${vehicleLabel(v)}`;

/** Piper voice-over: first name only (even when the initial is shown); "+" is said as "plus". */
export function voiceOver(a: Applicant, v: DeliveryVehicle): string {
  const first = displayName(a, 'first');
  const model = v.model.replace(/\s*XTEC.*$/i, '').replace(/\+/g, ' plus').replace(/\s+/g, ' ').trim();
  return first ? `Congratulations ${first}! Enjoy your new ${model}.` : `Congratulations! Enjoy your new ${model}.`;
}

/** Locked brand line in the caption: "Shree Auto Mall, Baner, Pune · Hero". */
export function brandLine(d: DeliveryDealer, oem: OemDisplay): string {
  const tail = oem.kind === 'blocked' ? '' : ` · ${brandShort(oem.brand)}`;
  return `${d.name}, ${d.place}${tail}`;
}

/** Instagram caption: editable opening + hashtags, locked brand line and bank line (cannot be removed). */
export function instagramCaption(a: { name: string | null; vehicle: DeliveryVehicle; dealer: DeliveryDealer; oem: OemDisplay; category?: 'twoWheeler' | 'car' | 'cv' }, demo: boolean = DEMO_MODE) {
  const v = vehicleLabel(a.vehicle);
  const tag = (s: string) => `#${s.replace(/[^A-Za-z0-9]/g, '')}`;
  // v1.5.8-demo: the Honda dealer posts the pre-rendered Elisha video, so the caption names what the video shows
  // (Elisha's new Honda Activa) with Honda hashtags; the locked brand / bank lines are the usual ones.
  const pre = prerenderedVideoFor(a.dealer);
  if (pre) {
    const pv: DeliveryVehicle = { make: pre.vehicle.make, model: pre.vehicle.model, condition: 'new' };
    return {
      opening: `Congratulations ${pre.customer} on your new ${vehicleLabel(pv)}! Welcome to the family.`,
      hashtags: [...ELISHA_HASHTAGS, tag(a.dealer.name)].join(' '),
      locked: [brandLine(a.dealer, a.oem), GENERAL_LINE],
    };
  }
  return {
    opening: a.name ? `Congratulations ${a.name} on your new ${v}!` : `Congratulations on your new ${v}!`,
    hashtags: [newVehicleTag(a.category, demo), tag(a.dealer.name), ...(a.oem.kind === 'blocked' ? [] : [tag(brandShort(a.oem.brand))])].join(' '),
    locked: [brandLine(a.dealer, a.oem), GENERAL_LINE],
  };
}
export const INSTAGRAM_CAPTION_MAX = 2200;

/** "#NewRide" (full app, every vehicle). v1.5.7-demo: a car / CV delivery never says "ride": #NewCar / #NewCommercialVehicle. */
export function newVehicleTag(category: 'twoWheeler' | 'car' | 'cv' | undefined, demo: boolean = DEMO_MODE): string {
  if (!demo || !category || category === 'twoWheeler') return '#NewRide';
  return category === 'car' ? '#NewCar' : '#NewCommercialVehicle';
}

/* ---------------- Print ---------------- */

export interface PaperSize { id: 'A5' | 'A4' | 'A3' | '18x24'; label: string; px: [number, number]; mm: string }
export const PAPER_SIZES: readonly PaperSize[] = [
  { id: 'A5', label: 'A5', px: [1748, 2480], mm: '148 × 210 mm' },
  { id: 'A4', label: 'A4', px: [2480, 3508], mm: '210 × 297 mm' },
  { id: 'A3', label: 'A3', px: [3508, 4961], mm: '297 × 420 mm' },
  { id: '18x24', label: '18 × 24 in', px: [5400, 7200], mm: '457 × 610 mm' },
];
/** The live photo fills the full trim width and this share of the height on the poster layout. */
export const POSTER_PHOTO_SHARE = 0.5;

/**
 * Resolution gate: a size is offered only if the live photo reaches 300 effective dpi in its area (full width ×
 * POSTER_PHOTO_SHARE of the height, cropped to that ratio). A 12 MP photo (4000 × 3000) covers A5–A3; 18 × 24 in is greyed.
 */
export function paperAvailability(photo: { width: number; height: number }): { size: PaperSize; ok: boolean; reason?: string }[] {
  return PAPER_SIZES.map((size) => {
    const [w, h] = size.px;
    const areaW = w; const areaH = Math.round(h * POSTER_PHOTO_SHARE);
    const scale = Math.min(photo.width / areaW, photo.height / areaH);
    const ok = scale >= 1;
    return ok ? { size, ok } : { size, ok, reason: `Photo is too small for ${size.label}` };
  });
}
export const PRINT_FILES = [
  { id: 'pdf' as const, title: 'Print-ready PDF', caption: 'PDF/X-4 · CMYK · 300 dpi · 3 mm bleed · crop marks' },
  { id: 'jpeg' as const, title: 'JPEG, 300 dpi', caption: 'RGB · trim size' },
];

/* ---------------- Creatives ---------------- */

export type CreativeStatus = 'rendering' | 'ready' | 'posted' | 'blocked' | 'failed';
export type BlockedReason = 'NO_CONSENT' | 'CONSENT_WITHDRAWN' | 'TEMPLATE_WITHDRAWN' | 'BRAND_NOT_AUTHORISED' | 'BRAND_NOT_IN_STOCK' | 'DEALER_NAME_MISSING';
/** Closed list (videoBlockedReason in the library, delivery wording). Never free text. */
export const BLOCKED_LABEL: Record<BlockedReason, string> = {
  NO_CONSENT: 'No customer consent',
  CONSENT_WITHDRAWN: 'Customer withdrew consent',
  TEMPLATE_WITHDRAWN: 'Template withdrawn',
  BRAND_NOT_AUTHORISED: 'Vehicle brand not in your authorisation',
  BRAND_NOT_IN_STOCK: 'Brand not in your stock',
  DEALER_NAME_MISSING: 'Dealer name missing',
};
export const STATUS_LABEL: Record<CreativeStatus, string> = { rendering: 'Making video', ready: 'Ready', posted: 'Posted', blocked: 'Blocked', failed: 'Could not make video' };

export interface LivePhoto {
  /** Creative copy: full resolution, no stamp, location stripped. Local demo URI; removed on withdrawal. */
  uri?: string;
  width: number;
  height: number;
  capturedAt: string;
  /** Loan-file copy metadata only (never drawn into a creative). */
  place: string;
  distanceM?: number;
  accuracyM?: number;
  locationUnavailable?: boolean;
  /** Image hash for the duplicate check. */
  hash: string;
}

export interface DeliveryFile {
  loanId: string;
  applicant: Applicant;
  vehicle: DeliveryVehicle;
  /** How the journey started: OTP (consent asked) or the customer's own QR (no consent screen). */
  source: 'otp' | 'qr';
  /** Vehicle category (glyph only). Defaults from the LAN prefix: TW- / CR- / CV-. */
  category?: 'twoWheeler' | 'car' | 'cv';
  photo?: LivePhoto;
}

export const fileCategory = (f: DeliveryFile): 'twoWheeler' | 'car' | 'cv' =>
  f.category ?? (f.loanId.startsWith('CV-') ? 'cv' : f.loanId.startsWith('CR-') ? 'car' : 'twoWheeler');

export interface DeliveryCreative {
  id: string;
  loanId: string;
  format: CreativeFormat;
  nameLevel: NameLevel;
  slots: DeliverySlots;
  status: CreativeStatus;
  blocked?: BlockedReason;
  createdAt: string;
  readyAt?: string;
  postedAt?: string;
  /** Rendered files deleted (withdrawal): no thumbnail, nothing to share. */
  filesDeleted?: boolean;
}

export type LedgerAction = 'render' | 'post' | 'share' | 'download' | 'print';
export interface LedgerRow { id: string; creativeId: string; loanId: string; consentId: string | null; action: LedgerAction; at: string; detail?: string }

export interface DeliveryState {
  dealer: DeliveryDealer;
  files: Record<string, DeliveryFile>;
  consents: Record<string, ConsentRecord>;
  creatives: DeliveryCreative[];
  ledger: LedgerRow[];
  /** "I am posting this as my dealership", remembered per dealer per template version. */
  postingAck?: { at: string; templateVersion: number };
  /** Dealer alerts raised here (withdrawal). */
  alerts: { id: string; title: string; at: string }[];
  /** Image hashes already used for a video (duplicate check). */
  usedHashes: Record<string, string>;
}

/* ---------------- Gate ---------------- */

export type GateAction = 'render' | 'post' | 'share' | 'download';
export type GateFail = BlockedReason | 'NOT_LIVE' | 'DUPLICATE_PHOTO' | 'SCOPE' | 'NAME_LEVEL' | 'NO_ACK' | 'FILES_DELETED' | 'NOT_READY';
export const GATE_MESSAGE: Record<GateFail, string> = {
  ...BLOCKED_LABEL,
  DEALER_NAME_MISSING: DEALER_NAME_MISSING,
  NOT_LIVE: 'Only a live photo taken in the app can be used.',
  DUPLICATE_PHOTO: 'This photo was already used for another delivery.',
  SCOPE: "The customer's consent does not cover this format.",
  NAME_LEVEL: 'The customer did not allow their full name.',
  NO_ACK: 'Tick "I am posting this as my dealership" first.',
  FILES_DELETED: 'The files were deleted.',
  NOT_READY: 'The creative is not ready yet.',
};

/**
 * Every check of the consent gate (spec (d)). The server runs it on every call; the app runs the same rules to grey
 * buttons. The first failing check is returned.
 */
export function checkGate(state: DeliveryState, a: { action: GateAction; loanId: string; format: CreativeFormat; nameLevel: NameLevel; creative?: DeliveryCreative }): { ok: true } | { ok: false; reason: GateFail } {
  const file = state.files[a.loanId];
  const consent = state.consents[a.loanId];
  if (!state.dealer.name.trim()) return { ok: false, reason: 'DEALER_NAME_MISSING' };
  if (!consent || consent.choice !== 'agreed') return { ok: false, reason: 'NO_CONSENT' };
  if (consent.status !== 'active') return { ok: false, reason: 'CONSENT_WITHDRAWN' };
  if (TEMPLATE.status !== 'approved') return { ok: false, reason: 'TEMPLATE_WITHDRAWN' };
  if (!file?.photo) return { ok: false, reason: 'NOT_LIVE' };
  const owner = state.usedHashes[file.photo.hash];
  if (owner && owner !== a.loanId) return { ok: false, reason: 'DUPLICATE_PHOTO' };
  if (!consent.scope.formats.includes(a.format)) return { ok: false, reason: 'SCOPE' };
  if (!nameLevelAllowed(a.nameLevel, consent)) return { ok: false, reason: 'NAME_LEVEL' };
  const oem = oemFor(file.vehicle, state.dealer);
  if (oem.kind === 'blocked') return { ok: false, reason: oem.reason };
  if (a.action !== 'render') {
    if (a.creative?.filesDeleted) return { ok: false, reason: 'FILES_DELETED' };
    if (a.creative && a.creative.status !== 'ready' && a.creative.status !== 'posted') return { ok: false, reason: 'NOT_READY' };
    if (!state.postingAck || state.postingAck.templateVersion !== TEMPLATE.version) return { ok: false, reason: 'NO_ACK' };
  }
  return { ok: true };
}

/** What happens after Use photo: a creative can be made (review step) or the photo stays in the loan file only. */
export function afterCapture(state: DeliveryState, loanId: string): { kind: 'review' } | { kind: 'loanFileOnly'; reason: BlockedReason } {
  const g = checkGate(state, { action: 'render', loanId, format: 'video', nameLevel: DEFAULT_NAME_LEVEL });
  if (g.ok) return { kind: 'review' };
  const r = g.reason;
  return { kind: 'loanFileOnly', reason: (r in BLOCKED_LABEL ? r : 'NO_CONSENT') as BlockedReason };
}

/* ---------------- State changes (pure; the store wraps them) ---------------- */

let seq = 0;
const nextId = (p: string) => `${p}-${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Record the OTP-time choice (replaces any earlier record for this loan: the record stores the version shown). */
export function withConsent(s: DeliveryState, r: ConsentRecord): DeliveryState {
  return { ...s, consents: { ...s.consents, [r.loanId]: r } };
}

/**
 * A QR-started journey (no customer OTP): drop the loan's old consent / photo (the mock loan id repeats). v1.5.9-demo:
 * `consented` (demo build, deliveryStore.startQrDelivery) records a QR consent — agreed, first name / initial only —
 * so the delivery video can be made after a QR journey. Full app: `consented` is false (no consent, as before).
 */
export function qrDeliveryState(s: DeliveryState, loanId: string, consented: boolean, at: string): DeliveryState {
  let next = s;
  if (s.consents[loanId] || s.files[loanId]) {
    const { [loanId]: _gone, ...consents } = s.consents;
    const f = s.files[loanId];
    next = { ...s, consents, files: f ? { ...s.files, [loanId]: { ...f, source: 'qr', photo: undefined } } : s.files };
  }
  if (!consented) return next;
  return withConsent(next, buildConsentRecord({ loanId, otpTxnId: `QR-DEMO-${loanId}`, agreed: true, fullName: false, dealerId: next.dealer.dealerId, at }));
}

export function withFile(s: DeliveryState, f: DeliveryFile): DeliveryState {
  return { ...s, files: { ...s.files, [f.loanId]: { ...s.files[f.loanId], ...f } } };
}

/** Attach a live capture to the loan file (the last capture is the one used). */
export function withPhoto(s: DeliveryState, loanId: string, photo: LivePhoto): DeliveryState {
  const f = s.files[loanId];
  if (!f) return s;
  return { ...s, files: { ...s.files, [loanId]: { ...f, photo } } };
}

/**
 * photo-remove-154: the live photo and consent the creative carries to the end card (capture → creative →
 * HeroDeliveryFrame). The photo is only ever the one captured on DeliveryPhotoScreen (withPhoto); seeded demo files
 * hold no uri, so they get the congratulations card alone. Nothing is baked into the ride footage.
 */
export function creativePhoto(s: DeliveryState, loanId: string): { photoUri?: string; consentActive: boolean } {
  return { photoUri: s.files[loanId]?.photo?.uri, consentActive: consentActive(s.consents[loanId]) };
}

/**
 * Make a creative (Make video / Make banner). Passing the gate → 'rendering' + a ledger row; failing → a Blocked row
 * with the closed-list reason and no render. A Blocked row never holds a photo.
 */
export function makeCreative(s: DeliveryState, a: { loanId: string; format: CreativeFormat; nameLevel: NameLevel; slots: DeliverySlots; at: string }): { state: DeliveryState; creative: DeliveryCreative; gate: ReturnType<typeof checkGate> } {
  const gate = checkGate(s, { action: 'render', loanId: a.loanId, format: a.format, nameLevel: a.nameLevel });
  const id = nextId(a.format === 'video' ? 'DV' : 'DB');
  const blocked = gate.ok ? undefined : ((gate.reason in BLOCKED_LABEL ? gate.reason : 'NO_CONSENT') as BlockedReason);
  const creative: DeliveryCreative = { id, loanId: a.loanId, format: a.format, nameLevel: a.nameLevel, slots: a.slots, status: gate.ok ? 'rendering' : 'blocked', blocked, createdAt: a.at };
  if (!gate.ok && gate.reason !== blocked) return { state: s, creative, gate }; // e.g. NAME_LEVEL / SCOPE: refused, nothing stored
  const photo = s.files[a.loanId]?.photo;
  const next: DeliveryState = {
    ...s,
    creatives: [creative, ...s.creatives.filter((c) => !(c.loanId === a.loanId && c.format === a.format && c.status === 'blocked'))],
    ledger: gate.ok ? [ledgerRow(s, creative, 'render', a.at), ...s.ledger] : s.ledger,
    usedHashes: gate.ok && photo ? { ...s.usedHashes, [photo.hash]: a.loanId } : s.usedHashes,
  };
  return { state: next, creative, gate };
}

export function finishRender(s: DeliveryState, id: string, at: string, ok = true): DeliveryState {
  return { ...s, creatives: s.creatives.map((c) => (c.id === id && c.status === 'rendering' ? { ...c, status: ok ? 'ready' : 'failed', readyAt: ok ? at : undefined } : c)) };
}

function ledgerRow(s: DeliveryState, c: DeliveryCreative, action: LedgerAction, at: string, detail?: string): LedgerRow {
  const consent = s.consents[c.loanId];
  return { id: nextId('LG'), creativeId: c.id, loanId: c.loanId, consentId: consent ? `${consent.consentId}:${consent.loanId}` : null, action, at, ...(detail ? { detail } : {}) };
}

/** Post / Share / Download / Print: gate, then a ledger row against the consent. Post marks the creative Posted. */
export function actOnCreative(s: DeliveryState, a: { id: string; action: Exclude<LedgerAction, 'render'>; at: string; detail?: string }): { state: DeliveryState; gate: ReturnType<typeof checkGate> } {
  const c = s.creatives.find((x) => x.id === a.id);
  if (!c) return { state: s, gate: { ok: false, reason: 'NOT_READY' } };
  const fmt: CreativeFormat = a.action === 'print' ? 'print' : c.format;
  const gate = checkGate(s, { action: a.action === 'print' ? 'download' : a.action, loanId: c.loanId, format: fmt, nameLevel: c.nameLevel, creative: c });
  if (!gate.ok) return { state: s, gate };
  if (a.action === 'post' && c.format === 'print') return { state: s, gate: { ok: false, reason: 'SCOPE' } }; // a poster is never posted
  return {
    gate,
    state: {
      ...s,
      ledger: [ledgerRow(s, c, a.action, a.at, a.detail), ...s.ledger],
      creatives: a.action === 'post' ? s.creatives.map((x) => (x.id === c.id ? { ...x, status: 'posted', postedAt: a.at } : x)) : s.creatives,
    },
  };
}

export function withPostingAck(s: DeliveryState, at: string): DeliveryState {
  return { ...s, postingAck: { at, templateVersion: TEMPLATE.version } };
}

export const withdrawalAlertText = (name: string | null) =>
  `${name ?? 'A customer'} withdrew consent for their delivery creatives. Please remove any posts and any posters.`;

/**
 * Withdrawal (demo control; production: customer care or the SMS link): status = withdrawn, every creative for the loan
 * → Blocked "Customer withdrew consent", rendered files, the creative-copy photo and thumbnails deleted (the ledger and
 * the loan-file copy stay), and the dealer is alerted.
 */
export function withdrawConsent(s: DeliveryState, loanId: string, at: string, channel: ConsentRecord['withdrawnChannel'] = 'demo'): DeliveryState {
  const c = s.consents[loanId];
  if (!c || c.status === 'withdrawn') return s;
  const f = s.files[loanId];
  const name = f ? displayName(f.applicant, 'initial') : null;
  return {
    ...s,
    consents: { ...s.consents, [loanId]: { ...c, status: 'withdrawn', withdrawnAt: at, withdrawnChannel: channel } },
    creatives: s.creatives.map((x) => (x.loanId === loanId ? { ...x, status: 'blocked', blocked: 'CONSENT_WITHDRAWN', filesDeleted: true } : x)),
    files: f?.photo ? { ...s.files, [loanId]: { ...f, photo: { ...f.photo, uri: undefined } } } : s.files,
    alerts: [{ id: nextId('AL'), title: withdrawalAlertText(name), at }, ...s.alerts],
  };
}

/* ---------------- Lists, Home ---------------- */

export type StatusFilter = 'all' | 'ready' | 'posted' | 'blocked';
export type FormatFilter = 'all' | CreativeFormat;
const isReady = (c: DeliveryCreative) => c.status === 'ready' || c.status === 'rendering';
export function filterCreatives(list: readonly DeliveryCreative[], st: StatusFilter, fmt: FormatFilter): DeliveryCreative[] {
  return list.filter((c) => (st === 'all' || (st === 'ready' ? isReady(c) : c.status === st)) && (fmt === 'all' || c.format === fmt))
    .sort((a, b) => (b.readyAt ?? b.createdAt).localeCompare(a.readyAt ?? a.createdAt));
}
export function statusCounts(list: readonly DeliveryCreative[]): Record<StatusFilter, number> {
  return { all: list.length, ready: list.filter(isReady).length, posted: list.filter((c) => c.status === 'posted').length, blocked: list.filter((c) => c.status === 'blocked').length };
}

/** Title in lists and the player: "Ramesh K. · Splendor+ delivery" (no name: "Tata Ace delivery"). */
export function creativeTitle(s: DeliveryState, c: DeliveryCreative): string {
  const f = s.files[c.loanId];
  if (!f) return 'Delivery';
  const name = c.status === 'blocked' ? displayName(f.applicant, 'initial') : displayName(f.applicant, c.nameLevel);
  const model = f.vehicle.model.replace(/\s*XTEC.*$/i, '');
  return name ? `${name} · ${model} delivery` : `${vehicleLabel(f.vehicle)} delivery`;
}
export const FORMAT_LABEL: Record<CreativeFormat, string> = { video: 'Delivery video', banner: 'Delivery banner', print: 'Delivery poster' };

export interface CreativesHome { ready: number; blocked: number; posted: number; hero: string; blockedLine?: string; latestReady?: DeliveryCreative }
export function creativesHome(s: DeliveryState): CreativesHome {
  const n = statusCounts(s.creatives);
  const latestReady = filterCreatives(s.creatives, 'ready', 'all').find((c) => c.status === 'ready');
  const firstBlocked = s.creatives.find((c) => c.status === 'blocked');
  return {
    ready: n.ready, blocked: n.blocked, posted: n.posted, latestReady,
    hero: n.ready ? `${n.ready} ready to post` : n.posted ? `${n.posted} posted` : 'Nothing to post yet',
    blockedLine: n.blocked ? `${n.blocked} blocked${firstBlocked?.blocked ? ` · ${BLOCKED_LABEL[firstBlocked.blocked].toLowerCase()}` : ''}` : undefined,
  };
}
/** "Ramesh K.'s delivery video is ready" — first name + initial at most (push / lock-screen rule). */
export function readyAlertTitle(s: DeliveryState, c: DeliveryCreative): string {
  const f = s.files[c.loanId];
  const n = f ? displayName(f.applicant, 'initial') : null;
  const what = c.format === 'video' ? 'delivery video' : c.format === 'banner' ? 'delivery banner' : 'delivery poster';
  return n ? `${n}'s ${what} is ready` : `Your ${what} is ready`;
}

/** Where "Make delivery video" goes: the live photo first (no photo on file), else the Check delivery creative step. */
export type MakeVideoStep = 'photo' | 'creative';

/** Video creatives that count as made (or being made): a failed or blocked one does not. */
const videoDone = (s: DeliveryState, loanId: string) =>
  s.creatives.some((x) => x.loanId === loanId && x.format === 'video' && (x.status === 'rendering' || x.status === 'ready' || x.status === 'posted'));

/**
 * The Disbursal AlertCard for the current journey's loan. hero-template-153: with consent active and no video yet the
 * card says "Make {name}'s delivery video" (no photo → `action: 'photo'`) or "Check {name}'s delivery creative" (photo
 * on file → `action: 'creative'`), so the dealer is led into the video step. No consent → warning, no action.
 */
export function disbursalCard(s: DeliveryState, loanId: string): { tone: 'info' | 'success' | 'warning'; title: string; creativeId?: string; action?: MakeVideoStep } | null {
  const f = s.files[loanId];
  const consent = s.consents[loanId];
  const first = f ? displayName(f.applicant, 'first') : null;
  const who = first ? `${first}'s` : 'the';
  if (!consentActive(consent)) {
    return { tone: 'warning', title: consent?.status === 'withdrawn' ? 'No video for this delivery. The customer withdrew consent.' : 'No video for this delivery. The customer did not agree.' };
  }
  const c = s.creatives.find((x) => x.loanId === loanId && x.format === 'video' && x.status !== 'blocked');
  if (!c) return f?.photo ? { tone: 'info', title: `Check ${who} delivery creative`, action: 'creative' } : { tone: 'info', title: `Make ${who} delivery video`, action: 'photo' };
  if (c.status === 'rendering') return { tone: 'info', title: `Making ${who} delivery video`, creativeId: c.id };
  if (c.status === 'failed') return { tone: 'warning', title: 'Could not make video', creativeId: c.id };
  return { tone: 'success', title: `${first ? `${first}'s` : 'The'} delivery video is ready`, creativeId: c.id };
}

export interface PendingDeliveryVideo { loanId: string; title: string; step: MakeVideoStep }
/**
 * Delivered loans still waiting for their video (Home nudge): consent agreed and active, and no video ready, posted or
 * being made. Declined / withdrawn / no consent (QR journeys) are never listed. Newest consent first.
 */
export function pendingDeliveryVideos(s: DeliveryState): PendingDeliveryVideo[] {
  return Object.values(s.files)
    .filter((f) => consentActive(s.consents[f.loanId]) && !videoDone(s, f.loanId))
    .sort((a, b) => s.consents[b.loanId]!.timestamp.localeCompare(s.consents[a.loanId]!.timestamp))
    .map((f) => {
      const first = displayName(f.applicant, 'first');
      return { loanId: f.loanId, title: first ? `Make ${first}'s delivery video` : 'Make the delivery video', step: f.photo ? 'creative' as const : 'photo' as const };
    });
}

/* ---------------- Mock data per login ---------------- */

const at = (d: string, t: string) => `2026-11-${d}T${t}:00+05:30`;
const photo = (p: Partial<LivePhoto> & { hash: string }): LivePhoto => ({ width: 4000, height: 3000, capturedAt: at('28', '16:12'), place: 'Baner, Pune', distanceM: 40, accuracyM: 8, ...p });

export function deliveryDealerFor(mobile: string, sessionName?: string): DeliveryDealer {
  if (mobile.endsWith('1111')) return { dealerId: 'DLR-PUN-0918', name: sessionName ?? 'Shree Auto Mall', place: 'Baner, Pune', authorisedBrands: ['Hero MotoCorp', 'Honda', 'Maruti Suzuki'], stockBrands: ['Honda', 'Hero MotoCorp', 'Royal Enfield'], phones: ['020 4567 8900'], branches: ['Baner', 'Wakad'], instagram: { status: 'connected', handle: '@shreeautomall.pune' } };
  if (mobile.endsWith('2222')) return { dealerId: 'DLR-THN-1203', name: sessionName ?? 'Sai Motors', place: 'Thane West', authorisedBrands: ['Maruti Suzuki'], stockBrands: ['Maruti Suzuki', 'Hyundai'], phones: ['022 2534 1100'], branches: ['Thane West'], instagram: { status: 'notConnected' } };
  if (mobile.endsWith('3333')) return { dealerId: 'DLR-PUN-3307', name: sessionName ?? 'Tata CV Hub', place: 'Chakan, Pune', authorisedBrands: ['Tata Motors'], stockBrands: ['Tata Motors'], phones: ['02135 661 200'], branches: ['Chakan'], instagram: { status: 'connected', handle: '@tatacvhub.chakan' } };
  return { dealerId: 'DLR-MUM-0457', name: sessionName ?? 'ABC Motors', place: 'Andheri East, Mumbai', authorisedBrands: ['Hero MotoCorp'], stockBrands: ['Hero MotoCorp'], phones: ['022 6789 0123'], branches: ['Andheri East'], instagram: { status: 'needsReconnect', handle: '@abcmotors.andheri' } };
}

const consent = (loanId: string, dealerId: string, agreed: boolean, full: boolean, ts: string): ConsentRecord =>
  buildConsentRecord({ loanId, dealerId, otpTxnId: `CNS-${loanId}`, agreed, fullName: full, at: ts });

/** Seed delivery data for a login (spec (g)). */
export function seedDeliveryState(mobile: string, sessionName?: string): DeliveryState {
  const dealer = deliveryDealerFor(mobile, sessionName);
  const base: DeliveryState = { dealer, files: {}, consents: {}, creatives: [], ledger: [], alerts: [], usedHashes: {} };
  const add = (s: DeliveryState, f: DeliveryFile, c: ConsentRecord | null, cr: Omit<DeliveryCreative, 'loanId'>[] = []): DeliveryState => ({
    ...s,
    files: { ...s.files, [f.loanId]: f },
    consents: c ? { ...s.consents, [f.loanId]: c } : s.consents,
    creatives: [...s.creatives, ...cr.map((x) => ({ ...x, loanId: f.loanId }))],
    usedHashes: f.photo && cr.some((x) => x.status !== 'blocked') ? { ...s.usedHashes, [f.photo.hash]: f.loanId } : s.usedHashes,
  });
  const ready = (id: string, format: CreativeFormat, nameLevel: NameLevel, readyAt: string): Omit<DeliveryCreative, 'loanId'> =>
    ({ id, format, nameLevel, slots: DEFAULT_SLOTS, status: 'ready', createdAt: readyAt, readyAt });
  const blockedNoConsent = (id: string, createdAt: string): Omit<DeliveryCreative, 'loanId'> =>
    ({ id, format: 'video', nameLevel: 'initial', slots: DEFAULT_SLOTS, status: 'blocked', blocked: 'NO_CONSENT', createdAt });

  if (mobile.endsWith('1111')) {
    let s = add(base,
      { loanId: 'TW-184392', applicant: { name: 'Ramesh Kulkarni', kind: 'individual' }, vehicle: { make: 'Hero MotoCorp', model: 'Splendor+ XTEC 2.0', condition: 'new' }, source: 'otp', photo: photo({ hash: 'ph-ramesh-0418' }) },
      consent('TW-184392', dealer.dealerId, true, false, at('24', '10:42')),
      [ready('DV-RAMESH', 'video', 'initial', at('28', '16:18'))]);
    s = add(s,
      { loanId: 'TW-184371', applicant: { name: 'Anil Deshpande', kind: 'individual' }, vehicle: { make: 'Honda', model: 'Activa 110', condition: 'used', year: 2022 }, source: 'otp', photo: photo({ hash: 'ph-anil-0821', capturedAt: at('28', '11:05') }) },
      consent('TW-184371', dealer.dealerId, true, false, at('27', '17:20')),
      [ready('DB-ANIL', 'banner', 'initial', at('28', '11:09'))]);
    s = add(s,
      { loanId: 'CR-20409', applicant: { name: 'Sunita Patil', kind: 'individual' }, vehicle: { make: 'Maruti Suzuki', model: 'Brezza', condition: 'new' }, source: 'otp', photo: photo({ hash: 'ph-sunita-0840', capturedAt: at('28', '08:40') }) },
      consent('CR-20409', dealer.dealerId, false, false, at('25', '12:15')),
      [blockedNoConsent('DV-SUNITA', at('28', '08:41'))]);
    return s;
  }
  if (mobile.endsWith('2222')) {
    return add(base,
      { loanId: 'CR-20417', applicant: { name: 'Priya Deshmukh', kind: 'individual' }, vehicle: { make: 'Maruti Suzuki', model: 'Swift', condition: 'new' }, source: 'otp', photo: photo({ hash: 'ph-priya-1031', capturedAt: at('28', '10:31'), place: 'Thane West', distanceM: 25 }) },
      consent('CR-20417', dealer.dealerId, true, true, at('26', '15:05')),
      [ready('DV-PRIYA', 'video', 'initial', at('28', '10:36'))]);
  }
  if (mobile.endsWith('3333')) {
    return add(base,
      { loanId: 'CV-30218', applicant: { name: 'Sharma Logistics', kind: 'business' }, vehicle: { make: 'Tata Motors', model: 'Ace', condition: 'new' }, source: 'otp', photo: photo({ hash: 'ph-cv-0958', capturedAt: at('28', '09:58'), place: 'Chakan, Pune', distanceM: 60 }) },
      consent('CV-30218', dealer.dealerId, false, false, at('22', '11:30')),
      [blockedNoConsent('DV-SHARMA', at('28', '09:59'))]);
  }
  let s = add(base,
    { loanId: 'TW-184388', applicant: { name: 'Vikram Rao', kind: 'individual' }, vehicle: { make: 'Hero MotoCorp', model: 'HF Deluxe', condition: 'new' }, source: 'otp', photo: photo({ hash: 'ph-vikram-0852', capturedAt: at('28', '08:52'), place: 'Andheri East, Mumbai', distanceM: 30 }) },
    consent('TW-184388', dealer.dealerId, true, false, at('23', '16:40')),
    [ready('DV-VIKRAM', 'video', 'initial', at('28', '08:58'))]);
  // A QR-started journey: the customer never saw the OTP consent screen, so no record → Blocked by default.
  s = add(s,
    { loanId: 'TW-184401', applicant: { name: 'Sanjay More', kind: 'individual' }, vehicle: { make: 'Hero MotoCorp', model: 'Splendor+', condition: 'new' }, source: 'qr', photo: photo({ hash: 'ph-sanjay-1005', capturedAt: at('28', '10:05'), place: 'Andheri East, Mumbai' }) },
    null,
    [blockedNoConsent('DV-SANJAY', at('28', '10:06'))]);
  // hero-template-153: a delivered Hero loan with consent and no photo or video yet (Home: "Make Deepak's delivery video").
  // No creative, so the Home counts do not change.
  s = add(s,
    { loanId: 'TW-184420', applicant: { name: 'Deepak Naik', kind: 'individual' }, vehicle: { make: 'Hero MotoCorp', model: 'Glamour', condition: 'new' }, source: 'otp' },
    consent('TW-184420', dealer.dealerId, true, false, at('29', '11:15')));
  return s;
}

/* ---------------- v1.5.7-demo: delivery data for the one-product demo dealers (v1.5.8: four) ---------------- */

/** Delivery dealer master for a demo dealer (Instagram connected: posting is simulated, no call to Meta). */
export function demoDeliveryDealer(d: DemoDealer, sessionName?: string): DeliveryDealer {
  return {
    dealerId: d.dealerId, name: sessionName ?? d.name, place: d.branch, authorisedBrands: [...d.delivery.authorisedBrands], stockBrands: [...d.delivery.authorisedBrands],
    phones: [...d.delivery.phones], branches: [...d.delivery.branches], instagram: { status: 'connected', handle: `@${d.delivery.instagramHandle}` },
    ...(d.delivery.video ? { prerenderedVideo: d.delivery.video } : {}),
  };
}

/**
 * Seed delivery data for a demo dealer: only that dealer's product, new vehicles only. One delivered loan with consent
 * and a ready video (the Hero v5 ride for the two-wheeler dealer; the class C card for car / CV).
 */
export function seedDemoDeliveryState(d: DemoDealer, sessionName?: string): DeliveryState {
  const dealer = demoDeliveryDealer(d, sessionName);
  const s: DeliveryState = { dealer, files: {}, consents: {}, creatives: [], ledger: [], alerts: [], usedHashes: {} };
  const place = d.branch;
  const one = (f: DeliveryFile, id: string, ts: string, readyAt: string): DeliveryState => ({
    ...s,
    files: { [f.loanId]: f },
    consents: { [f.loanId]: consent(f.loanId, dealer.dealerId, true, false, ts) },
    creatives: [{ id, loanId: f.loanId, format: 'video', nameLevel: 'initial', slots: DEFAULT_SLOTS, status: 'ready', createdAt: readyAt, readyAt }],
    usedHashes: f.photo ? { [f.photo.hash]: f.loanId } : {},
  });
  if (d.product === 'car') {
    return one({ loanId: 'CR-20417', applicant: { name: 'Priya Deshmukh', kind: 'individual' }, vehicle: { make: 'Maruti Suzuki', model: 'Swift', condition: 'new' }, source: 'otp', category: 'car',
      photo: photo({ hash: 'ph-priya-1031', capturedAt: at('28', '10:31'), place, distanceM: 25 }) }, 'DV-PRIYA', at('26', '15:05'), at('28', '10:36'));
  }
  if (d.product === 'cv') {
    return one({ loanId: 'CV-30218', applicant: { name: 'Manoj Verma', kind: 'individual' }, vehicle: { make: 'Tata Motors', model: 'Ace Gold', condition: 'new' }, source: 'otp', category: 'cv',
      photo: photo({ hash: 'ph-manoj-0958', capturedAt: at('28', '09:58'), place, distanceM: 60 }) }, 'DV-MANOJ', at('27', '11:30'), at('28', '10:02'));
  }
  if (d.key === 'honda') {
    // v1.5.8-demo: the disbursed demo case is Elisha's Honda Activa 6G (Bengaluru); its ready video is the Elisha video.
    return one({ loanId: 'TW-284392', applicant: { name: 'Elisha', kind: 'individual' }, vehicle: { make: 'Honda', model: 'Activa 6G', condition: 'new' }, source: 'otp', category: 'twoWheeler',
      photo: photo({ hash: 'ph-elisha-0418', place }) }, 'DV-ELISHA', at('24', '10:42'), at('28', '16:18'));
  }
  return one({ loanId: 'TW-184392', applicant: { name: 'Ramesh Kulkarni', kind: 'individual' }, vehicle: { make: 'Hero MotoCorp', model: 'Splendor+ XTEC 2.0', condition: 'new' }, source: 'otp', category: 'twoWheeler',
    photo: photo({ hash: 'ph-ramesh-0418', place }) }, 'DV-RAMESH', at('24', '10:42'), at('28', '16:18'));
}

/** Hash for a fresh capture (demo: from the URI and time; production: a perceptual hash on the server). */
export const photoHash = (uri: string | undefined, capturedAt: string) => `ph-${otpTxnHash(`${uri ?? 'placeholder'}|${capturedAt}`).slice(3, 15)}`;

/** "Ramesh ka video": the newest creative whose applicant's first name matches (blocked rows too: they explain why). */
export function findCreativeForName(s: DeliveryState, name: string): DeliveryCreative | undefined {
  const want = name.trim().toLowerCase();
  if (!want) return undefined;
  return filterCreatives(s.creatives, 'all', 'all').find((c) => {
    const f = s.files[c.loanId];
    return !!f && f.applicant.name.toLowerCase().split(/\s+/).includes(want);
  });
}
