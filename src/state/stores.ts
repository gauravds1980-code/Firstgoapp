import { fmtDayMonth } from '../services/business';
/** Tiny shared stores (no extra deps): date filter shared by Payouts / Portfolio / Cases, and RC pendency state for the Home badge. */
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { advanceLimit, Invoice, InvoiceStatus, RcCase, TODAY } from '../services/business';
import { secureStorage } from '../utils/secureStorage';

function createStore<T>(initial: T) {
  let value = initial; const subs = new Set<() => void>();
  return {
    get: () => value,
    set: (v: T | ((p: T) => T)) => { value = typeof v === 'function' ? (v as (p: T) => T)(value) : v; subs.forEach((s) => s()); },
    subscribe: (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; },
  };
}

/* Date range */
export type Preset = 'thisMonth' | 'lastMonth' | 'custom';
export interface DateRange { preset: Preset; from: Date; to: Date }
export function presetRange(p: Exclude<Preset, 'custom'>): DateRange {
  const y = TODAY.getFullYear(); const m = TODAY.getMonth();
  return p === 'thisMonth' ? { preset: p, from: new Date(y, m, 1), to: new Date(TODAY) } : { preset: p, from: new Date(y, m - 1, 1), to: new Date(y, m, 0) };
}
export const dateRangeStore = createStore<DateRange>(presetRange('thisMonth'));
export function useDateRange(): [DateRange, (r: DateRange) => void] {
  const v = useSyncExternalStore(dateRangeStore.subscribe, dateRangeStore.get, dateRangeStore.get);
  return [v, dateRangeStore.set];
}
export const inRange = (d: Date, r: DateRange) => d >= new Date(r.from.getFullYear(), r.from.getMonth(), r.from.getDate()) && d <= new Date(r.to.getFullYear(), r.to.getMonth(), r.to.getDate(), 23, 59, 59);
export const rangeLabel = (r: DateRange) => {
  const f = fmtDayMonth;
  return r.preset === 'thisMonth' ? `This month · ${f(r.from)} – ${f(r.to)}` : r.preset === 'lastMonth' ? `Last month · ${f(r.from)} – ${f(r.to)}` : `${f(r.from)} – ${f(r.to)} ${r.to.getFullYear()}`;
};

/* ---------------- Per-dealer payout claims + RC submissions ----------------
 * The mock generators (invoicesFor / rcCasesFor) stay the seed; the stores hold only what the dealer
 * changed (claimed invoices, submitted RCs), keyed by dealer id so profiles never mix. Home tiles and
 * the Payouts / RC screens all derive from seed + overlay, so one claim or submit updates every view.
 * Overlays are mirrored to secureStorage and hydrated before the signed-in UI first renders. */

export interface InvoiceClaim { status: Exclude<InvoiceStatus, 'Not claimed'>; ref?: string; claimedOn: string }
export interface RcSubmission { regNo?: string; photo?: string; submittedOn: string }
type Overlay<T> = Record<string, Record<string, T>>;

export const invoiceStore = createStore<Overlay<InvoiceClaim>>({});
export const rcStore = createStore<Overlay<RcSubmission>>({});
/** Advance payouts taken, keyed by UTR. `outstanding` is what is still to be netted off future payouts. */
export interface AdvanceRecord { amount: number; fee: number; net: number; utr: string; takenOn: string; outstanding: number }
export const advanceStore = createStore<Overlay<AdvanceRecord>>({});

const CLAIMS_KEY = 'boom.payoutClaims.';
const RC_KEY = 'boom.rcSubmitted.';
const ADVANCE_KEY = 'boom.payoutAdvances.';
/** SecureStore keys allow only [A-Za-z0-9._-]. */
const keyFor = (prefix: string, dealerId: string) => prefix + dealerId.replace(/[^A-Za-z0-9._-]/g, '_');
const persistable = (dealerId: string) => dealerId !== 'anon';

async function load<T>(key: string): Promise<Record<string, T>> {
  try { const raw = await secureStorage.get(key); return raw ? (JSON.parse(raw) as Record<string, T>) : {}; } catch { return {}; }
}
function save<T>(key: string, v: Record<string, T>) {
  secureStorage.set(key, JSON.stringify(v)).catch(() => { /* in-memory state still correct this session */ });
}

const hydrated = new Map<string, Promise<void>>();
/** Load a dealer's saved claims, RC submissions and advances once per launch. Await before showing signed-in screens. */
export function hydrateDealerStores(dealerId: string): Promise<void> {
  if (!persistable(dealerId)) return Promise.resolve();
  let p = hydrated.get(dealerId);
  if (!p) {
    p = Promise.all([load<InvoiceClaim>(keyFor(CLAIMS_KEY, dealerId)), load<RcSubmission>(keyFor(RC_KEY, dealerId)), load<AdvanceRecord>(keyFor(ADVANCE_KEY, dealerId))]).then(([claims, rcs, adv]) => {
      // Anything changed in memory meanwhile wins over the saved copy.
      invoiceStore.set((o) => ({ ...o, [dealerId]: { ...claims, ...o[dealerId] } }));
      rcStore.set((o) => ({ ...o, [dealerId]: { ...rcs, ...o[dealerId] } }));
      advanceStore.set((o) => ({ ...o, [dealerId]: { ...adv, ...o[dealerId] } }));
    });
    hydrated.set(dealerId, p);
  }
  return p;
}

const STATUS_RANK: Record<InvoiceStatus, number> = { 'Not claimed': 0, Claimed: 1, Paid: 2 };
const EMPTY: Record<string, never> = {};

/** Seeded invoices with this dealer's claims applied (a seed that has since moved to Paid stays Paid). */
export function useInvoices(dealerId: string, seed: Invoice[]): Invoice[] {
  const all = useSyncExternalStore(invoiceStore.subscribe, invoiceStore.get, invoiceStore.get);
  const claims = all[dealerId] ?? EMPTY;
  return useMemo(() => seed.map((i) => {
    const c = claims[i.id];
    return c && STATUS_RANK[c.status] > STATUS_RANK[i.status] ? { ...i, status: c.status } : i;
  }), [seed, claims]);
}
export function markInvoiceClaimed(dealerId: string, id: string, ref?: string) {
  invoiceStore.set((o) => ({ ...o, [dealerId]: { ...o[dealerId], [id]: { status: 'Claimed', ref, claimedOn: new Date().toISOString() } } }));
  if (persistable(dealerId)) save(keyFor(CLAIMS_KEY, dealerId), invoiceStore.get()[dealerId] ?? {});
}

/** Local picker URIs only; never persist inline data: URIs (web) into the Keychain / localStorage. */
const keepPhoto = (uri?: string) => (uri && !uri.startsWith('data:') && uri.length <= 300 ? uri : undefined);

const withSubmissions = (seed: RcCase[], subs: Record<string, RcSubmission>) => seed.map((c): RcCase => {
  const s = subs[c.lan];
  return s ? { ...c, status: 'Submitted', regNo: s.regNo, photo: s.photo, submittedOn: new Date(s.submittedOn) } : c;
});

/** Seeded RC cases with this dealer's submissions applied. The setter always notifies and is persisted. */
export function useRcCases(dealerId: string, seed: RcCase[]): [RcCase[], (fn: (p: RcCase[]) => RcCase[]) => void] {
  const all = useSyncExternalStore(rcStore.subscribe, rcStore.get, rcStore.get);
  const subs = all[dealerId] ?? EMPTY;
  const cases = useMemo(() => withSubmissions(seed, subs), [seed, subs]);
  const setCases = useCallback((fn: (p: RcCase[]) => RcCase[]) => {
    rcStore.set((o) => {
      const current = withSubmissions(seed, o[dealerId] ?? EMPTY);
      const next: Record<string, RcSubmission> = {};
      for (const c of fn(current)) {
        if (c.status === 'Submitted') next[c.lan] = { regNo: c.regNo, photo: keepPhoto(c.photo), submittedOn: (c.submittedOn ?? new Date()).toISOString() };
      }
      return { ...o, [dealerId]: next };
    });
    if (persistable(dealerId)) save(keyFor(RC_KEY, dealerId), rcStore.get()[dealerId] ?? {});
  }, [dealerId, seed]);
  return [cases, setCases];
}

/**
 * Advance payout position for a dealer, from the same invoices as the Payouts chart (pass useInvoices output).
 * Not filtered by the shared date range: always the chart's last three calendar months.
 */
export function useAdvance(dealerId: string, invoices: Invoice[]) {
  const all = useSyncExternalStore(advanceStore.subscribe, advanceStore.get, advanceStore.get);
  const recs = all[dealerId] ?? EMPTY;
  return useMemo(() => {
    const { months, avg, limit } = advanceLimit(invoices);
    const records = Object.values(recs).sort((a, b) => (a.takenOn < b.takenOn ? 1 : -1));
    const outstanding = records.reduce((t, r) => t + r.outstanding, 0);
    return { months, avg, limit, outstanding, available: Math.max(0, limit - outstanding), records };
  }, [invoices, recs]);
}
export function recordAdvance(dealerId: string, r: Omit<AdvanceRecord, 'takenOn' | 'outstanding'>) {
  advanceStore.set((o) => ({ ...o, [dealerId]: { ...o[dealerId], [r.utr]: { ...r, takenOn: new Date().toISOString(), outstanding: r.amount } } }));
  if (persistable(dealerId)) save(keyFor(ADVANCE_KEY, dealerId), advanceStore.get()[dealerId] ?? {});
}
