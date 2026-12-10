/**
 * v1.5.12-demo: where the Home "Make a delivery video" card (and the Profile "Delivery videos" row, and the voice
 * "delivery video" / "instagram video") leads. Pure (no React Native): unit-tested in Node
 * (voice/__tests__/deliveryEntry1512.test.ts).
 *
 * Order (newest first):
 *  1. the current journey's loan when it is waiting for its video (consent agreed, no video yet);
 *  2. any other delivered loan waiting for its video (pendingDeliveryVideos, newest consent first);
 *  3. the newest delivery video that is ready / posted / being made → the player (the seeded customer of every demo
 *     dealer has one: Elisha / Activa 6G for 4444, Ramesh / Splendor+ for 1111, Priya / Swift for 2222, Manoj / Ace
 *     Gold for 3333), so the card ALWAYS works with no loan done;
 *  4. any delivery file at all → its photo / creative step (the caller records a demo consent first).
 * `withDemoConsent` gives the target an active, agreed consent (first name / initial only) when it has none, so the
 * consent gate (checkGate / afterCapture) never blocks the demo.
 */
import {
  buildConsentRecord, consentActive, displayName, pendingDeliveryVideos, withConsent, type DeliveryState, type MakeVideoStep,
} from './deliveryCreatives';

export type DeliveryEntryStep = MakeVideoStep | 'player';
export interface DeliveryEntry {
  loanId: string;
  step: DeliveryEntryStep;
  /** The ready video (step 'player'). */
  creativeId?: string;
  /** Customer first name (null for a business with no person name). */
  name: string | null;
  /** The video exists (ready / posted): the card says "{name}'s delivery video is ready". */
  ready: boolean;
  /** Being made right now (rendering). */
  making: boolean;
  /** The loan has no active agreed consent yet (the caller records the demo consent before navigating). */
  needsConsent: boolean;
  title: string;
  caption: string;
}

export const DELIVERY_CARD_TITLE = 'Make a delivery video';
export const DELIVERY_CARD_CAPTION = "Post the customer's delivery to Instagram";

const firstName = (s: DeliveryState, loanId: string) => {
  const f = s.files[loanId];
  return f ? displayName(f.applicant, 'first') : null;
};

function makeEntry(s: DeliveryState, loanId: string, step: MakeVideoStep): DeliveryEntry {
  const name = firstName(s, loanId);
  return {
    loanId, step, name, ready: false, making: false, needsConsent: !consentActive(s.consents[loanId]),
    title: DELIVERY_CARD_TITLE,
    caption: name ? `${name}'s delivery · post it to Instagram` : DELIVERY_CARD_CAPTION,
  };
}

/** The entry for this dealer's delivery state (null only when the dealer has no delivery file at all). */
export function resolveDeliveryEntry(s: DeliveryState, journeyLoanId?: string): DeliveryEntry | null {
  const pending = pendingDeliveryVideos(s);
  const mine = journeyLoanId ? pending.find((p) => p.loanId === journeyLoanId) : undefined;
  const p = mine ?? pending[0];
  if (p) return makeEntry(s, p.loanId, p.step);
  // creatives are kept newest first (makeCreative prepends)
  const video = s.creatives.find((c) => c.format === 'video' && !c.filesDeleted && (c.status === 'ready' || c.status === 'posted' || c.status === 'rendering')
    && !!s.files[c.loanId] && consentActive(s.consents[c.loanId]));
  if (video) {
    const name = firstName(s, video.loanId);
    const making = video.status === 'rendering';
    return {
      loanId: video.loanId, step: 'player', creativeId: video.id, name, ready: !making, making, needsConsent: false,
      title: making ? `Making ${name ? `${name}'s` : 'the'} delivery video` : `${name ? `${name}'s` : 'The'} delivery video is ready`,
      caption: making ? 'Ready in a few seconds' : 'Watch it, then post to Instagram',
    };
  }
  const files = Object.values(s.files);
  if (!files.length) return null;
  const pick = (journeyLoanId && s.files[journeyLoanId]) || files.sort((a, b) => b.loanId.localeCompare(a.loanId))[0]!;
  return makeEntry(s, pick.loanId, pick.photo ? 'creative' : 'photo');
}

/** The loan's consent made active and agreed for the demo (first name / initial only). Unchanged when already active. */
export function withDemoConsent(s: DeliveryState, loanId: string, at: string): DeliveryState {
  if (consentActive(s.consents[loanId])) return s;
  return withConsent(s, buildConsentRecord({ loanId, otpTxnId: `DEMO-${loanId}`, agreed: true, fullName: false, dealerId: s.dealer.dealerId, at }));
}

/** Route + params for an entry (the screens are DeliveryPhoto / DeliveryCreative / VideoPlayer). */
export function deliveryEntryRoute(e: DeliveryEntry, now: number): { route: 'DeliveryPhoto' | 'DeliveryCreative' | 'VideoPlayer'; params: Record<string, unknown> } {
  if (e.step === 'player') return { route: 'VideoPlayer', params: { id: e.creativeId, at: now } };
  if (e.step === 'creative') return { route: 'DeliveryCreative', params: { loanId: e.loanId } };
  return { route: 'DeliveryPhoto', params: { loanId: e.loanId } };
}

/* ---------------- v1.5.13: the video flow is separate from loan onboarding ---------------- */

/**
 * The loan onboarding journey's routes (scan / search → offer → Vehicle & EMI → KYC → mandate → e-sign → Docs →
 * Disbursal). v1.5.13 (Gaurav: "let the make video functionality not come in loan on-boarding flow let it be separate
 * from loan onboarding"), demo and full app: no screen here opens the delivery video flow, no voice phrase said on one of
 * them opens it, and Back / Close from the video flow never lands on one of them.
 */
export const LOAN_JOURNEY_ROUTES: readonly string[] = [
  'ScanQr', 'SearchMobile', 'Offer', 'OfferReveal', 'Asset', 'FaceKyc', 'Mandate', 'Esign', 'Docs', 'Disbursal',
  // v1.5.14: the Docs step's own live "Asset delivery photo" camera (photo only, back to Docs).
  'DocPhoto',
];
/** The delivery video flow's own screens. */
export const DELIVERY_VIDEO_ROUTES: readonly string[] = ['DeliveryPhoto', 'DeliveryCreative', 'VideoPlayer'];
export const isLoanJourneyRoute = (route: string | undefined): boolean => !!route && LOAN_JOURNEY_ROUTES.includes(route);

/**
 * Back / Close (and DeliveryPhoto's "Use photo" without consent) from a delivery video screen, given the stack's route
 * names bottom → top (the current screen last): `back` when the screen below is outside the loan journey (Home, Profile,
 * My creatives, another video screen), else `Home` (navigate('Home') pops to the root Home). Never a loan step.
 */
export function deliveryExit(stack: readonly string[]): 'back' | 'Home' {
  const below = stack.length >= 2 ? stack[stack.length - 2] : undefined;
  return below && !isLoanJourneyRoute(below) ? 'back' : 'Home';
}
