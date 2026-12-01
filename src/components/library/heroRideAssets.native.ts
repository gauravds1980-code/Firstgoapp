/**
 * hero-template-153: the Hero v5 ride clips packed into the native app (expo-video `{ assetId }`).
 *
 * Native only: Metro picks heroRideAssets.web.ts on web, so these ~6 MB of MP4 stay out of the web bundle (web streams
 * the same files from same-origin /delivery, public/delivery). Never require() the MP4s from a shared file.
 */
import type { HeroAspect } from '../../services/heroDeliveryTemplate';

export const HERO_RIDE_ASSETS: Readonly<Partial<Record<HeroAspect, number>>> = {
  '4x5': require('../../../assets/delivery/hero-v5-ride-4x5.mp4'),
  '9x16': require('../../../assets/delivery/hero-v5-ride-9x16.mp4'),
};
