/**
 * v1.4.2 voice backtest logging (pure core; no React Native imports so `npm run test:voice` can run it).
 *
 * - Server-path requests (/command, /text, /stream) carry turn metadata (turnId, appVersion, platform, path,
 *   deviceTranscript, deviceConfidence, deviceIdHash) — see `CommandExtras` in sttClient.ts.
 * - Turns the phone recogniser handled fully on the device are uploaded fire-and-forget to POST /log.
 * - OTP turns are never posted to /log, and OTP text never goes into a /log body.
 * - The device id on the wire is sha256(random install id); the raw id stays in secure storage.
 * Masking (digit runs, names, phones) is done by the server, which is the source of truth. The server's
 * VOICE_LOG setting is the only on/off switch.
 */

export type TurnLogPath = 'device' | 'server' | 'device+check';

/** Turn metadata sent with server requests and /log. All optional (old servers ignore unknown keys). */
export type TurnMeta = {
  turnId?: string;
  appVersion?: string;
  platform?: string;
  path?: TurnLogPath;
  deviceTranscript?: string;
  deviceConfidence?: number;
  outcome?: string;
  deviceIdHash?: string;
};

export type DeviceTurnRecord = TurnMeta & {
  transcript?: string;
  intent?: string;
  score?: number;
  band?: string;
  method?: string;
  candidates?: { intent: string; score?: number; phrase?: string }[];
  screen?: string;
  context?: { route?: string };
  timings?: Record<string, number>;
  /** Base64 clip (optional). Dropped for OTP turns. */
  audioBase64?: string;
  mimeType?: string;
  expect?: string;
  /** The turn's own OTP flag (expect=otp at press time). */
  otp?: boolean;
  hasOtpField?: boolean;
};

export type KeyValueStorage = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
};

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<unknown>;

export type TurnLogDeps = {
  fetch: FetchLike;
  storage: KeyValueStorage;
  /** `${STT_BASE_URL}` or '' when voice is not configured (then nothing is posted). */
  baseUrl: () => string;
  platform: string;
  appVersion: string;
  random?: () => number;
};

export const INSTALL_ID_KEY = 'firstgo.voice.installId';

// ---- sha256 (pure; no native crypto dependency) ---------------------------------

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else { out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
  }
  return out;
}

/** Hex sha256 of a UTF-8 string. */
export function sha256Hex(input: string): string {
  const bytes = utf8(input);
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 0x100000000);
  for (const v of [hi, bitLen >>> 0]) bytes.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, '0')).join('');
}

// ---- ids --------------------------------------------------------------------------

const randHex = (n: number, random: () => number) => Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join('');

/** Short unique turn id (also the server-side clip name). */
export function newTurnId(nowMs: number = Date.now(), random: () => number = Math.random): string {
  return `${nowMs.toString(36)}-${randHex(6, random)}`;
}

// ---- OTP --------------------------------------------------------------------------

export function isOtpTurn(r: { expect?: string; otp?: boolean; hasOtpField?: boolean }): boolean {
  return r.otp === true || r.hasOtpField === true || (r.expect ?? '').trim().toLowerCase() === 'otp';
}

/** JSON body for POST /log, or null for OTP turns (never posted). Drops empty keys. */
export function buildLogBody(rec: DeviceTurnRecord): Record<string, unknown> | null {
  if (isOtpTurn(rec)) return null;
  const { otp: _otp, hasOtpField: _h, audioBase64, mimeType, candidates, ...rest } = rec;
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined && v !== null && v !== '') body[k] = v;
  if (candidates?.length) body.candidates = candidates.slice(0, 5).map((c) => ({ intent: c.intent, score: c.score, phrase: c.phrase }));
  if (audioBase64) { body.audioBase64 = audioBase64; body.mimeType = mimeType ?? 'audio/wav'; }
  return body;
}

// ---- logger -----------------------------------------------------------------------

export function createVoiceTurnLog(deps: TurnLogDeps) {
  const random = deps.random ?? Math.random;
  let hashPromise: Promise<string | undefined> | null = null;
  let hashCached: string | undefined;

  /** sha256 hex of the persisted random install id (created on first use). Never rejects. */
  function deviceIdHash(): Promise<string | undefined> {
    if (!hashPromise) {
      hashPromise = (async () => {
        try {
          let id = await deps.storage.get(INSTALL_ID_KEY);
          if (!id) {
            id = randHex(32, random);
            await deps.storage.set(INSTALL_ID_KEY, id);
          }
          hashCached = sha256Hex(id);
          return hashCached;
        } catch {
          hashPromise = null; // try again next time
          return undefined;
        }
      })();
    }
    return hashPromise;
  }

  /** Cached hash for synchronous request building (undefined until the first load finishes). */
  function deviceIdHashSync(): string | undefined {
    if (hashCached === undefined) void deviceIdHash();
    return hashCached;
  }

  /** Base metadata for a server request or a /log record. */
  function meta(m: TurnMeta = {}): TurnMeta {
    const out: TurnMeta = { appVersion: deps.appVersion, platform: deps.platform, ...m };
    const h = m.deviceIdHash ?? deviceIdHashSync();
    if (h) out.deviceIdHash = h;
    return out;
  }

  /**
   * Fire-and-forget POST /log. Resolves true when sent, false when skipped (OTP, voice not configured) or on any
   * error. Never rejects, so callers can `void postDeviceTurn(...)` on the UI path.
   */
  async function postDeviceTurn(rec: DeviceTurnRecord): Promise<boolean> {
    try {
      const base = deps.baseUrl();
      if (!base) return false;
      const body = buildLogBody({ ...meta({}), ...rec, deviceIdHash: rec.deviceIdHash ?? (await deviceIdHash()) });
      if (!body) return false;
      await deps.fetch(`${base}/log`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      });
      return true;
    } catch {
      return false;
    }
  }

  return { deviceIdHash, deviceIdHashSync, meta, postDeviceTurn };
}

export type VoiceTurnLog = ReturnType<typeof createVoiceTurnLog>;
