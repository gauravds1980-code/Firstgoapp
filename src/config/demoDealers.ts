/**
 * v1.5.7-demo — "Product can only be either new CV, new cars and new TW per dealer" (Gaurav, senior-management demo).
 * v1.5.8-demo — a 4th dealer: "Demo Honda Dealer" (ends 4444), Honda two-wheelers only, delivery video = the exact Elisha video.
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

export type DemoDealerKey = 'tw' | 'car' | 'cv' | 'honda';

/**
 * v1.5.8-demo: identity of the 4th demo dealer (Honda two-wheelers only, the dealer of Elisha's Honda Activa delivery
 * video). placeholder — the Elisha video shows no dealer name; swap here when the real dealer name is known.
 * CLEARLY FICTIONAL: name, branch, dealer id, Instagram handle and phone are placeholders, not a real business.
 * Every Honda-dealer surface (login tile, Home, profile, delivery video, Instagram sheet, voice) reads these fields.
 */
export const HONDA_DEMO_DEALER_IDENTITY = {
  name: 'Demo Honda Dealer',
  branch: 'Bengaluru',
  /** Fictional dealer code (DLR-<city>-<n> style). */
  dealerId: 'DLR-BLR-0000',
  /** Fictional Instagram handle (posting is simulated in the demo; no call to Meta). */
  instagramHandle: 'demohondadealer.blr',
  /** Fictional phone (shown nowhere on the video: the Elisha video is pre-rendered and carries no dealer block). */
  phone: '080 0000 0000',
} as const;
/** "Demo Honda Dealer · Bengaluru" (one-line labels). */
export const HONDA_DEMO_DEALER_LABEL = `${HONDA_DEMO_DEALER_IDENTITY.name} · ${HONDA_DEMO_DEALER_IDENTITY.branch}`;
/** "Demo Honda Dealer, Bengaluru" (sentences). */
export const HONDA_DEMO_DEALER_SENTENCE = `${HONDA_DEMO_DEALER_IDENTITY.name}, ${HONDA_DEMO_DEALER_IDENTITY.branch}`;

export interface DemoDealer {
  key: DemoDealerKey;
  /** Demo login number (any 10-digit dealer mobile ending in `suffix` signs in as this dealer). */
  mobile: string;
  suffix: '1111' | '2222' | '3333' | '4444';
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
  /** RTO state of the dealership (default MH: the Pune dealers). v1.5.8: the Honda dealer is in Bengaluru (KA). */
  stateCode?: string;
  /**
   * Delivery-video dealer master: brands the dealer may show, phone, branches, Instagram (mock connect / publish).
   * v1.5.8 `video`: a fixed pre-rendered delivery video for every delivery of this dealer ('elisha' = the exact Elisha
   * Honda Activa video, services/elishaVideo.ts), instead of a composed template.
   */
  delivery: { authorisedBrands: string[]; phones: string[]; branches: string[]; instagramHandle: string; video?: 'elisha' };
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
  {
    // v1.5.8-demo: Honda two-wheelers only; its delivery video is the exact Elisha Honda Activa video (as-is).
    key: 'honda', mobile: '9876504444', suffix: '4444', chip: 'Honda two-wheeler dealer',
    product: 'twoWheeler', dealerProduct: 'newTw', segment: 'NEW_TW',
    loanTitle: 'New two-wheeler loan', productNoun: 'two-wheeler', vehicleNoun: 'two-wheeler',
    dealerId: HONDA_DEMO_DEALER_IDENTITY.dealerId, name: HONDA_DEMO_DEALER_IDENTITY.name, branch: HONDA_DEMO_DEALER_IDENTITY.branch,
    type: 'dealer', oem: 'Honda', stateCode: 'KA',
    delivery: { authorisedBrands: ['Honda'], phones: [HONDA_DEMO_DEALER_IDENTITY.phone], branches: [HONDA_DEMO_DEALER_IDENTITY.branch],
      instagramHandle: HONDA_DEMO_DEALER_IDENTITY.instagramHandle, video: 'elisha' },
  },
];

/**
 * v1.5.8-demo: the journey's customer for a demo dealer (offer, e-KYC). The Honda dealer's disbursed demo case is
 * Elisha (Bengaluru), the customer of the Elisha video; the other demo dealers keep the app's mock customer.
 */
export interface DemoCustomer { name: string; addressLine: string; gender?: 'M' | 'F'; dob?: string }
export function demoCustomerFor(d: DemoDealer | null | undefined): DemoCustomer | null {
  return d?.key === 'honda' ? { name: 'Elisha', addressLine: 'Koramangala, Bengaluru 560034' } : null;
}

/**
 * v1.5.9-demo: the customer behind each demo dealer's demo QR ("Use demo QR" on the scanner, or any scanned QR in the
 * demo build). Each one is the dealer's own existing delivery customer (services/deliveryCreatives.ts
 * seedDemoDeliveryState): Honda → Elisha (Honda Activa 6G, the Elisha video), 1111 → Ramesh Kulkarni (two-wheeler),
 * 2222 → Priya Deshmukh (Maruti car), 3333 → Manoj Verma (Tata CV). `vehicle` is the dealer's default (first) vehicle
 * on the asset step, which the QR journey opens with. The product is always the dealer's one product. Pure data.
 */
export interface DemoQrCustomer extends DemoCustomer { dealer: DemoDealerKey; product: ProductId; vehicle: string }
const DEMO_QR_CUSTOMERS: Readonly<Record<DemoDealerKey, Omit<DemoQrCustomer, 'dealer' | 'product'>>> = {
  honda: { name: 'Elisha', addressLine: 'Koramangala, Bengaluru 560034', vehicle: 'Honda Activa 6G DLX', gender: 'F', dob: '14-08-1996' },
  tw: { name: 'Ramesh Kulkarni', addressLine: 'Baner, Pune 411045', vehicle: 'Hero MotoCorp Splendor+ XTEC 2.0', gender: 'M', dob: '02-03-1988' },
  car: { name: 'Priya Deshmukh', addressLine: 'Kothrud, Pune 411038', vehicle: 'Maruti Suzuki Swift VXi', gender: 'F', dob: '21-11-1990' },
  cv: { name: 'Manoj Verma', addressLine: 'Chakan, Pune 410501', vehicle: 'Tata Motors Ace Gold Petrol CX', gender: 'M', dob: '09-06-1985' },
};
export function demoQrCustomerFor(d: DemoDealer | null | undefined): DemoQrCustomer | null {
  return d ? { ...DEMO_QR_CUSTOMERS[d.key], dealer: d.key, product: d.product } : null;
}

/** The demo dealer a login mobile signs in as (by its last 4 digits), or null (not a demo dealer / flag off). */
export function demoDealerFor(mobile: string | null | undefined, demo: boolean = DEMO_MODE): DemoDealer | null {
  if (!demo || !mobile) return null;
  return DEMO_DEALERS.find((d) => mobile.endsWith(d.suffix)) ?? null;
}

/** v1.5.8-demo: is this login the Honda demo dealer (ends 4444, demo build only)? Shared mocks that default to the Hero
 * dealer for an unknown login resolve to Honda-only data (or nothing) for it. */
export const isHondaDemoMobile = (mobile: string | null | undefined, demo: boolean = DEMO_MODE): boolean => demoDealerFor(mobile, demo)?.key === 'honda';

/**
 * Dealer master row for a demo dealer: one product line, one (new) segment, no TA / INF facility yet, so the 5th Home
 * tile is "Get working capital" (compare Trade Advance vs INF and apply; the module names no vehicle, so it fits all four).
 */
export function demoDealerProfile(d: DemoDealer) {
  return {
    type: d.type, ...(d.oem ? { oem: d.oem } : {}), products: [d.dealerProduct], branch: d.branch, stateCode: d.stateCode ?? 'MH',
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
/** v1.5.9-demo: the customer of the journey started by the demo QR (null after a Search-by-mobile offer). */
let qrCustomer: DemoQrCustomer | null = null;
export const demoSession = {
  set(mobile: string | null | undefined) { current = demoDealerFor(mobile); qrCustomer = null; },
  get dealer() { return current; },
  /** e-KYC / face KYC read this so a QR journey's KYC shows the QR customer; Search by mobile clears it (unchanged). */
  setQrCustomer(c: DemoQrCustomer | null) { qrCustomer = c; },
  get qrCustomer() { return qrCustomer; },
};

/** The customer the current demo journey's e-KYC returns: the QR customer after a demo QR, else v1.5.8's (Honda: Elisha). */
export const demoJourneyCustomer = (): DemoCustomer | null => demoSession.qrCustomer ?? demoCustomerFor(demoSession.dealer);
