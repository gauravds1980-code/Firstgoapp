/**
 * v1.5.11-demo: which mark an OEM badge shows (pure: no React Native, unit-tested in Node).
 *
 * Only REAL logo files that already existed on the box are used, byte-copied unmodified into assets/oem/:
 * - Honda: assets/oem/honda-emb-red.png (from dealer-research/video-samples/brands/_assets/honda-emb-red.png; the
 *   red wing + HONDA emblem; red reads on the light frost glass, so the white variant is not needed).
 * - Hero: assets/oem/hero-logo.png (byte copy of assets/delivery/hero-logo.png, the Hero MotoCorp logo).
 * No real Maruti Suzuki or Tata Motors logo file exists anywhere on the box (the suzuki-* files are Suzuki motorcycles,
 * not Maruti Suzuki cars), so those two badges show a clean TEXT wordmark of the OEM name (app font, bold). Nothing is
 * drawn, generated or recoloured.
 */

export type OemLogoKey = 'honda' | 'hero';

/** Logo files (repo-relative), for the asset map in components/OemBadge.tsx and the Hero-free test. */
export const OEM_LOGO_FILE: Readonly<Record<OemLogoKey, string>> = {
  honda: 'assets/oem/honda-emb-red.png',
  hero: 'assets/oem/hero-logo.png',
};
/** Intrinsic pixel size of each logo file (aspect ratio is kept exactly; never stretched). */
export const OEM_LOGO_PX: Readonly<Record<OemLogoKey, { w: number; h: number }>> = {
  honda: { w: 443, h: 310 },
  hero: { w: 303, h: 110 },
};

export interface OemMark {
  /** The OEM name as the app shows it ("Honda", "Maruti Suzuki"). */
  name: string;
  /** Real logo file, or null → a text wordmark of `name`. */
  logo: OemLogoKey | null;
  /** width / height of the logo file (1 for wordmarks). */
  aspect: number;
}

/** OEM name → its mark. Unknown OEMs fall back to a text wordmark. */
export function oemMarkFor(oem: string | null | undefined): OemMark | null {
  const name = (oem ?? '').trim();
  if (!name) return null;
  const k = name.toLowerCase();
  const logo: OemLogoKey | null = /^honda\b/.test(k) ? 'honda' : /^hero\b/.test(k) ? 'hero' : null;
  return { name, logo, aspect: logo ? OEM_LOGO_PX[logo].w / OEM_LOGO_PX[logo].h : 1 };
}

/**
 * The dealer's OEM badge: only where the dealer is a single-OEM dealer with an OEM name. A multi-brand dealer (1111,
 * "All brands") names no OEM, so it gets no badge.
 */
export function dealerOemMark(profile: { type: string; oem?: string } | null | undefined): OemMark | null {
  if (!profile || profile.type === 'multiBrand') return null;
  return oemMarkFor(profile.oem);
}
