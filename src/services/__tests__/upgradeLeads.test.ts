/**
 * v1.5.0 Feature 8 — pre-approved upgrade leads, pure logic: the 1111 walkthrough table (spec §f), consent states,
 * masking (no name / mobile on a locked lead), search only on unlocked leads, chip counts, Home hero, share caption
 * (rate + fees + consent ref), tester approve / withdraw, expiry, other logins. Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mockDealerProfile } from '../dealer';
import {
  applyLeadFilter, EMPTY_LEADS_LOCAL, homeHero, leadFilterCounts, leadsFor, leadsSummaryLine, leadTotals, LeadsLocal, readyLeadsLine, searchLeads,
  shareCaption, sortLeads, stateOf, viewOf,
} from '../upgradeLeads';

const login = (m: string) => leadsFor(m, mockDealerProfile(m).profile);
const L = login('9000001111');
const withLocal = (p: Partial<LeadsLocal>): LeadsLocal => ({ ...EMPTY_LEADS_LOCAL, ...p });

test('1111: 5 leads in All (Blocked excluded), 3 ready, 2 awaiting, 0 contacted, 1 blocked', () => {
  assert.deepEqual(leadFilterCounts(L), { all: 5, ready: 3, awaiting: 2, contacted: 0, blocked: 1 });
  assert.equal(homeHero(leadTotals(L)), '5 upgrade leads · 3 ready to contact');
});

test('1111 list order and rows match the spec table', () => {
  const rows = sortLeads(applyLeadFilter(L, 'all')).map((l) => viewOf(l));
  assert.deepEqual(rows.map((r) => [r.title, r.caption, r.offer, r.amount, r.state]), [
    ['Rahul Sharma', 'Baner · ••••••1116', 'TW → Car upgrade', '₹8,50,000', 'ready'],
    ['Suresh Yadav', 'Aundh · ••••••1180', 'TW → Car upgrade', '₹6,20,000', 'ready'],
    ['Kavya Nair', 'Wakad · ••••••1182', 'Two-wheeler top-up', '₹35,000', 'ready'],
    ['Existing two-wheeler customer', 'Kothrud', 'Two-wheeler top-up', '₹45,000', 'awaiting'],
    ['Existing car customer', 'Baner', 'Car top-up', '₹2,00,000', 'awaiting'],
  ]);
  const blocked = applyLeadFilter(L, 'blocked').map((l) => viewOf(l));
  assert.deepEqual(blocked.map((r) => [r.title, r.caption, r.state]), [['Existing two-wheeler customer', 'Hadapsar', 'blocked']]);
});

test('locked views carry no name and no mobile; unlocked views only a masked mobile', () => {
  for (const l of L) {
    const v = JSON.stringify(viewOf(l));
    assert.ok(!v.includes(l.mobile), `full mobile leaked for ${l.id}`);
    if (!viewOf(l).unlocked) {
      for (const part of l.customer.split(' ')) assert.ok(!v.includes(part), `name leaked for ${l.id}`);
      assert.ok(!v.includes(l.mobile.slice(-4)), `mobile tail leaked for ${l.id}`);
    }
  }
});

test('search finds unlocked leads only (Sneha and Arjun stay hidden until consent)', () => {
  assert.deepEqual(searchLeads(L, 'rahul').map((l) => l.customer), ['Rahul Sharma']);
  assert.deepEqual(searchLeads(L, '1180').map((l) => l.customer), ['Suresh Yadav']);
  assert.deepEqual(searchLeads(L, '9822011116').map((l) => l.customer), ['Rahul Sharma']);
  for (const q of ['sneha', 'Sneha Joshi', '9822011189', '1189', 'arjun', '9822011192', 'meera', '1195']) assert.equal(searchLeads(L, q).length, 0, q);
  const sneha = L.find((l) => l.customer === 'Sneha Joshi')!;
  const approved = withLocal({ requested: { [sneha.id]: 'x' }, approved: { [sneha.id]: '2026-11-24T11:30:00' } });
  assert.deepEqual(searchLeads(L, 'sneha', approved).map((l) => l.customer), ['Sneha Joshi']);
  assert.equal(stateOf(sneha, approved), 'ready');
});

test('consent request keeps the lead Awaiting; approve → Ready; contact → Contacted; withdraw → Blocked', () => {
  const sneha = L.find((l) => l.customer === 'Sneha Joshi')!;
  const rahul = L[0]!;
  assert.equal(stateOf(sneha, withLocal({ requested: { [sneha.id]: 'x' } })), 'awaiting');
  assert.equal(stateOf(rahul, withLocal({ contacted: { [rahul.id]: 'x' } })), 'contacted');
  const w = withLocal({ withdrawn: { [rahul.id]: 'x' } });
  assert.equal(stateOf(rahul, w), 'blocked');
  assert.deepEqual(leadFilterCounts(L, w), { all: 4, ready: 2, awaiting: 2, contacted: 0, blocked: 2 });
});

test('expired offers: Kavya (valid till 1 Dec) is Expired on 2 Dec and locked', () => {
  const kavya = L.find((l) => l.customer === 'Kavya Nair')!;
  const late = new Date(2026, 11, 2, 10, 0);
  assert.equal(stateOf(kavya, EMPTY_LEADS_LOCAL, new Date(2026, 11, 1, 22, 0)), 'ready');
  assert.equal(stateOf(kavya, EMPTY_LEADS_LOCAL, late), 'expired');
  assert.equal(viewOf(kavya, EMPTY_LEADS_LOCAL, late).unlocked, false);
});

test('share caption carries amount, tenure, EMI, rate, fees and the consent ref; no full mobile', () => {
  const c = shareCaption(L[0]!, { name: 'Shree Auto Mall', branch: 'Baner, Pune' });
  for (const s of ['Hi Rahul', '₹8,50,000', '60 months', '₹17,650', '10.75% p.a.', 'Processing fee', 'CNS-PUN-0918-26111201', 'Shree Auto Mall, Baner', '5 Dec 2026']) assert.ok(c.includes(s), s);
  assert.ok(!c.includes('9822011116'));
});

test('spoken lines (Hinglish, spec §e)', () => {
  assert.equal(leadsSummaryLine(L), 'Paanch upgrade leads, teen ready to contact, do awaiting consent.');
  assert.equal(readyLeadsLine(L), 'Teen ready. Rahul Sharma, Suresh Yadav, Kavya Nair.');
});

test('other logins: Hero 2 TW top-ups (1 ready, 1 awaiting, no car), 2222 car, 3333 CV; 0000 / 9999 none', () => {
  const hero = login('9000004444');
  assert.deepEqual(leadFilterCounts(hero), { all: 2, ready: 1, awaiting: 1, contacted: 0, blocked: 0 });
  assert.ok(hero.every((l) => l.offer === 'twTopUp'));
  assert.ok(login('9000002222').every((l) => l.offer === 'carTopUp' || l.offer === 'carUpgrade'));
  assert.equal(login('9000002222').length, 2);
  assert.ok(login('9000003333').every((l) => l.offer === 'cvTopUp'));
  assert.equal(login('9000003333').length, 2);
  assert.equal(leadsFor('9000000000', mockDealerProfile('9000000000').profile).length, 0);
  assert.equal(leadsFor('9000009999', mockDealerProfile('9000009999').profile).length, 0);
  assert.equal(leadsFor('9000001111', null).length, 0);
});
