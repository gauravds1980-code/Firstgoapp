/**
 * v1.4.5 on-device resolver for the numeric FIELDS a screen registers (voiceOptions.setVoiceFields), in the same
 * CommandResponse shape the server sends (CONTRACT.md §3). Used when the server cannot be reached, and as the
 * guard when an older server would navigate away on an amount.
 *
 * SET_LOAN_AMOUNT (Asset, field `loan-amount`; mirror of the server's src/loan_amount.py decide()):
 *   explicit ("loan amount 1 lakh", "loan 1 lakh", "set loan amount to 80000", "1 lakh ka loan") → ok / auto (Undo)
 *   bare ("one lakh", "95 thousand", "1,10,000")                                                → ok / confirm
 *   rounded to `step` (half up); above max / below min → clarify "… Set ₹X?" with a one-tap candidate
 *   "loan amount" with no number → retry "Say the loan amount, like one lakh. It is ₹X now."
 *   no field (any other screen) + a loan word → "You can set the loan amount on the vehicle screen." (never navigates)
 * Pure: no React Native imports.
 */
import { clampOffer, findAmount, formatInr, nonAmountWords, roundToStep } from './amountParse';
import { parseResponse } from './sttClient';
import type { CommandResponse, VoiceField } from './types';

export const LOAN_FIELD_ID = 'loan-amount';
export const LOAN_INTENT = 'SET_LOAN_AMOUNT';
export const LOAN_NO_FIELD_TEXT = 'You can set the loan amount on the vehicle screen.';
export const LOAN_ASSET_NO_FIELD_TEXT = 'Set the loan amount with the slider on this screen.';

const LOAN_WORD_RE = /\b(?:loan|loans|lone|loun|lon)\b|लोन|ऋण/i;
const AMOUNT_WORD_RE = /\b(?:amount|amt|rashi|raashi|rakam|rakkam)\b|अमाउंट|राशि|रकम/i;
const START_RE = /\b(?:start|new|begin|apply|journey|qr|shuru|chalu)\b|नया|नई|शुरू|चालू/i;
const DOWN_RE = /\bdown\s*-?\s*payment\b|\bdp\b|डाउन\s*पेमेंट/i;
const EMI_WORD_RE = /\bemi\b|\be\s*m\s*i\b|\binstall?ments?\b|\bkist\b|\bkisht\b|ईएमआई|किस्त/i;
const PAY_RE = /\b(?:re-?pay|pay|paying|payment|jama|chuka|chukao|bharo|bhar)\b|चुका|जमा|भुगतान/i;
const BARE_FILLER: ReadonlySet<string> = new Set([
  'rupees', 'rupee', 'rs', 'inr', 'only', 'please', 'the', 'a', 'make', 'it', 'set', 'to', 'kar', 'karo', 'do', 'de',
  'dijiye', 'rakho', 'hai', 'ok', 'okay', 'ji', 'haan', 'is', 'of', 'for', 'कर', 'करो', 'दो', 'रुपये',
].map((w) => w.normalize('NFC')));

/** Methods / intents of a field answer: exact (not fuzzy), so it wins over the command list offline. */
export const FIELD_METHODS: ReadonlySet<string> = new Set(['amount', 'ta_repay', 'otp', 'token:customer']);
export const FIELD_INTENTS: ReadonlySet<string> = new Set([LOAN_INTENT, 'TA_REPAY', 'ENHANCE_TA_LIMIT']);
export const isFieldAnswer = (c: CommandResponse | null | undefined): boolean =>
  !!c && (FIELD_INTENTS.has(c.intent) || FIELD_METHODS.has(c.method ?? ''));

const loanOption = (n: number) => ({ id: LOAN_FIELD_ID, kind: 'amount', label: formatInr(n), value: String(Math.round(n)) });

function reply(text: string, confidence: number, body: Record<string, unknown>): CommandResponse {
  return parseResponse({ transcript: text, confidence, engine: 'device', method: 'amount', matcher: 'field', ...body });
}

/** The loan-amount reading of `text` on a screen with (or without) the loan field, or null (not a loan amount). */
export function resolveLoanAmount(text: string, field: VoiceField | undefined, screen?: string, confidence = 1): CommandResponse | null {
  const t = text ?? '';
  if (!t.trim() || DOWN_RE.test(t) || PAY_RE.test(t)) return null;
  const amt = findAmount(t);
  const loanWord = LOAN_WORD_RE.test(t);
  const explicit = loanWord || AMOUNT_WORD_RE.test(t);
  if (!amt) {
    // "loan amount" / "change the loan amount" with no number: ask for it (never a journey).
    if (field && explicit && !START_RE.test(t) && AMOUNT_WORD_RE.test(t)) {
      const now = field.value ? ` It is ${formatInr(field.value)} now.` : '';
      return reply(t, confidence, {
        intent: LOAN_INTENT, score: 0.7, matchedPhrase: 'loan amount', action: { type: 'none' }, status: 'retry',
        responseText: `Say the loan amount, like one lakh.${now}`, confidenceBand: 'retry', autoExecute: false, autoReason: 'loan_amount_missing',
      });
    }
    return null;
  }
  if (EMI_WORD_RE.test(t) && !explicit) return null; // "EMI 3000" is not the loan amount
  if (!field) {
    if (!loanWord || START_RE.test(t)) return null;
    return reply(t, confidence, {
      intent: LOAN_INTENT, score: 0.8, matchedPhrase: 'loan amount', action: { type: 'none' }, status: 'ok',
      responseText: screen === 'Asset' ? LOAN_ASSET_NO_FIELD_TEXT : LOAN_NO_FIELD_TEXT,
      confidenceBand: 'confirm', autoExecute: false, autoReason: 'loan_amount_no_field',
    });
  }
  if (!explicit && (!amt.scaled || nonAmountWords(t, BARE_FILLER).length > 1)) return null;
  const value = roundToStep(amt.value, field.step);
  const clamp = clampOffer(value, field);
  if (clamp) {
    const [side, limit] = clamp;
    const spoken = side === 'over'
      ? `${formatInr(value)} is above the limit of ${formatInr(limit)}. Set ${formatInr(limit)}?`
      : `${formatInr(value)} is below the minimum of ${formatInr(limit)}. Set ${formatInr(limit)}?`;
    return reply(t, confidence, {
      intent: LOAN_INTENT, score: 0.6, matchedPhrase: `Set ${formatInr(limit)}`, action: { type: 'none' }, status: 'clarify',
      slots: { loanAmount: value }, responseText: spoken, confidenceBand: 'clarify', autoExecute: false,
      autoReason: side === 'over' ? 'loan_amount_over_max' : 'loan_amount_under_min',
      candidates: [{ intent: LOAN_INTENT, phrase: `Set ${formatInr(limit)}`, score: 0.6, option: loanOption(limit) }],
    });
  }
  const auto = explicit;
  return reply(t, confidence, {
    intent: LOAN_INTENT, score: auto ? 0.95 : 0.8, matchedPhrase: `loan amount ${formatInr(value)}`,
    action: { type: 'select', ...loanOption(value) }, slots: { loanAmount: value }, status: 'ok',
    responseText: auto ? `Loan amount set to ${formatInr(value)}.` : `Set loan amount to ${formatInr(value)}?`,
    confidenceBand: auto ? 'auto' : 'confirm', autoExecute: auto, autoReason: auto ? 'loan_amount' : 'loan_amount_bare',
    candidates: [{ intent: LOAN_INTENT, phrase: `Set ${formatInr(value)}`, score: auto ? 0.95 : 0.8, option: loanOption(value) }],
  });
}
