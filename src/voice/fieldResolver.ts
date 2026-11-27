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
import { normalizeText, tokenize } from './voiceNormalize';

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
      const now = typeof field.value === 'number' && field.value ? ` It is ${formatInr(field.value)} now.` : '';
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

// ---- TA_REPAY / ENHANCE_TA_LIMIT (TaInf; mirror of the server's src/ta_repay.py read_repay / enhance_override) ----

export const TA_REPAY_INTENT = 'TA_REPAY';
export const ENHANCE_INTENT = 'ENHANCE_TA_LIMIT';
export const TA_FIELD_ID = 'ta-repay';
export const TA_ROUTE = 'TaInf';
export const REPAY_ASK_TEXT = 'How much?';
export const REPAY_NOTHING_TEXT = 'Nothing to repay.';
const FACILITY = 'Trade Advance';

const PAY_WORDS = new Set(['pay', 'repay', 'repayment', 'payback', 'chuka', 'chukao', 'chukado', 'chukana', 'chukta', 'jama', 'bhar', 'bharo',
  'bhardo', 'bharna', 'bhugtan', 'repe', 'ripe', 'repaid', 'paid']);
const SOFT_PAY_WORDS = new Set(['pe', 'payment', 'pement']);
const KAR_WORDS = new Set(['karo', 'kar', 'karna', 'karde', 'kardo', 'karen', 'kijiye', 'make', 'do']);
const BLOCK_WORDS = new Set(['auto', 'autopay', 'mandate', 'emandate', 'upi', 'nach', 'payout', 'payouts', 'emi', 'commission', 'kyc', 'esign',
  'later', 'status', 'history', 'down', 'salary', 'incentive']);
const NEGATION_RE = /\b(?:don t|dont|do not|not|never|mat|nahi|nahin|na karo|cancel|stop)\b/;
const FULL_RE = /\b(?:full|all|poora|pura|poori|puri|pure|poore|sara|saara|sari|saari|total|entire|whole|everything|outstanding|complete|baki|baaki)\b/;
const TA_RE = /\b(?:ta|tie|t a|trade advance|trade|tranche|tranches|inf|inventory funding|inventory)\b/;
const ENH_VERB = '(?:enhance|enhancement|increase|raise|extend|badhao|badha|badhana|barhao|barha|barhana|badhaiye|barhaiye|badhwa|barhwa|zyada|jyada|badhani|barhani)';
const ENHANCE_RE = new RegExp(`\\b${ENH_VERB}\\b.*\\blimit\\b|\\blimit\\b.*\\b${ENH_VERB}\\b`);

const repayAction = (extra: { amount?: number; full?: boolean } = {}) => ({ type: 'navigate', route: TA_ROUTE, filter: 'repay', sheet: 'repay', ...extra });

/** The TA utilised / outstanding the screen registered (field ta-repay), else undefined. */
export function taUtilised(fields: readonly VoiceField[] | undefined): number | undefined {
  const f = fields?.find((x) => x.id === TA_FIELD_ID);
  if (!f) return undefined;
  return f.utilised ?? f.max ?? (typeof f.value === 'number' ? f.value : undefined);
}

function taReply(text: string, confidence: number, body: Record<string, unknown>): CommandResponse {
  return parseResponse({ transcript: text, confidence, engine: 'device', method: 'ta_repay', matcher: 'field', ...body });
}

/**
 * "pay 80000" / "repay 80k" / "pay full" / "80 hazaar jama karo" / "poora chuka do" → TA_REPAY (always Confirm, never
 * auto; Confirm opens the repay sheet pre-filled). `amountTurn`: the last answer asked "How much?", so a bare amount
 * on TaInf is the repay amount. Null = not a repay.
 */
export function resolveTaRepay(text: string, screen: string | undefined, fields: readonly VoiceField[] | undefined, confidence = 1, amountTurn = false): CommandResponse | null {
  const norm = normalizeText(text ?? '');
  const toks = new Set(tokenize(norm));
  if (!toks.size) return null;
  const amt = findAmount(text);
  const amount = amt?.value;
  const onTa = screen === TA_ROUTE;
  const pay = [...toks].some((t) => PAY_WORDS.has(t)) || /\bpay (?:back|off)\b/.test(norm)
    || ([...toks].some((t) => SOFT_PAY_WORDS.has(t)) && (amount !== undefined || [...toks].some((t) => KAR_WORDS.has(t))) && !toks.has('down'));
  if (!pay && !(amountTurn && onTa && amount !== undefined)) return null;
  if ([...toks].some((t) => BLOCK_WORDS.has(t)) || NEGATION_RE.test(norm)) return null;
  const named = TA_RE.test(norm);
  const full = FULL_RE.test(norm);
  const utilised = taUtilised(fields);
  if (utilised !== undefined && utilised <= 0 && onTa) {
    return taReply(text, confidence, {
      intent: TA_REPAY_INTENT, score: 0.9, matchedPhrase: 'repay', action: { type: 'none' }, status: 'ok', slots: { repayNothing: true },
      responseText: REPAY_NOTHING_TEXT, confidenceBand: 'confirm', autoExecute: false, autoReason: 'ta_repay_nothing',
    });
  }
  let action: Record<string, unknown>;
  let slots: Record<string, unknown>;
  let line: string;
  if (amount !== undefined && amount > 0) {
    if (utilised !== undefined && amount > utilised) {
      const label = formatInr(utilised);
      return taReply(text, confidence, {
        intent: TA_REPAY_INTENT, score: 0.6, matchedPhrase: 'repay', action: { type: 'none' }, status: 'clarify', slots: { repayAmount: amount },
        responseText: `Repay the full ${label}?`, confidenceBand: 'clarify', autoExecute: false, autoReason: 'ta_repay_clarify',
        candidates: [{ intent: TA_REPAY_INTENT, phrase: `Repay the full ${label}`, score: 0.6, action: repayAction({ full: true, amount: utilised }),
          slots: { repayAll: true, repayAmount: utilised } }],
      });
    }
    action = repayAction({ amount });
    slots = { repayAmount: amount };
    line = `Repay ${formatInr(amount)} on ${FACILITY}?`;
  } else if (full) {
    action = repayAction({ full: true, ...(utilised ? { amount: utilised } : {}) });
    slots = { repayAll: true, ...(utilised ? { repayAmount: utilised } : {}) };
    line = utilised ? `Repay the full ${formatInr(utilised)} on ${FACILITY}?` : `Repay the full outstanding on ${FACILITY}?`;
  } else {
    if (!onTa && !named) return null;
    return taReply(text, confidence, {
      intent: TA_REPAY_INTENT, score: 0.6, matchedPhrase: 'repay', action: { type: 'none' }, status: 'retry', slots: { repayAsk: true },
      expectNext: 'amount', responseText: REPAY_ASK_TEXT, confidenceBand: 'retry', autoExecute: false, autoReason: 'ta_repay_retry',
    });
  }
  if (!onTa && !named) {
    return taReply(text, confidence, {
      intent: TA_REPAY_INTENT, score: 0.6, matchedPhrase: 'repay', action: { type: 'none' }, status: 'clarify', responseText: line,
      confidenceBand: 'clarify', autoExecute: false, autoReason: 'ta_repay_clarify',
      candidates: [{ intent: TA_REPAY_INTENT, phrase: line.replace(/\?$/, ''), score: 0.6, action, slots }],
    });
  }
  return taReply(text, confidence, {
    intent: TA_REPAY_INTENT, score: 0.9, matchedPhrase: 'repay', action, slots, status: 'ok', responseText: line,
    confidenceBand: 'confirm', autoExecute: false, autoReason: 'destructive',
  });
}

/** "enhance my limit" / "limit badhao" / "लिमिट बढ़ाओ" → open the Enhance sheet on TaInf (submit stays a tap). */
export function resolveEnhance(text: string, screen: string | undefined, confidence = 1): CommandResponse | null {
  const norm = normalizeText(text ?? '');
  if (!ENHANCE_RE.test(norm) || NEGATION_RE.test(norm)) return null;
  return taReply(text, confidence, {
    intent: ENHANCE_INTENT, score: 0.95, matchedPhrase: 'enhance my limit', action: { type: 'navigate', route: TA_ROUTE, filter: 'enhance', sheet: 'enhance' },
    status: 'ok', responseText: screen === TA_ROUTE ? 'Opening the limit enhancement form.' : 'Opening Trade Advance to enhance your limit.',
    confidenceBand: 'auto', autoExecute: true, autoReason: 'enhance_sheet',
  });
}
