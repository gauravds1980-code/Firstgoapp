import type { ImageSourcePropType } from 'react-native';
import type { RootStackParamList } from '../navigation/types';
import { SCREEN_SHORT, SHORT_IDS, SHORT_INFO, screenToShort, type ScreenName, type ShortId, type ShortInfo } from './shortMap';

export { screenToShort, SHORT_IDS, type ShortId };

/**
 * In-app tutorial videos (v1.3.0). Bundled with the app, so they play offline.
 * PLACEHOLDERS for now: assets/tutorial/<id>.mp4 + <id>.jpg are replaced 1:1 by filename with the real
 * videos and thumbnails (see assets/tutorial/README.md). No code change needed beyond durationSec.
 */
export type TutorialEntry = ShortInfo & {
  /** Bundled MP4 (Metro asset module id). */
  video: number;
  /** 360x640 JPG thumbnail. */
  thumb: ImageSourcePropType;
  /** Route names that offer this short (Zippy's nudges, the sheet's "Watch a how-to"). */
  screens: ScreenName[];
};

const ASSETS: Record<ShortId, { video: number; thumb: ImageSourcePropType }> = {
  full: { video: require('../../assets/tutorial/full.mp4'), thumb: require('../../assets/tutorial/full.jpg') },
  login: { video: require('../../assets/tutorial/login.mp4'), thumb: require('../../assets/tutorial/login.jpg') },
  'scan-offer': { video: require('../../assets/tutorial/scan-offer.mp4'), thumb: require('../../assets/tutorial/scan-offer.jpg') },
  'vehicle-emi': { video: require('../../assets/tutorial/vehicle-emi.mp4'), thumb: require('../../assets/tutorial/vehicle-emi.jpg') },
  ekyc: { video: require('../../assets/tutorial/ekyc.mp4'), thumb: require('../../assets/tutorial/ekyc.jpg') },
  mandate: { video: require('../../assets/tutorial/mandate.mp4'), thumb: require('../../assets/tutorial/mandate.jpg') },
  esign: { video: require('../../assets/tutorial/esign.mp4'), thumb: require('../../assets/tutorial/esign.jpg') },
  'docs-disbursal': { video: require('../../assets/tutorial/docs-disbursal.mp4'), thumb: require('../../assets/tutorial/docs-disbursal.jpg') },
  'payouts-utr': { video: require('../../assets/tutorial/payouts-utr.mp4'), thumb: require('../../assets/tutorial/payouts-utr.jpg') },
  'portfolio-cases-rc': { video: require('../../assets/tutorial/portfolio-cases-rc.mp4'), thumb: require('../../assets/tutorial/portfolio-cases-rc.jpg') },
  tainf: { video: require('../../assets/tutorial/tainf.mp4'), thumb: require('../../assets/tutorial/tainf.jpg') },
  'zippy-voice': { video: require('../../assets/tutorial/zippy-voice.mp4'), thumb: require('../../assets/tutorial/zippy-voice.jpg') },
};

const screensFor = (id: ShortId) => (Object.keys(SCREEN_SHORT) as ScreenName[]).filter((s) => SCREEN_SHORT[s] === id);

export const TUTORIALS: Readonly<Record<ShortId, TutorialEntry>> = Object.fromEntries(
  SHORT_IDS.map((id) => [id, { ...SHORT_INFO[id], ...ASSETS[id], screens: screensFor(id) }]),
) as Record<ShortId, TutorialEntry>;

/** Help screen order: the full tutorial (hero) first, then the shorts in journey order. */
export const TUTORIAL_LIST: TutorialEntry[] = SHORT_IDS.map((id) => TUTORIALS[id]);

export const isShortId = (v: unknown): v is ShortId => typeof v === 'string' && (SHORT_IDS as readonly string[]).includes(v);

/** The short entry for a route, or null. */
export function tutorialForScreen(screen: string | null | undefined): TutorialEntry | null {
  const id = screenToShort(screen);
  return id ? TUTORIALS[id] : null;
}

// Compile-time guard: SCREEN_SHORT must list exactly the navigator's routes (a new route without a
// mapping, or a stale mapping, fails `tsc`).
type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const routesCovered: Exact<ScreenName, keyof RootStackParamList> = true;
void routesCovered;
