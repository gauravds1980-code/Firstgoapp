import type { ImageSourcePropType } from 'react-native';

/**
 * v1.5.0 demo vehicle images (assets/creatives-demo/, public OEM web images, see SOURCES.md). DEMO ONLY behind
 * ALLOW_DEMO_VEHICLE_IMAGES: production draws only approved official studio images from the brand-asset library.
 * Never AI-generated, edited or recoloured.
 */
export const ALLOW_DEMO_VEHICLE_IMAGES = true;
const IMAGES: Record<string, ImageSourcePropType> = {
  'honda-activa': require('../../../assets/creatives-demo/honda-activa-110-cut.png'),
  'honda-shine': require('../../../assets/creatives-demo/honda-shine-125-cut.png'),
  'honda-unicorn': require('../../../assets/creatives-demo/honda-unicorn.jpg'),
  'honda-dio': require('../../../assets/creatives-demo/honda-dio-110.jpg'),
  'hero-splendor': require('../../../assets/creatives-demo/hero-splendor-plus-xtec-2-0.png'),
  'hero-hf-deluxe': require('../../../assets/creatives-demo/hero-hf-deluxe.png'),
  'hero-glamour': require('../../../assets/creatives-demo/hero-glamour.png'),
  'hero-hf-100': require('../../../assets/creatives-demo/hero-hf-100.png'),
  'maruti-swift': require('../../../assets/creatives-demo/maruti-swift.png'),
  'maruti-brezza': require('../../../assets/creatives-demo/maruti-brezza.png'),
};
export const vehicleImage = (key: string | undefined): ImageSourcePropType | undefined => (ALLOW_DEMO_VEHICLE_IMAGES && key ? IMAGES[key] : undefined);
