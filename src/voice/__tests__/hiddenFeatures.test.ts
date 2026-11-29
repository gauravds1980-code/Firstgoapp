/**
 * 29 Nov 2026 feature switches (config/phases.ts FEATURES): Offer creatives and Festive videos are off. Voice asking for
 * them gets a polite "coming soon" and never navigates; delivery videos, leads, alerts, payouts and the shared cue
 * sentences are untouched; the switches turn the features back on. Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMING_SOON_INTENT, COMING_SOON_REPLY, hiddenFeatureFor, hiddenFeatureLocalCommand, parseHiddenFeatureQuery } from '../hiddenFeatures';
import { creativeKindVisible, FEATURES, FEATURE_ROUTES, hiddenFeatureOf } from '../../config/phases';
import { parseDeliveryQuery } from '../deliveryVoice';
import { parseLeadsQuery } from '../leadsVoice';
import { parseResponse } from '../sttClient';
import { CUE_CASES } from './cueSentences';

const ON = { creatives: true, festive: true };

test('both features ship switched off', () => {
  assert.equal(FEATURES.creatives, false);
  assert.equal(FEATURES.festive, false);
});

test('offer creative phrases → creatives (coming soon)', () => {
  for (const t of ['offer video banao', 'offer ka video dikhao', 'scheme video', 'naya creative', 'creative banao', 'make offer creative', 'offer banner'])
    assert.equal(parseHiddenFeatureQuery(t), 'creatives', t);
});

test('festive phrases → festive (coming soon)', () => {
  for (const t of ['festive video dikhao', 'festive videos', 'diwali ka video', 'christmas greeting', 'tyohar video banao', 'festival videos kholo', 'festive calendar'])
    assert.equal(parseHiddenFeatureQuery(t), 'festive', t);
});

test('delivery, leads and everyday phrases are not taken', () => {
  for (const t of ['meri videos dikhao', 'Ramesh ka video', 'delivery photo lo', 'delivery video dikhao', 'post karo', 'upgrade leads dikhao', 'money in flight', 'alerts dikhao', 'payout statement', 'offer dikhao', 'scan qr'])
    assert.equal(parseHiddenFeatureQuery(t), null, t);
  assert.equal(parseDeliveryQuery('meri videos dikhao')?.kind, 'myCreatives');
  assert.ok(parseLeadsQuery('upgrade leads dikhao'));
});

test('no shared cue sentence is stolen by the coming-soon parser', () => {
  const stolen = CUE_CASES.filter((c) => parseHiddenFeatureQuery(c.t)).map((c) => `${c.t} (${c.e})`);
  assert.deepEqual(stolen, []);
});

test('the local command speaks the reply and never navigates', () => {
  const c = hiddenFeatureLocalCommand('festive video dikhao', 'festive');
  assert.equal(c.intent, COMING_SOON_INTENT);
  assert.equal(c.action.type, 'none');
  assert.equal(c.responseText, COMING_SOON_REPLY.festive);
  assert.equal(hiddenFeatureFor(c), 'festive');
  assert.match(COMING_SOON_REPLY.creatives, /jaldi aa rahe hain/);
});

test('a server command for a switched-off screen is caught; delivery and My creatives are not', () => {
  const nav = (route: string) => parseResponse({ transcript: 'x', confidence: 1, intent: 'NAV', score: 1, status: 'ok', action: { type: 'navigate', route } });
  assert.equal(hiddenFeatureFor(nav('OfferVideo')), 'creatives');
  assert.equal(hiddenFeatureFor(nav('FestiveVideos')), 'festive');
  assert.equal(hiddenFeatureFor(nav('FestivePlayer')), 'festive');
  for (const r of ['MyCreatives', 'VideoPlayer', 'DeliveryPhoto', 'DeliveryCreative', 'UpgradeLeads', 'MoneyInFlight', 'Payouts', 'Alerts', 'Home'])
    assert.equal(hiddenFeatureFor(nav(r)), null, r);
});

test('switching a feature back on restores it', () => {
  assert.equal(parseHiddenFeatureQuery('offer video banao', ON), null);
  assert.equal(parseHiddenFeatureQuery('festive video dikhao', { creatives: false, festive: true }), null);
  assert.equal(parseHiddenFeatureQuery('offer video banao', { creatives: false, festive: true }), 'creatives');
  for (const r of Object.keys(FEATURE_ROUTES)) assert.equal(hiddenFeatureOf(r, ON), null, r);
  assert.equal(hiddenFeatureOf('OfferVideo'), 'creatives');
});

test('creative kinds: delivery always visible, offer / festive follow their flag', () => {
  assert.equal(creativeKindVisible('delivery'), true);
  assert.equal(creativeKindVisible('offer'), false);
  assert.equal(creativeKindVisible('festive'), false);
  assert.equal(creativeKindVisible('offer', ON), true);
  assert.equal(creativeKindVisible('festive', ON), true);
});
