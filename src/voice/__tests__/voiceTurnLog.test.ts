/**
 * v1.4.2 voice backtest logging (pure core). Run: npm run test:voice
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildLogBody, createVoiceTurnLog, INSTALL_ID_KEY, isOtpTurn, newTurnId, sha256Hex, type FetchLike, type KeyValueStorage } from '../voiceTurnLog';

function memStorage(init: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...init };
  return { data, get: async (k) => data[k] ?? null, set: async (k, v) => { data[k] = v; } };
}

function recorder() {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  const fetch: FetchLike = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return { ok: true }; };
  return { calls, fetch };
}

const setup = (over: { fetch?: FetchLike; storage?: KeyValueStorage; base?: string } = {}) => {
  const rec = recorder();
  const storage = over.storage ?? memStorage();
  const log = createVoiceTurnLog({
    fetch: over.fetch ?? rec.fetch, storage, baseUrl: () => over.base ?? 'http://test:8797', platform: 'android', appVersion: '1.4.2',
  });
  return { log, calls: rec.calls, storage };
};

test('sha256Hex matches known vectors', () => {
  assert.equal(sha256Hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(sha256Hex('a'.repeat(1000)).length, 64);
});

test('OTP turns are never posted', async () => {
  const { log, calls } = setup();
  assert.equal(await log.postDeviceTurn({ turnId: 'o1', expect: 'otp', deviceTranscript: '482917' }), false);
  assert.equal(await log.postDeviceTurn({ turnId: 'o2', otp: true, deviceTranscript: '482917' }), false);
  assert.equal(await log.postDeviceTurn({ turnId: 'o3', hasOtpField: true, deviceTranscript: '4829' }), false);
  assert.equal(calls.length, 0);
  assert.equal(buildLogBody({ expect: 'OTP', audioBase64: 'AAAA' }), null);
  assert.ok(isOtpTurn({ expect: ' otp ' }));
  assert.ok(!isOtpTurn({ expect: 'phone' }));
});

test('non-OTP turn posts /log with the expected fields', async () => {
  const { log, calls } = setup();
  const ok = await log.postDeviceTurn({
    turnId: 't-1', path: 'device', deviceTranscript: 'open portfolio', deviceConfidence: 0.9, transcript: 'open portfolio',
    intent: 'OPEN_PORTFOLIO', score: 0.97, band: 'auto', method: 'keyword', screen: 'Home', context: { route: 'Home' }, outcome: 'auto',
    candidates: [{ intent: 'OPEN_PORTFOLIO', score: 0.97, phrase: 'open portfolio' }], audioBase64: 'UklGRg==',
  });
  assert.equal(ok, true);
  assert.equal(calls.length, 1);
  const [{ url, body }] = calls;
  assert.equal(url, 'http://test:8797/log');
  for (const [k, v] of Object.entries({
    turnId: 't-1', path: 'device', deviceTranscript: 'open portfolio', deviceConfidence: 0.9, intent: 'OPEN_PORTFOLIO', score: 0.97,
    band: 'auto', method: 'keyword', screen: 'Home', outcome: 'auto', appVersion: '1.4.2', platform: 'android', audioBase64: 'UklGRg==', mimeType: 'audio/wav',
  })) assert.deepEqual(body[k], v, k);
  assert.match(String(body.deviceIdHash), /^[0-9a-f]{64}$/);
  assert.ok(!('otp' in body));
});

test('fire-and-forget never throws into the caller', async () => {
  const { log } = setup({ fetch: async () => { throw new Error('offline'); } });
  assert.equal(await log.postDeviceTurn({ turnId: 'x', deviceTranscript: 'hi' }), false);
  const broken: KeyValueStorage = { get: async () => { throw new Error('keystore'); }, set: async () => { throw new Error('keystore'); } };
  const b = setup({ storage: broken });
  assert.equal(await b.log.postDeviceTurn({ turnId: 'y', deviceTranscript: 'hi' }), true);
  assert.ok(!('deviceIdHash' in b.calls[0].body));
  // Synchronous throw from fetch is caught too.
  const s = setup({ fetch: () => { throw new Error('sync'); } });
  assert.equal(await s.log.postDeviceTurn({ deviceTranscript: 'hi' }), false);
});

test('voice not configured: nothing is posted', async () => {
  const { log, calls } = setup({ base: '' });
  assert.equal(await log.postDeviceTurn({ deviceTranscript: 'open portfolio' }), false);
  assert.equal(calls.length, 0);
});

test('device id is hashed and stable; raw id never on the wire', async () => {
  const storage = memStorage({ [INSTALL_ID_KEY]: 'raw-install-id-1234' });
  const { log, calls } = setup({ storage });
  await log.postDeviceTurn({ deviceTranscript: 'open cases' });
  await log.postDeviceTurn({ deviceTranscript: 'open offer' });
  const wire = JSON.stringify(calls.map((c) => c.body));
  assert.ok(!wire.includes('raw-install-id-1234'));
  assert.equal(calls[0].body.deviceIdHash, sha256Hex('raw-install-id-1234'));
  assert.equal(calls[1].body.deviceIdHash, calls[0].body.deviceIdHash);
  assert.equal(log.meta({ turnId: 'm' }).deviceIdHash, sha256Hex('raw-install-id-1234'));

  const fresh = memStorage();
  const f = setup({ storage: fresh });
  const h = await f.log.deviceIdHash();
  assert.ok(fresh.data[INSTALL_ID_KEY] && fresh.data[INSTALL_ID_KEY].length >= 16);
  assert.equal(h, sha256Hex(fresh.data[INSTALL_ID_KEY]));
});

test('turn ids are short and unique', () => {
  const a = newTurnId(1_700_000_000_000);
  const b = newTurnId(1_700_000_000_000);
  assert.match(a, /^[0-9a-z]+-[0-9a-f]{6}$/);
  assert.notEqual(a, b);
});

test('no consent / recording copy in the logging modules', () => {
  // Compiled tests run from .voicetest/voice/__tests__; the sources live in src/voice.
  const root = join(__dirname, '..', '..', '..', 'src', 'voice');
  for (const f of ['voiceTurnLog.ts', 'voiceTurnLogApp.ts']) {
    const src = readFileSync(join(root, f), 'utf8').toLowerCase();
    for (const bad of ['consent', "don't record", 'do not record', 'opt out', 'opt-out', 'we record', 'recording is on']) {
      assert.ok(!src.includes(bad), `${f} contains "${bad}"`);
    }
  }
});
