/**
 * v1.5.0 Feature 8 — Pre-approved upgrade leads by voice (spec 08 §e). Pure (no React Native): unit-tested in Node
 * (voice/__tests__/leadsVoice.test.ts).
 *
 * Decided on the phone (useVoiceCommand.handleText / onDeviceFinal / deliver), at once and offline, so the phrases work
 * with the 8793 server's older command list too. A server / Whisper answer naming one of these intents lands in the
 * same place.
 *
 *   "upgrade leads dikhao" / "pre-approved leads" / "leads kholo"   → SHOW_UPGRADE_LEADS (list, All) + counts (Piper)
 *   "ready leads dikhao"                                            → SHOW_READY_LEADS (list, Ready) + names (Piper)
 *   "consent request bhejo" / "send consent request"                → SEND_CONSENT_REQUEST (ConsentRequestSheet)
 *   "Rahul ka lead kholo" / "open Rahul Sharma lead"                → OPEN_LEAD (Ready sheet; locked leads refused)
 * "proceed" / "aage chaliye" is never read here (ADVANCE is decided before this, voiceStep.ts): on ConsentRequestSheet
 * it presses Send request, on a Ready sheet Share offer. Locked leads are not name-addressable: any name that is not an
 * unlocked lead gets the same line, so a reply never confirms that a locked customer exists.
 */
import { customerOptions, matchCustomer } from './customerMatch';
import { mifNorm } from './moneyVoice';
import { parseResponse } from './sttClient';
import type { CommandResponse } from './types';
import {
  applyLeadFilter, CONSENT_REQUEST_LINE, EMPTY_LEADS_LOCAL, isUnlocked, LeadFilter, leadsSummaryLine, LOCKED_NAME_LINE, readyLeadsLine, sortLeads,
  stateOf, type LeadsLocal, type UpgradeLead,
} from '../services/upgradeLeads';

export const LEAD_INTENTS = ['SHOW_UPGRADE_LEADS', 'SHOW_READY_LEADS', 'SEND_CONSENT_REQUEST', 'OPEN_LEAD'] as const;
export type LeadIntent = (typeof LEAD_INTENTS)[number];
export const isLeadIntent = (i: string | undefined): i is LeadIntent => !!i && (LEAD_INTENTS as readonly string[]).includes(i);
export type LeadsQuery = { kind: 'list' | 'ready' | 'request' | 'open'; intent: LeadIntent; name?: string };

const LEAD = '(?:leads?|leeds?|lids?|lead list)';
const SHOW = '(?:dikhao|dikha do|dikhaiye|kholo|khol do|kholiye|batao|show|open|dekho)';
const REQUEST_RES: RegExp[] = [
  /\bconsent (?:request|req|notice|sms) (?:bhejo|bhej do|bhejiye|send karo|bhejna hai|send)\b/,
  /\b(?:send|bhejo) (?:a |the )?consent (?:request|notice)\b/,
  /\bconsent (?:mango|maango|maangiye|le lo|lelo)\b/,
  /\b(?:ask|request) (?:for )?(?:customer s |the customer s |their )?consent\b/,
];
const READY_RES: RegExp[] = [
  new RegExp(`\\bready ${LEAD}(?: ${SHOW})?\\b`),
  new RegExp(`\\b(?:show|open) (?:me |my |the )?ready ${LEAD}\\b`),
  new RegExp(`\\b(?:kaun|kaunse|kaun se|konse|which) ${LEAD} ready\\b`),
  /\bready to contact\b/,
];
const LIST_RES: RegExp[] = [
  new RegExp(`\\bupgrade ${LEAD}\\b`),
  new RegExp(`\\bpre ?approved ${LEAD}\\b`),
  new RegExp(`\\btop ?up ${LEAD}\\b`),
  new RegExp(`^(?:mere |my |sab |all )?${LEAD} ${SHOW}$`),
  new RegExp(`^(?:show|open) (?:me |my |the |all )?${LEAD}$`),
  new RegExp(`^(?:my )?${LEAD}$`),
  new RegExp(`\\b(?:kitne|how many) ${LEAD}\\b`),
];
/** "<name> ka lead kholo", "open <name> lead", "open <name> s lead", "<name> wala lead". */
const OPEN_RES: RegExp[] = [
  new RegExp(`^(.+?)\\s+(?:ka|ki|ke|kaa|wala|wali|s)\\s+${LEAD}(?:\\s+${SHOW})?$`),
  new RegExp(`^(?:open|show|kholo)\\s+(.+?)\\s+(?:s\\s+)?${LEAD}$`),
  new RegExp(`^(?:open|show)\\s+(?:the\\s+)?${LEAD}\\s+(?:of|for)\\s+(.+)$`),
];
const NOT_NAME = new Set(['upgrade', 'ready', 'pre', 'approved', 'preapproved', 'top', 'up', 'topup', 'mera', 'mere', 'my', 'the', 'all', 'sab', 'new', 'naye', 'is', 'us', 'this', 'that', 'consent', 'awaiting', 'blocked', 'contacted', 'kitne']);

/** Read an upgrade-leads phrase; null when it is not one. Request first, then a named lead, then Ready, then the list. */
export function parseLeadsQuery(text: string): LeadsQuery | null {
  const n = mifNorm(text);
  if (!n || n.split(' ').length > 10) return null;
  if (REQUEST_RES.some((re) => re.test(n))) return { kind: 'request', intent: 'SEND_CONSENT_REQUEST' };
  for (const re of OPEN_RES) {
    const m = n.match(re);
    if (!m?.[1]) continue;
    const words = m[1].split(' ').filter((w) => w && !NOT_NAME.has(w));
    if (words.length && words.length <= 3 && words.length === m[1].split(' ').length) return { kind: 'open', intent: 'OPEN_LEAD', name: words.join(' ') };
  }
  if (READY_RES.some((re) => re.test(n))) return { kind: 'ready', intent: 'SHOW_READY_LEADS' };
  if (LIST_RES.some((re) => re.test(n))) return { kind: 'list', intent: 'SHOW_UPGRADE_LEADS' };
  return null;
}

const KIND: Record<LeadIntent, LeadsQuery['kind']> = { SHOW_UPGRADE_LEADS: 'list', SHOW_READY_LEADS: 'ready', SEND_CONSENT_REQUEST: 'request', OPEN_LEAD: 'open' };
/** A command (server / Whisper / phone) as a leads request: its intent, else the transcript. */
export function leadsQueryFor(cmd: { intent: string; transcript?: string }): LeadsQuery | null {
  const parsed = parseLeadsQuery(cmd.transcript ?? '');
  if (isLeadIntent(cmd.intent)) {
    const kind = KIND[cmd.intent];
    return { kind, intent: cmd.intent, ...(kind === 'open' && parsed?.name ? { name: parsed.name } : {}) };
  }
  return parsed;
}

export const LEADS_ROUTE = 'UpgradeLeads';
export interface LeadsRouteParams { filter?: LeadFilter; id?: string; request?: boolean; at?: number }
export type LeadsAnswer = { params: LeadsRouteParams; say: string; toast: string; acted: boolean };

/**
 * What the request does for this dealer. `openId` = the lead whose sheet is open now ("consent request bhejo" on an
 * awaiting sheet). Names are matched against UNLOCKED leads only.
 */
export function answerLeadsQuery(q: LeadsQuery, ctx: { leads: readonly UpgradeLead[]; local?: LeadsLocal; openId?: string | null; now?: Date }): LeadsAnswer {
  const local = ctx.local ?? EMPTY_LEADS_LOCAL;
  const leads = ctx.leads;
  switch (q.kind) {
    case 'list':
      return { params: { filter: 'all' }, say: leadsSummaryLine(leads, local, ctx.now), toast: 'Opening Upgrade leads', acted: true };
    case 'ready':
      return { params: { filter: 'ready' }, say: readyLeadsLine(leads, local, ctx.now), toast: 'Upgrade leads · Ready', acted: true };
    case 'request': {
      const open = ctx.openId ? leads.find((l) => l.id === ctx.openId) : undefined;
      const openAwaiting = open && stateOf(open, local, ctx.now) === 'awaiting' ? open : undefined;
      const target = openAwaiting ?? sortLeads(applyLeadFilter(leads, 'awaiting', local, ctx.now), local, ctx.now).find((l) => !local.requested[l.id]);
      if (!target) return { params: { filter: 'awaiting' }, say: 'Koi lead consent ka intezaar nahi kar raha.', toast: 'Upgrade leads · Awaiting', acted: false };
      return { params: { id: target.id, request: true }, say: CONSENT_REQUEST_LINE, toast: 'Send consent request', acted: true };
    }
    case 'open': {
      const unlocked = leads.filter((l) => isUnlocked(stateOf(l, local, ctx.now)));
      if (!q.name) return { params: { filter: 'all' }, say: 'Kiska lead? Customer ka naam boliye.', toast: 'Opening Upgrade leads', acted: false };
      const opts = customerOptions(unlocked, (l) => ({ lan: l.id, name: l.customer }));
      const m = matchCustomer(q.name, opts);
      if (m?.kind === 'one') {
        const l = unlocked.find((x) => x.id === (m as { option: { value?: string } }).option.value)!;
        return { params: { id: l.id }, say: `${l.customer} ka lead.`, toast: l.customer, acted: true };
      }
      if (m?.kind === 'several') {
        return { params: { filter: 'all' }, say: `${m.options.map((o) => o.label).join(' ya ')}?`, toast: 'Upgrade leads', acted: false };
      }
      // Never confirm whether a locked customer exists.
      return { params: { filter: 'all' }, say: LOCKED_NAME_LINE, toast: 'Upgrade leads', acted: false };
    }
  }
}

/** The phone's own reading as a command (same shape the server sends), so `deliver` handles both alike. */
export function leadsLocalCommand(text: string, q: LeadsQuery): CommandResponse {
  return parseResponse({
    transcript: text, confidence: 1, intent: q.intent, score: 1, matchedPhrase: null, status: 'ok', engine: 'device', method: 'keyword',
    action: { type: 'navigate', route: LEADS_ROUTE }, confidenceBand: 'auto', autoExecute: true, autoReason: 'leads_local',
  });
}

/* ---------------- Live context (RootNavigator sets the source; the screen sets the open lead) ---------------- */
export interface LeadsVoiceContext { signedIn: boolean; leads: readonly UpgradeLead[]; local: LeadsLocal }
let source: () => LeadsVoiceContext = () => ({ signedIn: false, leads: [], local: EMPTY_LEADS_LOCAL });
let openId: string | null = null;
export function setLeadsVoiceSource(fn: () => LeadsVoiceContext): void { source = fn; }
export function setLeadsOpenId(id: string | null): void { openId = id; }
export const getLeadsVoiceContext = (): LeadsVoiceContext & { openId: string | null } => ({ ...source(), openId });
