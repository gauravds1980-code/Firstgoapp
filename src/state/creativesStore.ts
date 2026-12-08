/**
 * v1.5.0 Feature 4 — in-app state for creatives (mock server stand-in, in memory for the session): creatives made in the
 * app (on top of the per-login seed), status overrides (posted), the append-only video ledger, the dealer's
 * acknowledgements per template version, the Instagram link state and the demo "no dealer name" switch.
 */
import { useMemo, useSyncExternalStore } from 'react';
import {
  creativeDealerFor, isoDay, ledgerRow, seedCreativesFor, type Creative, type CreativeDealer, type IgState, type LedgerEvent, type LedgerRow,
} from '../services/creatives';
import { demoDealerFor } from '../config/demoDealers';

interface DealerCreativesState {
  made: Creative[]; patches: Record<string, Partial<Creative>>; ledger: LedgerRow[]; acks: Record<string, string>; ig?: IgState;
}
type All = Record<string, DealerCreativesState>;
const EMPTY: DealerCreativesState = { made: [], patches: {}, ledger: [], acks: {} };

let value: All = {}; let noName = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
const update = (dealerId: string, fn: (s: DealerCreativesState) => DealerCreativesState) => { value = { ...value, [dealerId]: fn(value[dealerId] ?? EMPTY) }; emit(); };

export const todayIso = (): string => isoDay(new Date());

export function useCreativesState(dealerId: string): DealerCreativesState {
  return useSyncExternalStore(subscribe, () => value[dealerId] ?? EMPTY);
}
/** The demo test switch: a profile with no dealer name (mandatory-name rule). */
export function useDemoNoName(): boolean { return useSyncExternalStore(subscribe, () => noName); }
export function setDemoNoName(v: boolean) { noName = v; emit(); }

/** The creative profile for the signed-in dealer, with the Instagram state as changed in the app. */
export function useCreativeDealer(mobile: string | undefined, dealerId: string): CreativeDealer {
  const st = useCreativesState(dealerId);
  const nn = useDemoNoName();
  return useMemo(() => {
    const base = creativeDealerFor(mobile, { noName: nn });
    // v1.5.7-demo: the demo dealer's own name / place and its (simulated) connected Instagram for the publish sheet.
    const demo = demoDealerFor(mobile);
    const d = demo ? { ...base, name: nn ? null : demo.name, place: demo.branch, instagram: { state: 'connected' as const, handle: demo.delivery.instagramHandle, renewsOn: '2027-01-20' } } : base;
    return st.ig ? { ...d, instagram: { ...d.instagram, state: st.ig, handle: st.ig === 'none' ? undefined : d.instagram.handle ?? 'dealership' } } : d;
  }, [mobile, nn, st.ig]);
}
/** Seed + made (newest first) with patches applied. */
export function useCreatives(mobile: string | undefined, dealerId: string): Creative[] {
  const st = useCreativesState(dealerId);
  return useMemo(() => {
    const today = todayIso();
    return [...st.made, ...seedCreativesFor(mobile, today)].map((c) => (st.patches[c.id] ? { ...c, ...st.patches[c.id] } : c));
  }, [mobile, st.made, st.patches]);
}
export function addCreatives(dealerId: string, list: Creative[]) {
  update(dealerId, (s) => ({ ...s, made: [...list.filter((c) => !s.made.some((m) => m.id === c.id)), ...s.made] }));
}
export function patchCreative(dealerId: string, id: string, p: Partial<Creative>) {
  update(dealerId, (s) => ({ ...s, patches: { ...s.patches, [id]: { ...s.patches[id], ...p } } }));
}
/** Every Post, Share and Download writes a row (who, when, which creative, which acknowledgement). */
export function logLedger(dealerId: string, videoId: string, event: LedgerEvent, consentId: string | null, detail?: string) {
  update(dealerId, (s) => ({ ...s, ledger: [...s.ledger, ledgerRow(videoId, event, dealerId, consentId, new Date(), detail)] }));
}
export function recordAck(dealerId: string, id: string) { update(dealerId, (s) => ({ ...s, acks: { ...s.acks, [id]: new Date().toISOString() } })); }
export function setIgState(dealerId: string, ig: IgState) { update(dealerId, (s) => ({ ...s, ig })); }
/** Mock render queue: the job finishes in the background (the dealer can leave), then the creatives turn Ready. */
const listeners = new Set<(ids: string[]) => void>();
export function onRenderDone(fn: (ids: string[]) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function startRender(dealerId: string, list: Creative[], ms = 2600) {
  addCreatives(dealerId, list.map((c) => ({ ...c, status: 'rendering' as const })));
  setTimeout(() => {
    list.forEach((c) => { patchCreative(dealerId, c.id, { status: 'ready' }); logLedger(dealerId, c.id, 'rendered', null); });
    listeners.forEach((l) => l(list.map((c) => c.id)));
  }, ms);
}
export const findJob = (dealerId: string, jobId: string): Creative[] => (value[dealerId]?.made ?? []).filter((c) => c.jobId === jobId);
