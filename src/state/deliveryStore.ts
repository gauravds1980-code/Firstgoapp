/**
 * v1.5.0 Feature 12: delivery creatives state per dealer (mock "server": consent records, loan-file photos, creatives,
 * ledger). In memory for the demo, seeded per login from services/deliveryCreatives.ts. Kept apart from stores.ts so
 * the feature merges cleanly with the other feature branches.
 */
import { useSyncExternalStore } from 'react';
import type { DealerSession } from '../services/auth';
import { demoDealerFor } from '../config/demoDealers';
import { demoDeliveryEntry, demoTreatsQrAsConsented } from '../config/demo';
import { withDemoConsent } from '../services/deliveryEntry';
import {
  buildConsentRecord, finishRender, isoIst, makeCreative, qrDeliveryState, seedDemoDeliveryState, seedDeliveryState, withConsent, withdrawConsent,
  type CreativeFormat, type DeliveryCreative, type DeliverySlots, type DeliveryState, type NameLevel,
} from '../services/deliveryCreatives';

/** Simulated class C render time on the box (demo). */
export const RENDER_MS = 2500;

let states: Record<string, DeliveryState> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };

type SessionLike = Pick<DealerSession, 'dealerId' | 'mobile' | 'name'> | null | undefined;

export function getDelivery(session: SessionLike): DeliveryState {
  const id = session?.dealerId ?? 'anon';
  let s = states[id];
  if (!s) {
    // v1.5.7-demo: a one-product demo dealer gets its own delivery data (no other product, new vehicles only).
    const demo = demoDealerFor(session?.mobile);
    s = demo ? seedDemoDeliveryState(demo, session?.name) : seedDeliveryState(session?.mobile ?? '', session?.name);
    states = { ...states, [id]: s };
  }
  return s;
}

export function updateDelivery(session: SessionLike, fn: (s: DeliveryState) => DeliveryState): DeliveryState {
  const id = session?.dealerId ?? 'anon';
  const next = fn(getDelivery(session));
  states = { ...states, [id]: next };
  emit();
  return next;
}

export function useDelivery(session: SessionLike): DeliveryState {
  return useSyncExternalStore(subscribe, () => getDelivery(session), () => getDelivery(session));
}

export const nowIso = () => isoIst(Date.now());

/** Called once the customer OTP verifies (SearchMobile): the choice is recorded with the loan id the call returned. */
export function recordDeliveryConsent(session: SessionLike, a: { loanId: string; otpTxnId: string; agreed: boolean; fullName: boolean }) {
  updateDelivery(session, (s) => withConsent(s, buildConsentRecord({ ...a, dealerId: s.dealer.dealerId, at: nowIso() })));
}

/** Make video / Make banner: gate, then a simulated render that turns Ready after RENDER_MS. */
export function startCreative(session: SessionLike, a: { loanId: string; format: CreativeFormat; nameLevel: NameLevel; slots: DeliverySlots }) {
  let out: ReturnType<typeof makeCreative> | undefined;
  updateDelivery(session, (s) => { out = makeCreative(s, { ...a, at: nowIso() }); return out.state; });
  const r = out!;
  if (r.gate.ok) setTimeout(() => updateDelivery(session, (s) => finishRender(s, r.creative.id, nowIso())), RENDER_MS);
  return r;
}

/**
 * A QR-started journey never passes the OTP screen: no consent record, so its delivery starts Blocked (spec (b), (i)).
 * v1.5.9-demo: in the demo build (delivery shown) the demo QR customer is treated as having agreed (first name /
 * initial only). v1.5.13: no screen of the loan journey reads it any more (Disbursal has no video CTA); it is only data
 * the separate video doors (Home card / Profile row / voice) may pick up later. Full app: unchanged.
 */
export function startQrDelivery(session: SessionLike, loanId: string, consented: boolean = demoTreatsQrAsConsented()) {
  updateDelivery(session, (s) => qrDeliveryState(s, loanId, consented, nowIso()));
}

/**
 * v1.5.12-demo: give the delivery entry's loan (Home card, Profile row, voice; v1.5.13: not Disbursal) an active, agreed consent so
 * the consent gate never blocks the demo. No-op in the full app (gate off) or when the loan already has one.
 */
export function ensureDemoDeliveryConsent(session: SessionLike, loanId: string, on: boolean = demoDeliveryEntry().ensureConsent) {
  if (!on) return;
  const s = getDelivery(session);
  if (withDemoConsent(s, loanId, nowIso()) === s) return;
  updateDelivery(session, (x) => withDemoConsent(x, loanId, nowIso()));
}

export function withdrawDeliveryConsent(session: SessionLike, loanId: string) {
  updateDelivery(session, (s) => withdrawConsent(s, loanId, nowIso()));
}

export const creativeById = (s: DeliveryState, id: string | undefined): DeliveryCreative | undefined => s.creatives.find((c) => c.id === id);

/** Test / sign-out helper. */
export function resetDeliveryStates() { states = {}; emit(); }
