/**
 * v1.5.0 approved brand-asset library (mock). Vehicle cut-outs by `imageAssetId` (services/festive VehicleModel). Demo
 * builds bundle public OEM product images from assets/creatives/demo for the mockup only; production loads official
 * images from the brand-asset library. Never generated, never a placeholder: a model with no asset is "Image coming soon".
 */
import type { ImageSourcePropType } from 'react-native';

const VEHICLES: Record<string, ImageSourcePropType> = {
  'honda-activa': require('../../../assets/creatives/demo/honda-activa.png'),
  'honda-shine-125': require('../../../assets/creatives/demo/honda-shine-125.png'),
  'honda-dio': require('../../../assets/creatives/demo/honda-dio.jpg'),
  'honda-unicorn': require('../../../assets/creatives/demo/honda-unicorn.jpg'),
  'hero-splendor-plus': require('../../../assets/creatives/demo/hero-splendor-plus.png'),
  'hero-hf-deluxe': require('../../../assets/creatives/demo/hero-hf-deluxe.png'),
  'hero-glamour': require('../../../assets/creatives/demo/hero-glamour.png'),
  'hero-hf-100': require('../../../assets/creatives/demo/hero-hf-100.png'),
  'maruti-swift': require('../../../assets/creatives/demo/maruti-swift.png'),
  'maruti-brezza': require('../../../assets/creatives/demo/maruti-brezza.png'),
};

export const vehicleImage = (assetId: string | null | undefined): ImageSourcePropType | null => (assetId ? VEHICLES[assetId] ?? null : null);
