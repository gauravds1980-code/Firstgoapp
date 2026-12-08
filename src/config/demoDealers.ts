/**
 * v1.5.7-demo — "Product can only be either new CV, new cars and new TW per dealer" (Gaurav, senior-management demo).
 *
 * Three demo dealers, each originating EXACTLY ONE product (new vehicles only). The dealer login screen offers them as
 * three "Demo dealer" shortcuts that fill the dealer's mobile; the normal OTP (123456) then signs in as that dealer.
 * Log out (More) → pick another dealer. The numbers below are the same endings the mock dealer master always used
 * (1111 / 2222 / 3333), so every per-dealer mock (payout statement, cases, status answers, delivery videos) lines up.
 *
 * Pure (no React Native): unit-tested in Node (voice/__tests__/demoDealers.test.ts). Every helper takes the demo flag
 * as its last parameter (default DEMO_MODE); with the flag off nothing here applies and the full-app dealer master
 * (services/dealer.ts mockDealerProfile) is used unchanged.
 */
import { DEMO_MODE } from './phases';
import type { DealerProduct, ProductId } from './products';

export type DemoDealerKey = 'tw' | 'car' | 'cv';

export interface DemoDealer {
  key: DemoDealerKey;
  /** Demo login number (any 10-digit dealer mobile ending in `suffix` signs in as this dealer). */
  mobile: string;
  suffix: '1111' | '2222' | '3333';
  /** Login shortcut label. */
  chip: string;
  /** The ONE product this dealer originates. */
  product: ProductId;
  dealerProduct: DealerProduct;
  /** Dealer master segment (new only). */
  segment: 'NEW_TW' | 'NEW_CAR' | 'NEW_CV';
  /** Home hero title and voice copy: "New two-wheeler loan". */
  loanTitle: string;
  /** "two-wheeler" — for "Shree Auto Mall deals in new two-wheeler loans only." */
  productNoun: string;
  /** What the customer drives home (delivery copy): "two-wheeler" / "car" / "commercial vehicle". */
  vehicleNoun: string;
  dealerId: string;
  name: string;
  branch: string;
  type: 'dealer' | 'multiBrand';
  oem?: string;
  /** Delivery-video dealer master: brands the dealer may show, phone, branches, Instagram (mock connect / publish). */
  delivery: { authorisedBrands: string[]; phones: string[]; branches: string[]; instagramHandle: string };
}

export const DEMO_DEALERS: readonly DemoDealer[] = [
  {
    key: 'tw', mobile: '9876501111', suffix: '1111', chip: 'Two-wheeler dealer',
    product: 'twoWheeler', dealerProduct: 'newTw', segment: 'NEW_TW',
    loanTitle: 'New two-wheeler loan', productNoun: 'two-wheeler', vehicleNoun: 'two-wheeler',
    dealerId: 'DLR-PUN-0918', name: 'Shree Auto Mall', branch: 'Baner, Pune', type: 'multiBrand',
    delivery: { authorisedBrands: ['Hero MotoCorp', 'Honda', 'TVS', 'Bajaj', 'Royal Enfield', 'Ather'], phones: ['020 4567 8900'], branches: ['Baner', 'Wakad'], instagramHandle: 'shreeautomall.pune' },
  },
  {
    key: 'car', mobile: '9876502222', suffix: '2222', chip: 'Car dealer',
    product: 'car', dealerProduct: 'newCar', segment: 'NEW_CAR',
    loanTitle: 'New car loan', productNoun: 'car', vehicleNoun: 'car',
    dealerId: 'DLR-PUN-2214', name: 'Sai Motors', branch: 'Kothrud, Pune', type: 'dealer', oem: 'Maruti Suzuki',
    delivery: { authorisedBrands: ['Maruti Suzuki'], phones: ['020 2545 2214'], branches: ['Kothrud'], instagramHandle: 'saimotors.kothrud' },
  },
  {
    key: 'cv', mobile: '9876503333', suffix: '3333', chip: 'CV dealer',
    product: 'cv', dealerProduct: 'newCv', segment: 'NEW_CV',
    loanTitle: 'New commercial vehicle loan', productNoun: 'commercial vehicle', vehicleNoun: 'commercial vehicle',
    dealerId: 'DLR-PUN-3307', name: 'Deccan Commercial Vehicles', branch: 'Chakan, Pune', type: 'dealer', oem: 'Tata Motors',
    delivery: { authorisedBrands: ['Tata Motors'], phones: ['02135 661 200'], branches: ['Chakan'], instagramHandle: 'deccancv.chakan' },
  },
];

/** The demo dealer a login mobile signs in as (by its last 4 digits), or null (not a demo dealer / flag off). */
export function demoDealerFor(mobile: string | null | undefined, demo: boolean = DEMO_MODE): DemoDealer | null {
  if (!demo || !mobile) return null;
  return DEMO_DEALERS.find((d) => mobile.endsWith(d.suffix)) ?? null;
}

/**
 * Dealer master row for a demo dealer: one product line, one (new) segment, no TA / INF facility yet, so the 5th Home
 * tile is "Get working capital" (compare Trade Advance vs INF and apply; the module names no vehicle, so it fits all three).
 */
export function demoDealerProfile(d: DemoDealer) {
  return {
    type: d.type, ...(d.oem ? { oem: d.oem } : {}), products: [d.dealerProduct], branch: d.branch, stateCode: 'MH',
    hasTaInf: false, facilityType: null, segments: [d.segment],
  } as const;
}

/* ---------------- Voice: the dealer's one product ---------------- */

/** Intents that start a loan (the only ones a product applies to; "car loan status" is a status question, not a loan). */
export const LOAN_START_INTENTS: readonly string[] = ['NEW_TWO_WHEELER_LOAN', 'NEW_CAR_LOAN', 'NEW_CONSUMER_DURABLE_LOAN', 'START_NEW_LOAN',
  'START_MOBILE_JOURNEY', 'START_QR_JOURNEY', 'SEARCH_MOBILE_NUMBER', 'SEARCH_CUSTOMER'];

/** Product a spoken loan-start command asks for, if it names one (intent, vehicle category slot or the words). */
export function spokenProductOf(cmd: { intent?: string; transcript?: string; slots?: { vehicleCategory?: unknown } | null }): ProductId | 'other' | null {
  if (!cmd.intent || !LOAN_START_INTENTS.includes(cmd.intent)) return null;
  const cat = typeof cmd.slots?.vehicleCategory === 'string' ? cmd.slots.vehicleCategory : undefined;
  if (cmd.intent === 'NEW_TWO_WHEELER_LOAN' || cat === 'TWO_WHEELER') return 'twoWheeler';
  if (cmd.intent === 'NEW_CAR_LOAN' || cat === 'CAR') return 'car';
  if (cmd.intent === 'NEW_CONSUMER_DURABLE_LOAN' || cat === 'CONSUMER_DURABLE') return 'other';
  const t = (cmd.transcript ?? '').toLowerCase();
  if (/commercial vehicle|\btruck\b|\bpick ?up\b|\btempo\b|\blcv\b|\bcv\b/.test(t)) return 'cv';
  if (/two[ -]?wheeler|\bbike\b|scooter|scooty|motorcycle/.test(t)) return 'twoWheeler';
  if (/\bcar\b|four[ -]?wheeler/.test(t)) return 'car';
  if (/used|second[ -]?hand|old vehicle|purani/.test(t)) return 'other';
  return null;
}

/** "Sai Motors deals in new car loans only." */
export const demoOnlyProductReply = (d: DemoDealer) => `${d.name} deals in new ${d.productNoun} loans only.`;

/**
 * Demo product guard for a voice command: a loan for another product (or a used vehicle / consumer durable) is answered
 * "<Dealer> deals in new <product> loans only." and never navigates; the dealer's own product (or no product named)
 * goes through. Null = let it through. Off when the flag is off or no demo dealer is signed in.
 */
export function demoProductReply(cmd: Parameters<typeof spokenProductOf>[0], d: DemoDealer | null, demo: boolean = DEMO_MODE): string | null {
  if (!demo || !d) return null;
  const p = spokenProductOf(cmd);
  return p && p !== d.product ? demoOnlyProductReply(d) : null;
}

/** Signed-in demo dealer, for the voice layer (set by RootNavigator from the session; null when signed out). */
let current: DemoDealer | null = null;
export const demoSession = {
  set(mobile: string | null | undefined) { current = demoDealerFor(mobile); },
  get dealer() { return current; },
};
