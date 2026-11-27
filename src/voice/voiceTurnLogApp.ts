/**
 * v1.4.2 app wiring for voice backtest logging (see voiceTurnLog.ts for the pure core and the rules).
 * useVoiceCommand.ts calls these with its Turn object; per-turn ids live in a WeakMap here so the hook's
 * Turn type is unchanged.
 */
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import appJson from '../../app.json';
import { secureStorage } from '../utils/secureStorage';
import { isVoiceConfigured, STT_BASE_URL } from './config';
import type { CommandExtras } from './sttClient';
import type { CommandContext, CommandResponse } from './types';
import { isOtpCommand } from './voiceLogic';
import { createVoiceTurnLog, isOtpTurn, newTurnId, type DeviceTurnRecord, type TurnLogPath } from './voiceTurnLog';

export const voiceTurnLog = createVoiceTurnLog({
  fetch: (url, init) => fetch(url, init),
  storage: secureStorage,
  baseUrl: () => (isVoiceConfigured() ? STT_BASE_URL : ''),
  platform: Platform.OS,
  appVersion: String((appJson as { expo?: { version?: string } }).expo?.version ?? ''),
});
// Load the hashed install id early so the first request already carries it.
void voiceTurnLog.deviceIdHash();

/** The parts of useVoiceCommand's Turn this module reads. */
type TurnLike = {
  ctx: CommandContext;
  otp: boolean;
  audioUri: string | null;
  wantCheck: boolean;
};

type TurnInfo = { turnId: string; deviceText?: string; deviceConfidence?: number };
const info = new WeakMap<object, TurnInfo>();

function infoFor(t: object): TurnInfo {
  let i = info.get(t);
  if (!i) { i = { turnId: newTurnId() }; info.set(t, i); }
  return i;
}

const otpTurn = (t: TurnLike, cmd?: CommandResponse | null) => t.otp || isOtpTurn({ expect: t.ctx.expect }) || (!!cmd && isOtpCommand(cmd));

/** Remember the phone recogniser's final text for this turn (sent with later requests). */
export function noteDeviceText(t: TurnLike, text: string, confidence: number | null | undefined): void {
  const i = infoFor(t);
  i.deviceText = text;
  i.deviceConfidence = typeof confidence === 'number' && Number.isFinite(confidence) ? confidence : undefined;
}

/** Extras for /command, /text, /stream bodies. OTP turns never carry the device transcript. */
export function turnExtras(t: TurnLike, path: TurnLogPath, base: CommandExtras = {}): CommandExtras {
  const i = infoFor(t);
  const otp = otpTurn(t);
  return {
    ...base,
    ...voiceTurnLog.meta({ turnId: i.turnId, path }),
    ...(!otp && i.deviceText ? { deviceTranscript: i.deviceText } : {}),
    ...(!otp && i.deviceConfidence !== undefined ? { deviceConfidence: i.deviceConfidence } : {}),
  };
}

/**
 * A turn the device decided (no /command as the primary): fire-and-forget POST /log. When the Whisper check runs
 * it uploads the clip itself under the same turnId, so the clip is only attached here when no check will run.
 */
export function logDeviceTurn(t: TurnLike, cmd: CommandResponse, outcome?: string): void {
  if (otpTurn(t, cmd)) return;
  const i = infoFor(t);
  const uri = !t.wantCheck ? t.audioUri : null;
  void (async () => {
    let audioBase64: string | undefined;
    if (uri) { try { audioBase64 = await new File(uri).base64(); } catch { /* clip optional */ } }
    const rec: DeviceTurnRecord = {
      turnId: i.turnId,
      path: t.wantCheck ? 'device+check' : 'device',
      deviceTranscript: i.deviceText ?? cmd.transcript,
      ...(i.deviceConfidence !== undefined ? { deviceConfidence: i.deviceConfidence } : {}),
      transcript: cmd.transcript,
      intent: cmd.intent,
      score: cmd.score,
      ...(cmd.confidenceBand ? { band: cmd.confidenceBand } : {}),
      ...(cmd.matcher || cmd.method ? { method: cmd.matcher ?? cmd.method } : {}),
      ...(cmd.candidates?.length ? { candidates: cmd.candidates.map((c) => ({ intent: c.intent, score: c.score, phrase: c.phrase })) } : {}),
      ...(t.ctx.screen ? { screen: t.ctx.screen } : {}),
      ...(t.ctx.context?.route ? { context: { route: t.ctx.context.route } } : {}),
      ...(outcome ? { outcome } : {}),
      ...(audioBase64 ? { audioBase64, mimeType: 'audio/wav' } : {}),
    };
    await voiceTurnLog.postDeviceTurn(rec);
  })().catch(() => {});
}

/** Cheap after-the-fact outcome (e.g. the dealer confirmed a preview): a /log line with turnId + outcome only. */
export function logTurnOutcome(t: TurnLike, outcome: string): void {
  if (otpTurn(t)) return;
  void voiceTurnLog.postDeviceTurn({ turnId: infoFor(t).turnId, outcome }).catch(() => {});
}
