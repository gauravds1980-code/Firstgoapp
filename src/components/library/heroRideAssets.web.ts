/**
 * hero-template-153, web: no MP4 is packed into the JS bundle. The browser streams /delivery/hero-v5-ride-*.mp4
 * (public/delivery) — see heroRideWebUri. Native counterpart: heroRideAssets.native.ts.
 */
import type { HeroAspect } from '../../services/heroDeliveryTemplate';

export const HERO_RIDE_ASSETS: Readonly<Partial<Record<HeroAspect, number>>> = {};
