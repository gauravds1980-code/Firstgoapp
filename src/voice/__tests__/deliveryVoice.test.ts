/**
 * v1.5.0 Feature 12 delivery creatives by voice: the phone's reading of the spec (f) phrases, where each one may act,
 * that it never ticks the consent box, and that the shared cue sentences and the other features' phrases are untouched.
 * Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deliveryLocalCommand, deliveryTarget, parseDeliveryQuery } from '../deliveryVoice';
import { parseAlertsQuery } from '../alertsVoice';
import { parseMoneyQuery } from '../moneyVoice';
import { parsePayoutQuery } from '../payoutVoice';
import { CUE_CASES } from './cueSentences';

const kind = (t: string) => parseDeliveryQuery(t)?.kind ?? null;

test('spec (f) phrases', () => {
  const cases: [string, string][] = [
    ['consent sunao', 'listen'], ['photo lo', 'shoot'], ['delivery photo lo', 'shoot'], ['take delivery photo', 'shoot'],
    ['dobara lo', 'retake'], ['photo theek hai', 'use'], ['naam sirf pehla', 'nameFirst'], ['naam ke saath initial', 'nameInitial'],
    ['banner banao', 'banner'], ['poster print karo', 'print'], ['meri videos dikhao', 'myCreatives'], ['post karo', 'post'],
    ['share karo', 'share'], ['download karo', 'download'], ['Ramesh ka video', 'openVideo'],
  ];
  for (const [t, k] of cases) assert.equal(kind(t), k, t);
  assert.equal(parseDeliveryQuery('Ramesh ka video')!.name, 'Ramesh');
  assert.equal(parseDeliveryQuery('take delivery photo')!.delivery, true);
});

test('nothing ticks the consent box by voice', () => {
  for (const t of ['consent tick karo', 'I agree', 'haan main agree karta hoon', 'tick karo', 'full name bhi tick karo']) {
    const q = parseDeliveryQuery(t);
    assert.ok(!q || q.kind === 'nameFull', t);
    if (q) assert.equal(deliveryTarget(q, 'SearchMobile'), null, `${t} must not act on the OTP screen`);
  }
});

test('scope: screen-bound phrases act only on their screen; "meri videos" anywhere outside the loan journey', () => {
  const at = (t: string, screen: string) => deliveryTarget(parseDeliveryQuery(t)!, screen);
  assert.equal(at('photo lo', 'Home'), null);
  // v1.5.13 (video flow separate from loan onboarding): "photo lo" on Docs no longer opens the delivery camera (was
  // DeliveryPhoto / dv_shoot), and "delivery photo lo" on Disbursal no longer opens it either (was DeliveryPhoto).
  // They take the shot only while the delivery camera itself is open.
  // v1.5.14: "photo lo" on Docs opens the loan's own document camera (Docs filter delivery_photo → DocPhoto), never the
  // video flow's DeliveryPhoto (v1.5.13: null).
  assert.deepEqual(at('photo lo', 'Docs'), { route: 'Docs', filter: 'delivery_photo' });
  assert.deepEqual(at('photo lo', 'DocPhoto'), { route: 'DocPhoto', filter: 'dv_shoot' });
  assert.equal(at('delivery photo lo', 'Disbursal'), null);
  assert.equal(at('delivery photo lo', 'Home'), null);
  assert.deepEqual(at('photo lo', 'DeliveryPhoto'), { route: 'DeliveryPhoto', filter: 'dv_shoot' });
  assert.equal(at('post karo', 'Home'), null);
  assert.equal(at('post karo', 'VideoPlayer')!.filter, 'dv_post');
  assert.equal(at('consent sunao', 'Home'), null);
  // v1.5.13: the photo / video consent box left the loan OTP step, so "consent sunao" there does nothing (was dv_listen).
  assert.equal(at('consent sunao', 'SearchMobile'), null);
  assert.equal(at('meri videos dikhao', 'Home')!.route, 'MyCreatives');
  assert.deepEqual(at('Ramesh ka video', 'Payouts'), { route: 'VideoPlayer', filter: 'dv_openVideo', name: 'Ramesh' });
  assert.equal(deliveryTarget(parseDeliveryQuery('meri videos dikhao')!, 'Home', false), null, 'signed out');
});

test('local command shape: navigate with the filter and the spoken name', () => {
  const c = deliveryLocalCommand('Ramesh ka video', { route: 'VideoPlayer', filter: 'dv_openVideo', name: 'Ramesh' });
  assert.equal(c.intent, 'DELIVERY_CREATIVE');
  assert.deepEqual(c.action, { type: 'navigate', route: 'VideoPlayer', filter: 'dv_openVideo', customerName: 'Ramesh' });
  assert.equal(c.slots?.customerName, 'Ramesh');
});

test('other features keep their phrases', () => {
  for (const t of ['alerts dikhao', 'mera paisa kahan hai', 'short payment kahan hai', 'payouts dikhao', 'Ramesh ka loan kahan tak pahuncha', 'offer dikhao', 'aage chalo']) {
    assert.equal(kind(t), null, t);
  }
  for (const t of ['meri videos dikhao', 'post karo', 'photo lo']) {
    assert.equal(parseAlertsQuery(t), null, t);
    assert.equal(parseMoneyQuery(t), null, t);
    assert.equal(parsePayoutQuery(t, false), null, t);
  }
});

test('the shared cue sentences are not taken by the delivery parser', () => {
  const stolen = CUE_CASES.filter((c) => !/DELIVERY|PHOTO/.test(c.e) && parseDeliveryQuery(c.t)).map((c) => `${c.t} (${c.e})`);
  assert.deepEqual(stolen, []);
});
