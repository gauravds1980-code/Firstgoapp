/**
 * Streaming catalogue: URL building, alias table, remote manifest merge, source fallback, probe. Pure Node.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSET_ALIAS, BUILTIN_AVAILABLE_ASSETS, assetIdFor, buildCatalog, classifyProbe, condenseManifest, joinUrl, nextSourceIndex,
  normalizeBase, parseRemoteManifest, sourcesFor, tutorialPaths, tutorialUrls,
} from '../catalog';

const BASE = 'https://example.test/tutorial';

test('URLs: base + relative paths with the server-side names', () => {
  assert.equal(normalizeBase(' https://x.test/tutorial/// '), 'https://x.test/tutorial');
  assert.equal(joinUrl(`${BASE}/`, '/posters/a.jpg'), `${BASE}/posters/a.jpg`);
  assert.equal(joinUrl(BASE, 'https://cdn.test/a.mp4'), 'https://cdn.test/a.mp4');
  assert.deepEqual(tutorialUrls(BASE, 'mandate'), {
    hls: `${BASE}/hls/mandate/master.m3u8`, mp4: `${BASE}/mandate.mp4`, poster: `${BASE}/posters/mandate.jpg`,
    thumb: `${BASE}/posters/mandate-thumb.jpg`, vtt: `${BASE}/mandate.vtt`,
  });
});

test('alias: scan-offer streams sample-scan-qr until its own render exists', () => {
  assert.equal(ASSET_ALIAS['scan-offer'], 'sample-scan-qr');
  assert.equal(assetIdFor('scan-offer'), 'sample-scan-qr');
  assert.equal(assetIdFor('mandate'), 'mandate');
  assert.equal(tutorialPaths('scan-offer').mp4, 'sample-scan-qr.mp4');
  assert.equal(tutorialPaths('scan-offer').hls, 'hls/sample-scan-qr/master.m3u8');
  assert.equal(tutorialPaths('scan-offer').thumb, 'posters/sample-scan-qr-thumb.jpg');
});

test('no manifest: only built-in known assets are available, the rest are coming soon', () => {
  const c = buildCatalog(null);
  const avail = c.filter((i) => i.availability === 'available').map((i) => i.id);
  assert.deepEqual(avail, ['scan-offer']);
  assert.ok(BUILTIN_AVAILABLE_ASSETS.has('sample-scan-qr'));
  assert.equal(c.find((i) => i.id === 'mandate')?.availability, 'missing');
  assert.equal(c.length, 12);
  assert.ok(c.every((i) => i.builtin));
});

test('manifest: parses JSON, rejects the tunnel HTML fallback and bad shapes', () => {
  assert.equal(parseRemoteManifest('<!doctype html><html>…', 'text/html'), null);
  assert.equal(parseRemoteManifest('<!doctype html>'), null);
  assert.equal(parseRemoteManifest('{"items": 3}'), null);
  assert.equal(parseRemoteManifest('{nope'), null);
  const m = parseRemoteManifest(JSON.stringify({ version: 2, items: [{ id: 'mandate', durationSec: 17.2, mp4: 'mandate.mp4' }, { id: 5 }, { title: 'x' }] }), 'application/json');
  assert.deepEqual(m, { version: 2, items: [{ id: 'mandate', title: undefined, durationSec: 17.2, mp4: 'mandate.mp4', hls: undefined, poster: undefined, thumb: undefined, vtt: undefined }] });
});

test('manifest merge: availability, durations and paths from the server; new shorts appended; drafts hidden', () => {
  const m = parseRemoteManifest(JSON.stringify({ items: [
    { id: 'sample-scan-qr', durationSec: 21, title: 'Sample' },
    { id: 'promo-draft', durationSec: 40 },
    { id: 'mandate', durationSec: 17, poster: 'posters/mandate-v2.jpg' },
    { id: 'rc-upload', title: 'RC upload', durationSec: 12 },
  ] }))!;
  const c = buildCatalog(m);
  const byId = Object.fromEntries(c.map((i) => [i.id, i]));
  assert.equal(byId.mandate!.availability, 'available');
  assert.equal(byId.mandate!.durationSec, 17);
  assert.equal(byId.mandate!.paths.poster, 'posters/mandate-v2.jpg');
  assert.equal(byId['scan-offer']!.availability, 'available');
  assert.equal(byId['scan-offer']!.durationSec, 21, 'the length of the aliased file that actually plays');
  assert.equal(byId.esign!.durationSec, 15, 'unlisted: planned length');
  assert.equal(byId.esign!.availability, 'missing', 'listed nowhere → coming soon');
  assert.equal(byId['promo-draft'], undefined);
  assert.equal(byId['sample-scan-qr'], undefined, 'alias targets are not duplicated');
  assert.equal(byId['rc-upload']!.builtin, false);
  assert.equal(byId['rc-upload']!.paths.mp4, 'rc-upload.mp4');
  assert.ok(condenseManifest(m).length < 2048, 'cached copy fits secure storage');
});

test('sources: HLS then MP4 on native (cache where supported), MP4 only on web', () => {
  const urls = { hls: `${BASE}/hls/a/master.m3u8`, mp4: `${BASE}/a.mp4` };
  assert.deepEqual(sourcesFor(urls, 'android').map((s) => [s.kind, s.useCaching]), [['hls', true], ['mp4', true]]);
  assert.deepEqual(sourcesFor(urls, 'ios').map((s) => [s.kind, s.useCaching]), [['hls', false], ['mp4', true]]);
  assert.deepEqual(sourcesFor(urls, 'web').map((s) => s.kind), ['mp4']);
  assert.equal(nextSourceIndex(0, 2), 1, 'HLS failed → MP4');
  assert.equal(nextSourceIndex(1, 2), null, 'MP4 failed → give up (probe decides)');
  assert.equal(nextSourceIndex(0, 1), null);
});

test('probe: HTML / 404 = coming soon, network / timeout = offline, video types = video', () => {
  assert.equal(classifyProbe({ ok: true, status: 200, contentType: 'text/html; charset=utf-8' }), 'missing');
  assert.equal(classifyProbe({ ok: false, status: 404 }), 'missing');
  assert.equal(classifyProbe({ error: 'network' }), 'offline');
  assert.equal(classifyProbe({ error: 'timeout' }), 'offline');
  assert.equal(classifyProbe({ error: 'cors' }), 'unknown');
  assert.equal(classifyProbe({ ok: true, status: 206, contentType: 'video/mp4' }), 'video');
  assert.equal(classifyProbe({ ok: true, status: 200, contentType: 'application/vnd.apple.mpegurl' }), 'video');
  assert.equal(classifyProbe({ ok: true, status: 206, contentType: 'application/octet-stream' }), 'video');
  assert.equal(classifyProbe({ ok: false, status: 503 }), 'unknown');
});
