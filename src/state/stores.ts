import { fmtDayMonth } from '../services/business';
/** Tiny shared stores (no extra deps): date filter shared by Payouts / Portfolio / Cases, and RC pendency state for the Home badge. */
import { useEffect, useSyncExternalStore } from 'react';
import { Limit, RcCase, TODAY, Tranche, trancheStatus, WcApplication } from '../services/business';
import { secureStorage } from '../utils/secureStorage';

function createStore<T>(initial: T) {
  let value = initial; const subs = new Set<() => void>();
  return {
    get: () => value,
    set: (v: T | ((p: T) => T)) => { value = typeof v === 'function' ? (v as (p: T) => T)(value) : v; subs.forEach((s) => s()); },
    subscribe: (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; },
    /** Seed without notifying (safe during render). */
    seed: (fn: (p: T) => T) => { value = fn(value); },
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

/* RC pendency (keyed by dealer id so profiles don't mix) */
export const rcStore = createStore<Record<string, RcCase[]>>({});
export function useRcCases(dealerId: string, seed: () => RcCase[]): [RcCase[], (fn: (p: RcCase[]) => RcCase[]) => void] {
  const all = useSyncExternalStore(rcStore.subscribe, rcStore.get, rcStore.get);
  if (!all[dealerId]) { const s = seed(); rcStore.seed((p) => ({ ...p, [dealerId]: s })); return [s, (fn) => rcStore.set((p) => ({ ...p, [dealerId]: fn(p[dealerId] ?? s) }))]; }
  return [all[dealerId]!, (fn) => rcStore.set((p) => ({ ...p, [dealerId]: fn(p[dealerId] ?? []) }))];
}

/*
 * TA / INF facility (keyed by dealer id). The live Limit — balances and tranches — that the Home tile
 * and the TA / INF screen both read. Hydrated once per dealer from secureStorage; the mock generator
 * seeds a dealer with no saved state, and saved drawdowns / repayments are never re-seeded over.
 */
export const taInfStore = createStore<Record<string, Limit>>({});
const safeKey = (dealerId: string) => dealerId.replace(/[^A-Za-z0-9._-]/g, '_');
const TAINF_KEY = (dealerId: string) => `firstgo.tainf.${safeKey(dealerId)}`;
const hydrating = new Set<string>();

type SavedTranche = Omit<Tranche, 'due' | 'paidOn'> & { due: string; paidOn?: string };
function revive(raw: string): Limit | null {
  try {
    const l = JSON.parse(raw) as Omit<Limit, 'tranches'> & { tranches: SavedTranche[] };
    if (!l || !Array.isArray(l.tranches) || typeof l.utilised !== 'number') return null;
    const tranches = l.tranches.map((t): Tranche => {
      const x: Tranche = { ...t, due: new Date(t.due), paidOn: t.paidOn ? new Date(t.paidOn) : undefined };
      return { ...x, status: trancheStatus(x) };
    });
    return { ...l, tranches };
  } catch { return null; }
}

function hydrateTaInf(dealerId: string, seed: Limit) {
  if (hydrating.has(dealerId) || taInfStore.get()[dealerId]) return;
  hydrating.add(dealerId);
  const done = (saved: Limit | null) => {
    hydrating.delete(dealerId);
    // A saved limit for another facility type (profile changed) is stale: start from the seed.
    const l = saved && saved.key === seed.key ? saved : seed;
    taInfStore.set((p) => (p[dealerId] ? p : { ...p, [dealerId]: l }));
  };
  secureStorage.get(TAINF_KEY(dealerId)).then((raw) => done(raw ? revive(raw) : null), () => done(null));
}

/**
 * Live facility for a dealer: `undefined` while hydrating, `null` when the dealer has no TA / INF.
 * `seed` is the mock generator for that dealer (taInfFor(profile)).
 */
export function useTaInf(dealerId: string | undefined, seed: () => Limit | null): Limit | null | undefined {
  const all = useSyncExternalStore(taInfStore.subscribe, taInfStore.get, taInfStore.get);
  const id = dealerId ?? 'anon';
  const live = all[id];
  const s = live ? null : seed();
  const want = s?.key;
  useEffect(() => { if (!live && want) { const l = seed(); if (l) hydrateTaInf(id, l); } }, [id, live, want]); // eslint-disable-line react-hooks/exhaustive-deps
  if (live) return live;
  return s ? undefined : null;
}

/** Apply a drawdown / repayment: subscribers update immediately, then the new state is persisted. */
export function updateTaInf(dealerId: string | undefined, fn: (l: Limit) => Limit) {
  const id = dealerId ?? 'anon';
  const cur = taInfStore.get()[id];
  if (!cur) return;
  const next = fn(cur);
  taInfStore.set((p) => ({ ...p, [id]: next }));
  secureStorage.set(TAINF_KEY(id), JSON.stringify(next)).catch(() => {});
}

/*
 * Working-capital application for a dealer with no TA / INF (keyed by dealer id, persisted). One
 * application at a time: once submitted, both Apply CTAs show the pending state.
 */
export const wcApplyStore = createStore<Record<string, WcApplication | null>>({});
const WC_KEY = (dealerId: string) => `firstgo.wcapply.${safeKey(dealerId)}`;
const wcHydrating = new Set<string>();
function parseApplication(raw: string | null): WcApplication | null {
  if (!raw) return null;
  try { const a = JSON.parse(raw) as WcApplication; return a && typeof a.ref === 'string' && (a.facility === 'TA' || a.facility === 'INF') ? a : null; } catch { return null; }
}
/** `undefined` while hydrating, `null` when the dealer has not applied. */
export function useWcApplication(dealerId: string | undefined): WcApplication | null | undefined {
  const all = useSyncExternalStore(wcApplyStore.subscribe, wcApplyStore.get, wcApplyStore.get);
  const id = dealerId ?? 'anon';
  const has = id in all;
  useEffect(() => {
    if (has || wcHydrating.has(id)) return;
    wcHydrating.add(id);
    const done = (a: WcApplication | null) => { wcHydrating.delete(id); wcApplyStore.set((p) => (id in p ? p : { ...p, [id]: a })); };
    secureStorage.get(WC_KEY(id)).then((raw) => done(parseApplication(raw)), () => done(null));
  }, [id, has]);
  return has ? all[id] : undefined;
}
export function saveWcApplication(dealerId: string | undefined, a: WcApplication) {
  const id = dealerId ?? 'anon';
  wcApplyStore.set((p) => ({ ...p, [id]: a }));
  secureStorage.set(WC_KEY(id), JSON.stringify(a)).catch(() => {});
}
