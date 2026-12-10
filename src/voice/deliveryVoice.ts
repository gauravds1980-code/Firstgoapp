/**
 * v1.5.0 Feature 12 — delivery creatives by voice (spec 12-delivery-videos.md (f)). Pure (no React Native): unit-tested
 * in Node (voice/__tests__/deliveryVoice.test.ts). Decided on the phone (useVoiceCommand.handleText), like alerts.
 *
 *   "consent sunao"                         → (v1.5.13: no consent box at the loan OTP step any more → never acts)
 *   "photo lo" / "delivery photo lo"        → DeliveryPhoto: take the shot, only while the delivery camera is open
 *                                             (v1.5.13: never opens the video camera from Docs or any other screen)
 *                                             v1.5.14: on Docs → the loan's own document camera (DocPhoto), photo only;
 *                                             on the open DocPhoto → shot / retake / use there
 *   "dobara lo" / "photo theek hai"         → Retake / Use photo (camera review)
 *   "naam sirf pehla" / "naam ke saath initial" / "pura naam" → Name shown (review step; full only if consent allows)
 *   "banner banao" / "poster print karo"    → Format Banner (review) / PrintExportSheet (banner player)
 *   "meri videos dikhao"                    → My creatives (anywhere)
 *   "Ramesh ka video"                       → that customer's creative (anywhere)
 *   "post karo" / "share karo" / "download karo" → player actions (post asks a spoken "yes")
 *
 * The phrase becomes a navigate command with filter `dv_<kind>`; the target screen reads it from the voice draft.
 */
import { parseResponse } from './sttClient';
import type { CommandResponse } from './types';
import { mifNorm } from './moneyVoice';
import { demoDeliveryEntry } from '../config/demo';
import { isLoanJourneyRoute } from '../services/deliveryEntry';

export type DeliveryVoiceKind =
  | 'listen' | 'shoot' | 'retake' | 'use' | 'nameFirst' | 'nameInitial' | 'nameFull' | 'banner' | 'print'
  | 'myCreatives' | 'post' | 'share' | 'download' | 'openVideo'
  /** v1.5.12-demo: "delivery video" / "make delivery video" / "instagram video" → the Home delivery card's target. */
  | 'entry';
export interface DeliveryVoiceQuery { kind: DeliveryVoiceKind; name?: string; delivery?: boolean }

const KARO = '(?:karo|kar do|kardo|kijiye|karna|kariye|please)';
const PHOTO = '(?:photo|foto|fotu|photu|pic|picture)';
const VIDEO = '(?:video|videos|vidio|creative|creatives|banner|reel)';
const RULES: [DeliveryVoiceKind, RegExp][] = [
  ['listen', /\b(?:consent|sahmati|permission) (?:sunao|suna do|sunaiye|padh ke sunao|padho|bolo)\b|\b(?:read|play) (?:the )?consent\b/],
  ['retake', new RegExp(`\\b(?:dobara|phir se|fir se|again|retake)(?: ${PHOTO})? (?:lo|le lo|lijiye|khicho|khincho)\\b|\\bretake(?: ${PHOTO})?\\b|\\b${PHOTO} dobara\\b`)],
  ['use', new RegExp(`\\b${PHOTO} (?:theek|thik|thik|sahi|ok|okay|achhi|acchi) (?:hai|he|h)\\b|\\buse (?:this )?${PHOTO}\\b|\\b${PHOTO} use ${KARO}\\b|^use ${KARO}$`)],
  ['shoot', new RegExp(`\\b(?:delivery )?${PHOTO} (?:lo|le lo|lijiye|khicho|khincho|kheecho|click ${KARO}|nikalo)\\b|\\b(?:take|click|capture)(?: the| a)? (?:delivery )?${PHOTO}\\b`)],
  ['nameFirst', /\b(?:naam sirf pehla|sirf pehla naam|pehla naam sirf|only first name|first name only|naam sirf first)\b/],
  ['nameInitial', /\b(?:naam ke saath initial|initial ke saath|initial wala|naam aur initial|first name (?:and|with|plus) initial)\b/],
  ['nameFull', /\b(?:pura naam|poora naam|full name)(?: (?:dikhao|lagao|show))?\b/],
  ['print', new RegExp(`\\b(?:poster )?print ${KARO}\\b|\\b(?:a3|a4|a5) print\\b|\\bprint (?:the )?poster\\b`)],
  ['banner', new RegExp(`\\bbanner (?:banao|bana do|banaiye|chahiye)\\b|\\bmake (?:a )?banner\\b`)],
  ['myCreatives', new RegExp(`\\b(?:meri|mere|my|sab|saari|sari)(?: delivery)? ${VIDEO}(?: (?:dikhao|dikha do|kholo|batao|show))?\\b|\\b(?:show|open) (?:my )?${VIDEO}\\b`)],
  ['post', new RegExp(`\\b(?:instagram (?:pe|par|par bhi|on) )?post ${KARO}\\b|\\bpost (?:it )?(?:to|on) instagram\\b|\\binstagram (?:pe|par) (?:daalo|dalo|daal do)\\b`)],
  ['share', new RegExp(`\\bshare ${KARO}\\b|^share(?: it)?$`)],
  ['download', new RegExp(`\\bdownload ${KARO}\\b|\\bsave ${KARO}\\b|^download(?: it)?$`)],
];
const OPEN_RE = new RegExp(`^(?:open |show )?([a-z]{3,20})(?: [a-z]\\.?)? (?:ka|ki|ke|s) ${VIDEO}(?: (?:dikhao|kholo|chalao|open))?$`);
const STOP_NAMES = new Set(['meri', 'mere', 'my', 'sab', 'saari', 'sari', 'delivery', 'offer', 'festive', 'naya', 'nayi', 'is', 'us', 'the', 'aaj']);

/** A delivery-creative phrase; null when it is not one. Short commands only (≤ 8 words). */
/** v1.5.12-demo: the delivery video door by voice (checked after every other delivery phrase). Demo only. */
const ENTRY_RE = /\b(?:delivery|insta|instagram) (?:video|videos|vidio|reel|reels)\b|\binstagram (?:pe )?(?:video|reel) (?:banao|bana do|banaiye)\b/;

export function parseDeliveryQuery(text: string, demoEntry: boolean = demoDeliveryEntry().voice): DeliveryVoiceQuery | null {
  const n = mifNorm(text);
  if (!n || n.split(' ').length > 8) return null;
  for (const [kind, re] of RULES) if (re.test(n)) return kind === 'shoot' ? { kind, delivery: /\bdelivery\b/.test(n) } : { kind };
  if (demoEntry && ENTRY_RE.test(n)) return { kind: 'entry' };
  const m = OPEN_RE.exec(n);
  if (m && !STOP_NAMES.has(m[1]!)) return { kind: 'openVideo', name: m[1]![0]!.toUpperCase() + m[1]!.slice(1) };
  return null;
}

/** Where each phrase may act: the screen it needs (null = anywhere), and where it navigates. */
const SCOPE: Record<DeliveryVoiceKind, { on: readonly string[] | null; to: string }> = {
  // v1.5.13: the photo / video consent box left the loan OTP step, so "consent sunao" has no screen to act on.
  listen: { on: [], to: 'SearchMobile' },
  // v1.5.13: only on the open delivery camera (no Docs, no "delivery photo lo" from anywhere).
  shoot: { on: ['DeliveryPhoto'], to: 'DeliveryPhoto' },
  retake: { on: ['DeliveryPhoto'], to: 'DeliveryPhoto' },
  use: { on: ['DeliveryPhoto'], to: 'DeliveryPhoto' },
  nameFirst: { on: ['DeliveryCreative'], to: 'DeliveryCreative' },
  nameInitial: { on: ['DeliveryCreative'], to: 'DeliveryCreative' },
  nameFull: { on: ['DeliveryCreative'], to: 'DeliveryCreative' },
  banner: { on: ['DeliveryCreative', 'VideoPlayer'], to: 'DeliveryCreative' },
  print: { on: ['VideoPlayer'], to: 'VideoPlayer' },
  myCreatives: { on: null, to: 'MyCreatives' },
  post: { on: ['VideoPlayer'], to: 'VideoPlayer' },
  share: { on: ['VideoPlayer'], to: 'VideoPlayer' },
  download: { on: ['VideoPlayer'], to: 'VideoPlayer' },
  openVideo: { on: null, to: 'VideoPlayer' },
  entry: { on: null, to: 'Home' },
};

/** The navigate target for a phrase on this screen, or null (the phrase is left to the other voice paths). */
export function deliveryTarget(q: DeliveryVoiceQuery, screen: string | undefined, signedIn = true, demoEntry: boolean = demoDeliveryEntry().voice): { route: string; filter: string; name?: string } | null {
  if (!signedIn) return null;
  // v1.5.14: the Docs step's own live "Asset delivery photo" (a loan document, photo only). "photo lo" / "take delivery
  // photo" on Docs opens the document camera (Docs reads filter delivery_photo → DocPhoto), and the shot / retake / use
  // phrases work on the open document camera. Never the video flow's DeliveryPhoto.
  const doc = docPhotoTarget(q, screen);
  if (doc !== undefined) return doc;
  // v1.5.14: said on a loan onboarding step, "delivery video" / "make delivery video" / "instagram video" do not open the
  // video flow either (v1.5.13 still sent them Home → the video). Elsewhere (Home, Profile, …) → Home, which opens the
  // delivery card's target (v1.5.12-demo).
  if (q.kind === 'entry') return demoEntry && !isLoanJourneyRoute(screen) ? { route: 'Home', filter: 'dv_entry' } : null;
  const sc = SCOPE[q.kind];
  // v1.5.13: said on a loan onboarding step (Scan QR … Docs, Disbursal), no phrase opens the video flow (the "anywhere"
  // ones — "meri videos dikhao", "Ramesh ka video" — included). The phrase is left to the other voice paths.
  if (isLoanJourneyRoute(screen)) return null;
  if (sc.on !== null && !sc.on.includes(screen ?? '')) return null;
  return { route: sc.to, filter: `dv_${q.kind}`, ...(q.name ? { name: q.name } : {}) };
}

/** v1.5.14: the document-photo reading of a phrase on Docs / DocPhoto (undefined = not a document-photo screen). */
function docPhotoTarget(q: DeliveryVoiceQuery, screen: string | undefined): { route: string; filter: string } | null | undefined {
  if (screen === 'Docs') return q.kind === 'shoot' ? { route: 'Docs', filter: 'delivery_photo' } : null;
  if (screen === 'DocPhoto') return q.kind === 'shoot' || q.kind === 'retake' || q.kind === 'use' ? { route: 'DocPhoto', filter: `dv_${q.kind}` } : null;
  return undefined;
}

export const DELIVERY_REPLY: Record<DeliveryVoiceKind, string> = {
  listen: 'Consent padh ke suna rahe hain.', shoot: 'Photo le rahe hain.', retake: 'Dobara photo lijiye.', use: 'Photo use kar rahe hain.',
  nameFirst: 'Sirf pehla naam.', nameInitial: 'Naam ke saath initial.', nameFull: 'Pura naam.', banner: 'Banner.', print: 'Print.',
  myCreatives: 'Aapke creatives.', post: 'Post karne ke liye haan boliye.', share: 'Share kar rahe hain.', download: 'Download kar rahe hain.', openVideo: 'Video khol rahe hain.',
  entry: 'Delivery video khol rahe hain.',
};

/** The phone's own reading as a command (same shape the server sends). */
export function deliveryLocalCommand(text: string, t: { route: string; filter: string; name?: string }): CommandResponse {
  return parseResponse({
    transcript: text, confidence: 1, intent: 'DELIVERY_CREATIVE', score: 1, matchedPhrase: null, status: 'ok', engine: 'device', method: 'keyword',
    action: { type: 'navigate', route: t.route, filter: t.filter, ...(t.name ? { customerName: t.name } : {}) },
    ...(t.name ? { slots: { customerName: t.name } } : {}),
    confidenceBand: 'auto', autoExecute: true, autoReason: 'delivery_local',
  });
}

/* ---------------- Live context (set by RootNavigator) ---------------- */
let signedIn: () => boolean = () => false;
export function setDeliveryVoiceSource(fn: () => boolean): void { signedIn = fn; }
export const deliveryVoiceSignedIn = (): boolean => signedIn();
