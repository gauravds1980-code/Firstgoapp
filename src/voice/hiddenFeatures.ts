/**
 * Switched-off features by voice (config/phases.ts FEATURES). Pure (no React Native): unit-tested in Node
 * (voice/__tests__/hiddenFeatures.test.ts). "offer video banao" / "festive video dikhao" / a server command for
 * OfferVideo or the festive screens get a polite "coming soon" and never navigate. Delivery phrases are untouched.
 */
import { parseResponse } from './sttClient';
import type { CommandResponse } from './types';
import { mifNorm } from './moneyVoice';
import { FEATURES, hiddenFeatureOf, type HiddenFeature } from '../config/phases';

type Flags = { creatives: boolean; festive: boolean };

export const COMING_SOON_INTENT = 'FEATURE_COMING_SOON';
export const COMING_SOON_REPLY: Record<HiddenFeature, string> = {
  creatives: 'Offer videos jaldi aa rahe hain. Abhi yeh available nahi hai.',
  festive: 'Festive videos jaldi aa rahe hain. Abhi yeh available nahi hai.',
};

const MEDIA = '(?:video|videos|vidio|creative|creatives|banner|banners|reel|reels|greeting|greetings|poster)';
const FESTIVE_RE = new RegExp(`\\b(?:festive|festival|festivals|tyohar|tyohaar|diwali|deepawali|christmas|xmas|new year|holi|eid|navratri|dussehra|pongal|lohri|sankranti|ganpati|onam)(?: (?:ka|ki|ke|wala|wali|wale))? ${MEDIA}\\b|\\bfestive (?:calendar|campaign|campaigns)\\b`);
const OFFER_RE = new RegExp(`\\b(?:offer|scheme|promo|promotion)(?: (?:ka|ki|ke|wala|wali|wale))? ${MEDIA}\\b|\\b(?:naya|nayi|new|make|create|banao) (?:offer )?(?:creative|creatives)\\b|\\bcreative (?:banao|bana do|banaiye|chahiye)\\b`);

/** The switched-off feature a phrase asks for, or null (also null when that feature is on). Short commands only. */
export function parseHiddenFeatureQuery(text: string, flags: Flags = FEATURES): HiddenFeature | null {
  const n = mifNorm(text);
  if (!n || n.split(' ').length > 8) return null;
  if (/\bdelivery\b/.test(n)) return null; // delivery videos stay on
  if (!flags.festive && FESTIVE_RE.test(n)) return 'festive';
  if (!flags.creatives && OFFER_RE.test(n)) return 'creatives';
  return null;
}

/** The phone's own reading as a command: speak-only, no navigation. */
export function hiddenFeatureLocalCommand(text: string, feature: HiddenFeature): CommandResponse {
  return parseResponse({
    transcript: text, confidence: 1, intent: COMING_SOON_INTENT, score: 1, matchedPhrase: feature, status: 'ok', engine: 'device', method: 'keyword',
    action: { type: 'none' }, responseText: COMING_SOON_REPLY[feature], confidenceBand: 'auto', autoExecute: true, autoReason: 'feature_off',
  });
}

/** Any command (phone or server) that would open a switched-off feature → that feature; else null. */
export function hiddenFeatureFor(cmd: CommandResponse, flags: Flags = FEATURES): HiddenFeature | null {
  if (cmd.intent === COMING_SOON_INTENT) {
    const f = cmd.matchedPhrase; // the feature id rides in matchedPhrase (parseResponse keeps only known slots)
    if (f === 'creatives' || f === 'festive') return f;
  }
  return cmd.action?.type === 'navigate' ? hiddenFeatureOf(cmd.action.route, flags) : null;
}
