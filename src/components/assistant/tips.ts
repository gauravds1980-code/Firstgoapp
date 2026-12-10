import { FEATURES } from '../../config/phases';
import { DEMO_HIDE_SCAN_QR } from '../../config/demo';
import { useEffect } from 'react';
import { useRoute } from '@react-navigation/native';
import type { AssistantContext } from '../../navigation/types';

/** Route name → assistant context (drives Zippy's tip and the sheet's suggestions). */
export const ROUTE_CONTEXT: Record<string, AssistantContext> = {
  DealerLogin: 'login', DealerOtp: 'login', Home: 'home', Profile: 'profile', HelpSupport: 'profile', PrivacyTerms: 'profile', ComingSoon: 'profile', QuickList: 'home', ScanQr: 'scan', SearchMobile: 'search',
  Offer: 'offer', OfferReveal: 'offer', Asset: 'asset', FaceKyc: 'kyc', Mandate: 'mandate', Esign: 'esign', Docs: 'docs', DocPhoto: 'docs', Disbursal: 'disbursal',
  Payouts: 'payouts', Portfolio: 'portfolio', Cases: 'cases', RcPendency: 'rc', TaInf: 'tainf', Help: 'help', MoneyInFlight: 'money', Alerts: 'alerts', AlertSettings: 'alerts',
  OfferVideo: 'creatives', MyCreatives: 'creatives', VideoPlayer: 'creatives', DealerBranding: 'creatives', DeliveryCreative: 'creatives', DeliveryPhoto: 'creatives', // v1.5.13: the video flow is not the loan's Docs step
  UpgradeLeads: 'leads',
  FestiveVideos: 'creatives', FestiveCustomise: 'creatives', FestivePlayer: 'creatives',
};

/** One short tip per screen — upbeat and confident, still dealer-floor professional. */
export const TIPS: Record<AssistantContext, string> = {
  login: "Your registered dealer mobile is the key. I'll hold the door.",
  home: DEMO_HIDE_SCAN_QR ? 'Ready when you are. Search by mobile starts a new loan in seconds.' : 'Ready when you are. Scan QR below is the express lane to a new loan.',
  profile: 'Your dealership, at a glance. Changes go through your RM.',
  scan: '15–20 cm away, screen brightness up. QR codes love a well-lit stage.',
  search: "Customer reads out the OTP; six digits in and I'll verify it on the spot.",
  offer: "Pre-approved and ready. That's the ceiling — no haggling with this number.",
  asset: 'Slide the amount and the EMI follows. Under ₹15,000 keeps UPI AutoPay happy. Charges sit at the bottom.',
  kyc: 'Glasses and cap off, good light, eye level. Face in the oval, one blink — the camera does the rest.',
  mandate: 'Customer scans the AutoPay QR and enters their UPI PIN. That one approval and we roll on to e-sign.',
  esign: 'The KFS is on their phone with the agreement. Once they consent, six digits and it signs itself.',
  docs: 'Three uploads stand between you and disbursal. Invoice first?',
  disbursal: "Money's on its way. Share the RC once registration's done — I'll remind you.",
  payouts: "Your commission statement: expected vs paid for every file. Tap a line for details, or say \"short payment kahan hai\".",
  portfolio: 'Green is good. Tap a DPD bucket to see who needs a friendly nudge.',
  cases: 'Flip the date range up top to compare months side by side.',
  rc: "Snap the RC and I'll read the number. Tick a few to share them in one go.",
  tainf: 'Keep an eye on the bar: past 80% utilised, it turns red.',
  help: 'Pick any how-to. Most are under 20 seconds, and they play offline.',
  money: 'Red means overdue. Tap a file to see what is holding the money, and fix it if it is yours.',
  alerts: 'A dot means unread. Tap an alert to open the file or the invoice behind it.',
  // 29 Nov 2026: with Offer creatives switched off (config/phases.ts FEATURES) the list holds delivery videos only.
  creatives: FEATURES.creatives
    ? 'Your name, brand mark and the bank text are added for you. Pick the vehicles and the offer, then check the words.'
    : 'Your name and the bank text are added for you. A delivery video needs the customer\'s consent before you post it.',
  leads: 'Green means consent is on file. For the rest, send a consent request and IDFC asks the customer.',
};

/**
 * Screen-level override for Zippy's tip, keyed by route (e.g. a waived step shouldn't say "remove glasses").
 * `''` = stay quiet on this screen (auto-advancing animations); `null` = use the default tip.
 */
const overrides = new Map<string, string | null>();
export function getTipOverride(route: string) { return overrides.get(route) ?? null; }

/** Call at the top of a screen; cleared on unmount. */
export function useZippyTip(text: string | null) {
  const route = useRoute().name;
  overrides.set(route, text); // synchronous so the bubble's route-change timer sees it
  useEffect(() => () => { overrides.delete(route); }, [route]);
}
