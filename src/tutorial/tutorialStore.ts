import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { secureStorage } from '../utils/secureStorage';
import { screenToShort, type ShortId } from './shortMap';
import { type NudgeTrigger, StuckDetector } from './stuckDetector';

/**
 * Tutorial state shared by the Help screen, the full-screen player host, Zippy's nudge bubble and
 * Profile's toggle (v1.3.0). Tiny external store (no provider). Persisted in secure storage
 * (localStorage on web):
 *  - watched shorts           firstgo.tutorial.watched.v130   (JSON string[])
 *  - introduced screens       firstgo.tutorial.visited.v130   (first-visit offer already made)
 *  - "don't show again here"  firstgo.tutorial.dontshow.v130
 *  - nudges toggle            firstgo.tutorial.nudges.v130    ('on' | 'off'; missing = on)
 */
const K_WATCHED = 'firstgo.tutorial.watched.v130';
const K_VISITED = 'firstgo.tutorial.visited.v130';
const K_DONTSHOW = 'firstgo.tutorial.dontshow.v130';
const K_NUDGES = 'firstgo.tutorial.nudges.v130';

export type TutorialSnapshot = {
  hydrated: boolean;
  watched: ReadonlySet<string>;
  nudgesEnabled: boolean;
  /** Zippy's "drop a short" bubble, when one is up. */
  nudge: (NudgeTrigger & { id: number }) | null;
  /** Short playing in the global full-screen player (TutorialPlayerHost), if any. */
  playing: ShortId | null;
};

let snap: TutorialSnapshot = { hydrated: false, watched: new Set(), nudgesEnabled: true, nudge: null, playing: null };
const listeners = new Set<() => void>();
const emit = (next: Partial<TutorialSnapshot>) => { snap = { ...snap, ...next }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const getSnapshot = () => snap;

export function useTutorialState(): TutorialSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

let visited = new Set<string>();
let dontShow = new Set<string>();

const saveSet = (key: string, s: ReadonlySet<string>) => { secureStorage.set(key, JSON.stringify([...s])).catch(() => { /* non-critical */ }); };
const loadSet = async (key: string): Promise<Set<string>> => {
  try {
    const raw = await secureStorage.get(key);
    const v = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch { return new Set(); }
};

export const detector = new StuckDetector({
  shortFor: screenToShort,
  onIntroduced: (screen) => { visited.add(screen); saveSet(K_VISITED, visited); },
});
// Off until the persisted sets are loaded (hydrate), so a first-visit offer never uses stale data.
detector.setEnabled(false);

/** Web screenshots only: `?nudge=1` pops the bubble for the current screen right away. */
export function webForcedNudge(): boolean {
  if (Platform.OS !== 'web') return false;
  try {
    const search = (globalThis as { location?: { search?: string } }).location?.search ?? '';
    return new URLSearchParams(search).get('nudge') === '1';
  } catch { return false; }
}

let nudgeSeq = 0;
let hydrating = false;

export const tutorials = {
  get state() { return snap; },

  /** Load the persisted sets once per launch. Nudges stay off until this finishes. */
  async hydrate() {
    if (snap.hydrated || hydrating) return;
    hydrating = true;
    const [w, v, d, n] = await Promise.all([loadSet(K_WATCHED), loadSet(K_VISITED), loadSet(K_DONTSHOW), secureStorage.get(K_NUDGES).catch(() => null)]);
    visited = v; dontShow = d;
    const enabled = n !== 'off';
    detector.setWatched(w); detector.setIntroduced(v); detector.setDontShow(d); detector.setEnabled(enabled);
    emit({ hydrated: true, watched: w, nudgesEnabled: enabled });
    // Re-enter the screen we are on, so its first-visit offer is scheduled with the loaded data.
    const cur = detector.currentScreen;
    if (cur) detector.navigate(cur, Date.now());
  },

  markWatched(id: ShortId) {
    if (snap.watched.has(id)) return;
    const w = new Set(snap.watched); w.add(id);
    detector.addWatched(id);
    saveSet(K_WATCHED, w);
    emit({ watched: w });
  },

  setNudgesEnabled(on: boolean) {
    detector.setEnabled(on);
    secureStorage.set(K_NUDGES, on ? 'on' : 'off').catch(() => {});
    emit({ nudgesEnabled: on, ...(on ? {} : { nudge: null }) });
  },

  // ---- Full-screen player (TutorialPlayerHost) ----
  play(id: ShortId) { emit({ playing: id }); },
  closePlayer() { if (snap.playing) emit({ playing: null }); },

  // ---- Nudge bubble ----
  showNudge(t: NudgeTrigger | null) {
    if (!t) return;
    detector.suppress('bubble', true, t.at);
    emit({ nudge: { ...t, id: ++nudgeSeq } });
  },
  /** "Not now", route change, or the bubble's player expanded to full screen. */
  dismissNudge() {
    if (!snap.nudge) return;
    detector.suppress('bubble', false, Date.now());
    emit({ nudge: null });
  },
  /** "Don't show again here": persist for the nudge's screen, then dismiss. */
  dontShowAgain(screen: string) {
    dontShow.add(screen);
    detector.addDontShow(screen);
    saveSet(K_DONTSHOW, dontShow);
    tutorials.dismissNudge();
  },
};

// ---- Global reporters (safe to call from anywhere) ----

/** Any touch / keystroke / scroll: restarts the idle clock. */
export function reportActivity() { detector.activity(Date.now()); }

/**
 * A validation error the dealer hit (invalid mobile, wrong OTP, EMI above the cap, failed upload…).
 * Two on the same screen within a minute → Zippy offers that screen's short.
 */
export function reportValidationError(screen?: string) {
  tutorials.showNudge(detector.validationError(Date.now(), screen));
}

/** Something that must not be interrupted is open (sheet, modal, player, voice, Undo toast). */
export function setNudgeSuppressed(key: string, on: boolean) {
  detector.suppress(key, on, Date.now());
}
