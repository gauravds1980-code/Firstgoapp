/**
 * v1.5.0 upgrade leads by voice: phrases (Hinglish + English), the answer (list / Ready / consent request / named
 * lead), locked leads never opened or confirmed by name, and that Money in flight, alerts, payouts, status and proceed
 * keep their phrases. Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mockDealerProfile } from '../../services/dealer';
import { EMPTY_LEADS_LOCAL, leadsFor } from '../../services/upgradeLeads';
import { answerLeadsQuery, leadsQueryFor, parseLeadsQuery } from '../leadsVoice';
import { parseMoneyQuery } from '../moneyVoice';
import { parseAlertsQuery } from '../alertsVoice';
import { parsePayoutQuery } from '../payoutVoice';
import { parseStatusQuery } from '../statusVoice';
import { isAdvancePhrase } from '../voiceStep';

const kind = (t: string) => parseLeadsQuery(t)?.kind ?? null;
const leads = leadsFor('9000001111', mockDealerProfile('9000001111').profile);
const ctx = { leads, local: EMPTY_LEADS_LOCAL };

test('SHOW_UPGRADE_LEADS phrases', () => {
  for (const t of ['upgrade leads dikhao', 'pre-approved leads', 'preapproved leads', 'leads kholo', 'show my leads', 'open leads', 'leads', 'upgrade leads', 'kitne leads hain', 'top up leads dikhao']) {
    assert.equal(kind(t), 'list', t);
  }
});
test('SHOW_READY_LEADS phrases', () => {
  for (const t of ['ready leads dikhao', 'show ready leads', 'ready leads', 'kaun se leads ready hain']) assert.equal(kind(t), 'ready', t);
});
test('SEND_CONSENT_REQUEST phrases', () => {
  for (const t of ['consent request bhejo', 'send consent request', 'send a consent request', 'consent request send karo', 'consent maango']) assert.equal(kind(t), 'request', t);
});
test('named lead phrases', () => {
  assert.deepEqual(parseLeadsQuery('Rahul ka lead kholo'), { kind: 'open', intent: 'OPEN_LEAD', name: 'rahul' });
  assert.deepEqual(parseLeadsQuery('open Rahul Sharma lead'), { kind: 'open', intent: 'OPEN_LEAD', name: 'rahul sharma' });
  assert.equal(kind('open upgrade leads'), 'list');
});

test('answers: counts and names spoken per spec', () => {
  const a = answerLeadsQuery({ kind: 'list', intent: 'SHOW_UPGRADE_LEADS' }, ctx);
  assert.equal(a.say, 'Paanch upgrade leads, teen ready to contact, do awaiting consent.');
  assert.deepEqual(a.params, { filter: 'all' });
  const r = answerLeadsQuery({ kind: 'ready', intent: 'SHOW_READY_LEADS' }, ctx);
  assert.equal(r.say, 'Teen ready. Rahul Sharma, Suresh Yadav, Kavya Nair.');
  assert.deepEqual(r.params, { filter: 'ready' });
});

test('consent request: the open awaiting lead, else the first awaiting one not yet requested', () => {
  const arjun = leads.find((l) => l.customer === 'Arjun Mehta')!;
  const sneha = leads.find((l) => l.customer === 'Sneha Joshi')!;
  const first = answerLeadsQuery({ kind: 'request', intent: 'SEND_CONSENT_REQUEST' }, ctx);
  assert.deepEqual(first.params, { id: sneha.id, request: true });
  assert.equal(first.say, 'Consent request bhejne ke liye proceed bolo.');
  assert.ok(!first.toast.includes('Sneha'));
  assert.deepEqual(answerLeadsQuery({ kind: 'request', intent: 'SEND_CONSENT_REQUEST' }, { ...ctx, openId: arjun.id }).params, { id: arjun.id, request: true });
  const next = answerLeadsQuery({ kind: 'request', intent: 'SEND_CONSENT_REQUEST' }, { leads, local: { ...EMPTY_LEADS_LOCAL, requested: { [sneha.id]: 'x' } } });
  assert.deepEqual(next.params, { id: arjun.id, request: true });
  // On a Ready sheet, the request goes to the first awaiting lead instead.
  assert.deepEqual(answerLeadsQuery({ kind: 'request', intent: 'SEND_CONSENT_REQUEST' }, { ...ctx, openId: leads[0]!.id }).params, { id: sneha.id, request: true });
});

test('named lead: Ready opens; locked and unknown names get the same line (nothing confirmed)', () => {
  const ok = answerLeadsQuery({ kind: 'open', intent: 'OPEN_LEAD', name: 'rahul' }, ctx);
  assert.deepEqual(ok.params, { id: leads[0]!.id });
  for (const name of ['sneha', 'sneha joshi', 'arjun', 'meera', 'zubin']) {
    const a = answerLeadsQuery({ kind: 'open', intent: 'OPEN_LEAD', name }, ctx);
    assert.equal(a.say, 'Us lead ka naam consent ke baad hi dikhega.', name);
    assert.deepEqual(a.params, { filter: 'all' });
    assert.ok(!JSON.stringify(a).toLowerCase().includes(name.split(' ')[0]!), name);
  }
});

test('server intents are honoured; other features keep their phrases', () => {
  assert.equal(leadsQueryFor({ intent: 'SHOW_UPGRADE_LEADS', transcript: 'kuch bhi' })?.kind, 'list');
  for (const t of ['mera paisa kahan hai', 'kaunsi file atki hai', 'alerts dikhao', 'payout statement dikhao', 'short payment kahan hai', 'Ramesh ka loan kahan tak pahuncha', 'aaj kitne approve hue', 'proceed', 'aage chaliye', 'open Rahul Sharma']) {
    assert.equal(parseLeadsQuery(t), null, t);
  }
  for (const t of ['upgrade leads dikhao', 'ready leads dikhao', 'consent request bhejo', 'Rahul ka lead kholo', 'pre-approved leads']) {
    assert.equal(parseMoneyQuery(t), null, `money: ${t}`);
    assert.equal(parseAlertsQuery(t), null, `alerts: ${t}`);
    assert.equal(parsePayoutQuery(t, false), null, `payout: ${t}`);
    assert.equal(parseStatusQuery(t), null, `status: ${t}`);
    assert.equal(isAdvancePhrase(t), false, `advance: ${t}`);
  }
});
