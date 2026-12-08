/**
 * v1.5.8-demo — the Elisha video: IDFC FIRST's welcome video for Elisha's new Honda Activa (Bengaluru), used AS-IS as
 * the delivery video of the Honda demo dealer (config/demoDealers.ts, key 'honda', login ends 4444).
 *
 * The file is an exact byte copy of the source (no re-encode, trim, resize or re-mux):
 *   source  /workspace/slides/nofos-deck-2PgGO9/assets/unboxing/gaurav-video-8dec.mp4
 *   bundled assets/delivery/elisha-activa-honda.mp4 (native: elishaVideoAsset.native.ts)
 *   web     public/delivery/elisha-activa-honda.mp4 (same-origin /delivery/…, never in the JS bundle)
 * The unit test checks both copies' sha256 against ELISHA_VIDEO.sha256.
 *
 * It is a fixed, pre-rendered video: no on-device composition, no customer-photo overlay, no template. Every delivery
 * video of the Honda demo dealer plays this file (whatever customer name was typed), full-frame 9:16, with its own
 * audio (no Piper voice-over on top). Pure (no React Native): unit-tested in Node.
 */

export interface PrerenderedVideo {
  id: 'elisha';
  /** File name under assets/delivery and public/delivery. */
  file: string;
  /** Same-origin URL the web build streams. */
  webUri: string;
  bytes: number;
  sha256: string;
  /** Duration of the file in seconds (ffprobe format duration). */
  durationSec: number;
  width: number;
  height: number;
  /** What the video shows (accessibility label, Instagram caption). */
  customer: string;
  vehicle: { make: string; model: string };
  place: string;
  /** A frame that shows the billboard ("Congratulations, Elisha on your new Honda Activa!"), for posters / review. */
  billboardSec: number;
}

export const ELISHA_VIDEO: PrerenderedVideo = {
  id: 'elisha',
  file: 'elisha-activa-honda.mp4',
  webUri: '/delivery/elisha-activa-honda.mp4',
  bytes: 7093033,
  sha256: '8a75ed8ad26c50c9e1706ab9e9bcf1202e06980601c1cb39f87359be3dfde0f4',
  durationSec: 58.69,
  width: 480,
  height: 854,
  customer: 'Elisha',
  vehicle: { make: 'Honda', model: 'Activa 6G' },
  place: 'Bengaluru',
  billboardSec: 10,
};

/** The pre-rendered delivery video a dealer uses for every delivery, if any (null: the composed templates). */
export function prerenderedVideoFor(dealer: { prerenderedVideo?: 'elisha' } | null | undefined): PrerenderedVideo | null {
  return dealer?.prerenderedVideo === 'elisha' ? ELISHA_VIDEO : null;
}

/** Instagram hashtags for the Honda / Elisha video (two-wheeler: #NewRide is right; Honda-specific, never Hero). */
export const ELISHA_HASHTAGS = ['#NewRide', '#HondaActiva', '#Honda'] as const;
