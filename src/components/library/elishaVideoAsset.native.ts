/**
 * v1.5.8-demo: the Elisha Honda Activa video packed into the native app (expo-video `{ assetId }`), byte-identical to the
 * source (services/elishaVideo.ts). Native only: Metro picks elishaVideoAsset.web.ts on web, so the 7 MB MP4 stays out
 * of the web bundle (web streams public/delivery/elisha-activa-honda.mp4). Never require() the MP4 from a shared file.
 */
export const ELISHA_VIDEO_ASSET: number | null = require('../../../assets/delivery/elisha-activa-honda.mp4');
