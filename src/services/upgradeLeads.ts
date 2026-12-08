/**
 * v1.5.0 Feature 8 — Pre-approved upgrade leads (spec 08-preapproved-upgrade-leads.md, approved 29 Nov 2026).
 * Existing IDFC customers pre-approved for a top-up or an upgrade (e.g. two-wheeler → car), shown to the dealer as a
 * lead list. The dealer may contact a customer ONLY when the customer's consent is on file (RBI RBC paras 85G / 85I /
 * 85L from 1 Jan 2027; Digital Lending Directions para 12; DPDP Rule 3 notice).
 *
 * EXAMPLE DATA (deterministic mock, demo "today" = 24 Nov 2026, same as business.ts). Pure module: no React Native
 * imports, unit-tested in Node (services/__tests__/upgradeLeads.test.ts). Real: CRM propensity list + marketing-consent
 * flags + the offer engine behind a dealer-scoped BFF (spec §g).
 *
 * Masking (spec §d): a locked lead (Awaiting / Expired / Blocked) never exposes its name or mobile — not on screen, not
 * in search, not by voice. An unlocked lead shows the full name and a masked mobile (••••••1116) only. No DOB, address,
 * PAN or Aadhaar anywhere; locality is a locality name.
 */
import type { ProductId } from '../config/products';
import { inr } from '../utils/finance';
import { TODAY } from './business';
import type { DealerProfile } from './dealer';
import { DEMO_MODE } from '../config/phases';
import { isHondaDemoMobile } from '../config/demoDealers';

/* ---------------- States ---------------- */

/** ConsentPill state (00-design-library.md §9). */
export type ConsentState = 'ready' | 'awaiting' | 'contacted' | 'converted' | 'expired' | 'blocked';
export const CONSENT_LABEL: Record<ConsentState, string> = {
  ready: 'Ready', awaiting: 'Awaiting consent', contacted: 'Contacted', converted: 'Converted', expired: 'Expired', blocked: 'Blocked',
};
/** Name + masked mobile visible, contact allowed (Ready / Contacted / Converted). */
export const isUnlocked = (s: ConsentState): boolean => s === 'ready' || s === 'contacted' || s === 'converted';

/* ---------------- Offers ---------------- */

export type OfferKind = 'twToCar' | 'twTopUp' | 'carTopUp' | 'carUpgrade' | 'cvTopUp';
export const OFFER_LABEL: Record<OfferKind, string> = {
  twToCar: 'TW → Car upgrade', twTopUp: 'Two-wheeler top-up', carTopUp: 'Car top-up', carUpgrade: 'Car upgrade', cvTopUp: 'CV top-up',
};
/** Product the new loan is for (the row's glyph, and the Start loan journey). */
export const OFFER_PRODUCT: Record<OfferKind, ProductId> = { twToCar: 'car', twTopUp: 'twoWheeler', carTopUp: 'car', carUpgrade: 'car', cvTopUp: 'cv' };
/** Generic identity of a locked lead, from the customer's EXISTING product. */
const EXISTING_LABEL: Record<ProductId, string> = { twoWheeler: 'Existing two-wheeler customer', car: 'Existing car customer', cv: 'Existing CV customer' };
const LOAN_WORD: Record<OfferKind, string> = {
  twToCar: 'car loan (upgrade from your two-wheeler)', twTopUp: 'two-wheeler top-up loan', carTopUp: 'car top-up loan', carUpgrade: 'car upgrade loan', cvTopUp: 'commercial vehicle top-up loan',
};

/* ---------------- Leads ---------------- */

export interface UpgradeLead {
  id: string;
  /** Behind the consent gate: shown only when unlocked. */
  customer: string;
  /** 10-digit mobile behind the consent gate: search (unlocked only) and the Call intent. Never displayed in full. */
  mobile: string;
  /** Customer's existing product with IDFC (drives the generic label). */
  existing: ProductId;
  /** Existing vehicle model (unlocked sheet only). */
  existingVehicle: string;
  locality: string;
  offer: OfferKind;
  amount: number;
  /** Months; absent on a blocked lead (offer terms withheld). */
  tenure?: number;
  emi?: number;
  /** Indicative rate, % p.a. */
  rate?: number;
  /** Processing fee line for the share caption (RBI RBC para 85K: an offer message must carry rate and fees). */
  fee?: string;
  validTill: Date;
  /** Consent state from the bank feed (before anything the dealer did this session). */
  feedState: 'ready' | 'awaiting' | 'blocked';
  /** Bank consent record id + date, when consent is on file. */
  consent?: { ref: string; at: Date };
  /** Feed reason for Blocked. */
  blockedReason?: string;
}

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);
const TW_FEE = 'Processing fee up to 2% of the loan + GST; other charges as per the offer letter.';
const CAR_FEE = 'Processing fee up to 1% of the loan + GST; other charges as per the offer letter.';
const CV_FEE = 'Processing fee up to 1.5% of the loan + GST; other charges as per the offer letter.';

type Seed = Omit<UpgradeLead, 'fee'> & { fee?: string };
const feeFor = (o: OfferKind) => (o === 'twTopUp' ? TW_FEE : o === 'cvTopUp' ? CV_FEE : CAR_FEE);

/**
 * Mock feed per demo login (dealer mobile ending), in the feed's ranking order. Amounts, rates and EMIs are
 * illustrative, not IDFC pricing.
 *  1111 Shree Auto Mall, Baner (the walkthrough): 3 Ready, 2 Awaiting, 1 Blocked (withdrawn) — spec §f table.
 *  2222 Sai Motors, Thane (car): 1 Ready car upgrade, 1 Awaiting car top-up.
 *  3333 Tata CV Hub, Chakan (CV): 1 Ready, 1 Awaiting CV top-up.
 *  default Hero, Andheri (new TW only): 1 Ready, 1 Awaiting TW top-up, no car upgrades.
 *  0000 / 9999: none (not a dealer / network error).
 */
const SEEDS: Record<'1111' | '2222' | '3333' | 'hero', Seed[]> = {
  '1111': [
    { id: 'LD-1111-01', customer: 'Rahul Sharma', mobile: '9822011116', existing: 'twoWheeler', existingVehicle: 'Honda Activa 6G', locality: 'Baner', offer: 'twToCar', amount: 850000, tenure: 60, emi: 17650, rate: 10.75, validTill: d(2026, 12, 5), feedState: 'ready', consent: { ref: 'CNS-PUN-0918-26111201', at: d(2026, 11, 12) } },
    { id: 'LD-1111-02', customer: 'Suresh Yadav', mobile: '9822011180', existing: 'twoWheeler', existingVehicle: 'TVS Jupiter', locality: 'Aundh', offer: 'twToCar', amount: 620000, tenure: 60, emi: 13180, rate: 10.75, validTill: d(2026, 12, 5), feedState: 'ready', consent: { ref: 'CNS-PUN-0918-26111402', at: d(2026, 11, 14) } },
    { id: 'LD-1111-03', customer: 'Kavya Nair', mobile: '9822011182', existing: 'twoWheeler', existingVehicle: 'Honda Shine', locality: 'Wakad', offer: 'twTopUp', amount: 35000, tenure: 24, emi: 1720, rate: 14.5, validTill: d(2026, 12, 1), feedState: 'ready', consent: { ref: 'CNS-PUN-0918-26111803', at: d(2026, 11, 18) } },
    { id: 'LD-1111-04', customer: 'Sneha Joshi', mobile: '9822011189', existing: 'twoWheeler', existingVehicle: 'Hero Splendor+', locality: 'Kothrud', offer: 'twTopUp', amount: 45000, tenure: 24, emi: 2210, rate: 14.5, validTill: d(2026, 12, 1), feedState: 'awaiting' },
    { id: 'LD-1111-05', customer: 'Arjun Mehta', mobile: '9822011192', existing: 'car', existingVehicle: 'Maruti Baleno', locality: 'Baner', offer: 'carTopUp', amount: 200000, tenure: 36, emi: 6640, rate: 11.25, validTill: d(2026, 12, 8), feedState: 'awaiting' },
    { id: 'LD-1111-06', customer: 'Meera Pillai', mobile: '9822011195', existing: 'twoWheeler', existingVehicle: 'Bajaj Platina', locality: 'Hadapsar', offer: 'twTopUp', amount: 30000, validTill: d(2026, 12, 1), feedState: 'blocked', blockedReason: 'Consent withdrawn' },
  ],
  '2222': [
    { id: 'LD-2222-01', customer: 'Nitin Pawar', mobile: '9820022231', existing: 'car', existingVehicle: 'Maruti Wagon R', locality: 'Thane West', offer: 'carUpgrade', amount: 540000, tenure: 60, emi: 11650, rate: 10.75, validTill: d(2026, 12, 6), feedState: 'ready', consent: { ref: 'CNS-THN-1203-26111601', at: d(2026, 11, 16) } },
    { id: 'LD-2222-02', customer: 'Pradnya Kadam', mobile: '9820022238', existing: 'car', existingVehicle: 'Maruti Swift', locality: 'Kopri', offer: 'carTopUp', amount: 150000, tenure: 36, emi: 4980, rate: 11.25, validTill: d(2026, 12, 8), feedState: 'awaiting' },
  ],
  '3333': [
    { id: 'LD-3333-01', customer: 'Santosh Bhosale', mobile: '9820033341', existing: 'cv', existingVehicle: 'Tata Ace Gold', locality: 'Chakan', offer: 'cvTopUp', amount: 300000, tenure: 36, emi: 10150, rate: 12.5, validTill: d(2026, 12, 7), feedState: 'ready', consent: { ref: 'CNS-PUN-3307-26111501', at: d(2026, 11, 15) } },
    { id: 'LD-3333-02', customer: 'Ganesh Lande', mobile: '9820033347', existing: 'cv', existingVehicle: 'Tata Intra V30', locality: 'Talegaon', offer: 'cvTopUp', amount: 250000, tenure: 36, emi: 8460, rate: 12.5, validTill: d(2026, 12, 7), feedState: 'awaiting' },
  ],
  hero: [
    { id: 'LD-HERO-01', customer: 'Prakash More', mobile: '9820044451', existing: 'twoWheeler', existingVehicle: 'Hero Splendor+', locality: 'Andheri East', offer: 'twTopUp', amount: 40000, tenure: 24, emi: 1960, rate: 14.5, validTill: d(2026, 12, 2), feedState: 'ready', consent: { ref: 'CNS-MUM-0457-26111701', at: d(2026, 11, 17) } },
    { id: 'LD-HERO-02', customer: 'Farida Shaikh', mobile: '9820044458', existing: 'twoWheeler', existingVehicle: 'Hero Pleasure+', locality: 'Jogeshwari', offer: 'twTopUp', amount: 30000, tenure: 18, emi: 1960, rate: 14.5, validTill: d(2026, 12, 2), feedState: 'awaiting' },
  ],
};

export function leadsKeyFor(mobile: string | null | undefined, demo: boolean = DEMO_MODE): keyof typeof SEEDS | null {
  const m = mobile ?? '';
  if (!m || m.endsWith('0000') || m.endsWith('9999')) return null;
  // v1.5.8-demo: the Honda demo dealer has no upgrade leads (hidden in the demo; never the Hero dealer's seed).
  if (isHondaDemoMobile(m, demo)) return null;
  return m.endsWith('1111') ? '1111' : m.endsWith('2222') ? '2222' : m.endsWith('3333') ? '3333' : 'hero';
}

/** The mock feed for this dealer (every product dealer gets leads; no dealer → none). */
export function leadsFor(mobile: string | null | undefined, profile: DealerProfile | null | undefined, demo: boolean = DEMO_MODE): UpgradeLead[] {
  if (!profile) return [];
  const key = leadsKeyFor(mobile, demo);
  return key ? SEEDS[key].map((s) => ({ ...s, ...(s.feedState === 'blocked' ? {} : { fee: s.fee ?? feeFor(s.offer) }) })) : [];
}

/* ---------------- Dealer overlay (what happened this session) ---------------- */

/** ISO timestamps keyed by lead id. Memory only (demo), like the Money-in-flight overlay. */
export interface LeadsLocal {
  requested: Record<string, string>;
  /** Tester control: the customer approved the consent notice. */
  approved: Record<string, string>;
  contacted: Record<string, string>;
  /** Tester control: the customer withdrew consent (→ Blocked). */
  withdrawn: Record<string, string>;
}
export const EMPTY_LEADS_LOCAL: LeadsLocal = { requested: {}, approved: {}, contacted: {}, withdrawn: {} };

/** Clock "now" for the demo: TODAY at 11:26 (same as Money in flight). */
export const LEADS_NOW = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate(), 11, 26);

const endOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate(), 23, 59, 59, 999).getTime();
export const isExpired = (l: UpgradeLead, now: Date = LEADS_NOW): boolean => now.getTime() > endOfDay(l.validTill);

/** The lead's state now: withdrawn / feed-blocked → Blocked; lapsed → Expired; else consent + outreach. */
export function stateOf(l: UpgradeLead, local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): ConsentState {
  if (l.feedState === 'blocked' || local.withdrawn[l.id]) return 'blocked';
  if (isExpired(l, now)) return 'expired';
  const consented = l.feedState === 'ready' || !!local.approved[l.id];
  if (!consented) return 'awaiting';
  return local.contacted[l.id] ? 'contacted' : 'ready';
}

/** Consent record shown to the dealer ("Consent on file, 12 Nov 2026"); never the raw notice payload. */
export function consentOf(l: UpgradeLead, local: LeadsLocal = EMPTY_LEADS_LOCAL): { ref: string; at: Date } | null {
  if (l.consent) return l.consent;
  const a = local.approved[l.id];
  if (!a) return null;
  const at = new Date(a);
  return { ref: `CNS-${l.id.replace(/^LD-/, '')}-${String(at.getMonth() + 1).padStart(2, '0')}${String(at.getDate()).padStart(2, '0')}`, at };
}

/* ---------------- Display (consent-aware) ---------------- */

/** Masked mobile for leads (design library: `••••••3210`). */
export const maskLeadMobile = (m: string): string => `••••••${m.slice(-4)}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (x: Date): string => `${x.getDate()} ${MONTHS[x.getMonth()]} ${x.getFullYear()}`;
export const fmtRate = (r: number): string => `${r.toFixed(2)}% p.a.`;

/** Generic label of a locked lead ("Existing two-wheeler customer"). */
export const genericLabel = (l: UpgradeLead): string => EXISTING_LABEL[l.existing];

/** What the dealer may see of this lead. Locked: no name, no mobile, no existing vehicle model. */
export interface LeadView {
  id: string; state: ConsentState; unlocked: boolean;
  /** Full name when unlocked, else the generic label. */
  title: string;
  /** "Baner · ••••••1116" (unlocked) or "Baner" (locked). */
  caption: string;
  offer: string; product: ProductId; amount: string;
  mobileMasked?: string;
}
export function viewOf(l: UpgradeLead, local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): LeadView {
  const state = stateOf(l, local, now);
  const unlocked = isUnlocked(state);
  return {
    id: l.id, state, unlocked,
    title: unlocked ? l.customer : genericLabel(l),
    caption: unlocked ? `${l.locality} · ${maskLeadMobile(l.mobile)}` : l.locality,
    offer: OFFER_LABEL[l.offer], product: OFFER_PRODUCT[l.offer], amount: inr(l.amount),
    ...(unlocked ? { mobileMasked: maskLeadMobile(l.mobile) } : {}),
  };
}

/* ---------------- Filters, sort, search ---------------- */

export type LeadFilter = 'all' | 'ready' | 'awaiting' | 'contacted' | 'blocked';
export const LEAD_FILTERS: { id: LeadFilter; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'ready', label: 'Ready' }, { id: 'awaiting', label: 'Awaiting' }, { id: 'contacted', label: 'Contacted' }, { id: 'blocked', label: 'Blocked' },
];
const STATE_RANK: Record<ConsentState, number> = { ready: 0, contacted: 1, converted: 2, awaiting: 3, expired: 4, blocked: 5 };

/** Ready first, then Contacted / Converted, Awaiting, Expired, Blocked; the feed's ranking inside each state. */
export function sortLeads(leads: readonly UpgradeLead[], local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): UpgradeLead[] {
  return leads.map((l, i) => ({ l, i, r: STATE_RANK[stateOf(l, local, now)] })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.l);
}

export function applyLeadFilter(leads: readonly UpgradeLead[], f: LeadFilter, local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): UpgradeLead[] {
  return leads.filter((l) => {
    const s = stateOf(l, local, now);
    if (f === 'all') return s !== 'blocked';
    if (f === 'contacted') return s === 'contacted' || s === 'converted';
    return s === f;
  });
}

export function leadFilterCounts(leads: readonly UpgradeLead[], local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): Record<LeadFilter, number> {
  const out = {} as Record<LeadFilter, number>;
  for (const c of LEAD_FILTERS) out[c.id] = applyLeadFilter(leads, c.id, local, now).length;
  return out;
}

/**
 * Search matches UNLOCKED leads only (name words, the 10-digit mobile, or its last 4). Typing a locked lead's mobile
 * or name finds nothing — the existing Search-mobile journey still works if the customer is at the desk.
 */
export function searchLeads(leads: readonly UpgradeLead[], q: string, local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): UpgradeLead[] {
  const t = q.trim().toLowerCase();
  if (!t) return leads.slice();
  const digits = t.replace(/\D/g, '');
  return leads.filter((l) => {
    if (!isUnlocked(stateOf(l, local, now))) return false;
    if (digits.length >= 4 && digits.length === t.replace(/\s/g, '').length) return l.mobile.endsWith(digits) || l.mobile === digits;
    const name = l.customer.toLowerCase();
    return t.split(/\s+/).every((w) => name.split(' ').some((p) => p.startsWith(w)));
  });
}

/* ---------------- Totals (Home card + voice) ---------------- */

export interface LeadTotals { total: number; ready: number; awaiting: number; contacted: number; blocked: number }
/** Counts as the chips show them: total = All (Blocked excluded). */
export function leadTotals(leads: readonly UpgradeLead[], local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): LeadTotals {
  const c = leadFilterCounts(leads, local, now);
  return { total: c.all, ready: c.ready, awaiting: c.awaiting, contacted: c.contacted, blocked: c.blocked };
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** Home hero: "5 upgrade leads · 3 ready to contact". */
export function homeHero(t: LeadTotals): string {
  return `${plural(t.total, 'upgrade lead', 'upgrade leads')} · ${t.ready} ready to contact`;
}

/* ---------------- Share caption (rate + fees, RBI RBC para 85K) ---------------- */

/**
 * The pre-filled message the dealer shares with a Ready customer. Always carries the amount, tenure, indicative EMI,
 * rate, a fee line and the bank consent record id. No other customer's data; the customer's own first name only.
 */
export function shareCaption(l: UpgradeLead, dealer: { name: string; branch?: string }, local: LeadsLocal = EMPTY_LEADS_LOCAL): string {
  const first = l.customer.split(' ')[0];
  const c = consentOf(l, local);
  const where = dealer.branch ? `${dealer.name}, ${dealer.branch.replace(/,.*$/, '')}` : dealer.name;
  return [
    `Hi ${first}, IDFC FIRST Bank has a pre-approved ${LOAN_WORD[l.offer]} for you: ${inr(l.amount)} for ${l.tenure} months.`,
    `Indicative EMI ${inr(l.emi ?? 0)} at ${fmtRate(l.rate ?? 0)} (indicative; the final rate is on the offer letter).`,
    l.fee ?? feeFor(l.offer),
    `Offer valid till ${fmtDate(l.validTill)}. Visit ${where} to start.`,
    ...(c ? [`Bank consent ref ${c.ref}. Reply STOP to IDFC FIRST Bank to withdraw.`] : []),
  ].join('\n');
}

/* ---------------- Spoken lines (Hinglish, Piper; spec §e) ---------------- */

const HI_NUM = ['koi', 'ek', 'do', 'teen', 'chaar', 'paanch', 'chhah', 'saat', 'aath', 'nau', 'das'];
const hiNum = (n: number) => (n >= 0 && n < HI_NUM.length ? HI_NUM[n]! : String(n));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Paanch upgrade leads, teen ready to contact, do awaiting consent." */
export function leadsSummaryLine(leads: readonly UpgradeLead[], local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): string {
  const t = leadTotals(leads, local, now);
  if (!t.total) return 'Abhi koi upgrade lead nahi hai.';
  return `${cap(hiNum(t.total))} upgrade ${t.total === 1 ? 'lead' : 'leads'}, ${hiNum(t.ready)} ready to contact, ${hiNum(t.awaiting)} awaiting consent.`;
}
/** "Teen ready. Rahul Sharma, Suresh Yadav, Kavya Nair." (names of unlocked leads only). */
export function readyLeadsLine(leads: readonly UpgradeLead[], local: LeadsLocal = EMPTY_LEADS_LOCAL, now: Date = LEADS_NOW): string {
  const ready = sortLeads(applyLeadFilter(leads, 'ready', local, now), local, now);
  if (!ready.length) return 'Abhi koi lead ready nahi hai.';
  return `${cap(hiNum(ready.length))} ready. ${ready.map((l) => l.customer).join(', ')}.`;
}
export const LOCKED_NAME_LINE = 'Us lead ka naam consent ke baad hi dikhega.';
export const CONSENT_REQUEST_LINE = 'Consent request bhejne ke liye proceed bolo.';

/* ---------------- Consent request copy ---------------- */

export function consentRequestBody(dealer: { name: string; branch?: string }): string {
  const where = dealer.branch ? `${dealer.name}, ${dealer.branch.replace(/,.*$/, '')}` : dealer.name;
  return `IDFC FIRST Bank will send this customer a notice asking if they agree to share their name, mobile and this pre-approved offer with ${where}, so you can contact them. They can refuse or withdraw later. You will not see their name until they agree.`;
}
