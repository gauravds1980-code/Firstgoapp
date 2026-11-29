/**
 * v1.5.0 Feature 7 — per-dealer festive state: creatives the dealer made (seeded from services/festive), the
 * Ready-for-{festival} suggestion states (Suggested → Customised → Finalised → Shared / Downloaded, Dismiss, Snooze) and
 * the "I am posting this as my dealership" acknowledgement (per template version, with a timestamp). In memory for this
 * demo build (mock data); keyed by dealer id so logins never mix.
 */
import { useSyncExternalStore } from 'react';
import { canMove, seedCreatives, SNOOZE_DAYS, type FestiveCreative, type SuggestionState, type SuggestionStatus } from '../services/festive';

export interface FestiveLocal {
  creatives: FestiveCreative[];
  suggestions: Record<string, SuggestionState>;
  /** templateId → ISO time the dealer ticked the posting acknowledgement. */
  ack: Record<string, string>;
}

let value: Record<string, FestiveLocal> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };

/** Seed on first read: the mock history for this login. */
export function getFestive(dealerId: string, mobile: string | undefined): FestiveLocal {
  const cur = value[dealerId];
  if (cur) return cur;
  const seeded: FestiveLocal = { creatives: seedCreatives(mobile), suggestions: {}, ack: {} };
  value = { ...value, [dealerId]: seeded };
  return seeded;
}
function update(dealerId: string, mobile: string | undefined, fn: (s: FestiveLocal) => FestiveLocal) {
  value = { ...value, [dealerId]: fn(getFestive(dealerId, mobile)) };
  emit();
}

export function useFestive(dealerId: string, mobile: string | undefined): FestiveLocal {
  const get = () => getFestive(dealerId, mobile);
  return useSyncExternalStore(subscribe, get, get);
}

export function addCreative(dealerId: string, mobile: string | undefined, c: FestiveCreative) {
  update(dealerId, mobile, (s) => ({ ...s, creatives: [c, ...s.creatives.filter((x) => x.id !== c.id)] }));
}
export function patchCreative(dealerId: string, mobile: string | undefined, id: string, patch: Partial<FestiveCreative>) {
  update(dealerId, mobile, (s) => ({ ...s, creatives: s.creatives.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
}
/** Move a festival's suggestion if the transition is allowed (no-op otherwise). */
export function moveSuggestion(dealerId: string, mobile: string | undefined, festivalId: string, to: SuggestionStatus) {
  update(dealerId, mobile, (s) => {
    const from = s.suggestions[festivalId]?.status ?? 'suggested';
    if (from === to || !canMove(from, to)) return s;
    return { ...s, suggestions: { ...s.suggestions, [festivalId]: { status: to } } };
  });
}
/** Snooze 3 days: delays the next allowed nudge only; the Ready row stays. */
export function snoozeSuggestion(dealerId: string, mobile: string | undefined, festivalId: string, now: Date) {
  update(dealerId, mobile, (s) => {
    const cur = s.suggestions[festivalId] ?? { status: 'suggested' as const };
    return { ...s, suggestions: { ...s.suggestions, [festivalId]: { ...cur, snoozedUntil: new Date(now.getTime() + SNOOZE_DAYS * 86_400_000).toISOString() } } };
  });
}
export function recordAck(dealerId: string, mobile: string | undefined, templateId: string, now: Date) {
  update(dealerId, mobile, (s) => ({ ...s, ack: { ...s.ack, [templateId]: now.toISOString() } }));
}

/* ---------------- Demo clock (dev UI only) ---------------- */

/**
 * The festive screens read "now" from here. `null` = the real clock. The dev-only "Demo date" control can pin it to
 * the spec's scenarios (14 Aug 2027, 8:00 AM IST: Ready for Ganpati) so unlock, Ready rows and nudges can be shown.
 */
let demoAt: string | null = null;
const clockSubs = new Set<() => void>();
export function setFestiveDemoAt(iso: string | null) { demoAt = iso; clockSubs.forEach((s) => s()); }
export const festiveNow = (): Date => (demoAt ? new Date(demoAt) : new Date());
export function useFestiveDemoAt(): string | null {
  return useSyncExternalStore((fn) => { clockSubs.add(fn); return () => { clockSubs.delete(fn); }; }, () => demoAt, () => demoAt);
}
