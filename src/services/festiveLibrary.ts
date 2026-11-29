import { MODELS, type Creative, type OemId, type PrintSizeId, type VehicleModel as LibraryVehicle } from './creatives';
import type { ProductId } from '../config/products';
import { festivalById, type FestBrand, type FestiveCreative, type FestiveDealer, type PaperSize, type VehicleModel as FestVehicle } from './festive';

/**
 * v1.5.0 Feature 7 × Feature 4: the festive data model seen through feature 4's video-suite library (HeroVehiclePair,
 * VehiclePicker, CreativeCard, PrintExportSheet, BrandLockup), which works on the creatives catalogue. Festive stays
 * the source of truth; these are read-only views and id maps.
 */

/** Festive image asset id → feature 4 demo image key (components/library/vehicleImages.ts). */
const IMAGE_KEY: Record<string, string> = {
  'honda-activa': 'honda-activa', 'honda-shine-125': 'honda-shine', 'honda-dio': 'honda-dio', 'honda-unicorn': 'honda-unicorn',
  'hero-splendor-plus': 'hero-splendor', 'hero-hf-deluxe': 'hero-hf-deluxe', 'hero-glamour': 'hero-glamour', 'hero-hf-100': 'hero-hf-100',
  'maruti-swift': 'maruti-swift', 'maruti-brezza': 'maruti-brezza',
};
export const libraryImageKey = (assetId: string | null | undefined): string | undefined => (assetId ? IMAGE_KEY[assetId] : undefined);

const PRODUCT: Record<FestVehicle['segment'], ProductId> = { TW: 'twoWheeler', Car: 'car', CV: 'cv' };
export const libraryOem = (oemId: string): OemId => oemId.toUpperCase() as OemId;

/** A festive model as a feature 4 VehicleModel (same official image; pixel size from the catalogue when it has it). */
export function libraryVehicle(m: FestVehicle, oemId: string): LibraryVehicle {
  const key = libraryImageKey(m.imageAssetId);
  const px = MODELS.find((x) => !!key && x.image?.key === key)?.image?.px ?? ([360, 240] as [number, number]);
  return {
    modelId: m.modelId, oemId: libraryOem(oemId), name: m.name, product: PRODUCT[m.segment], onRoad: m.loan,
    image: key && m.imageAssetId ? { assetId: m.imageAssetId, key, px, official: true, demo: true } : null,
  };
}

/** Feature 4's VehiclePicker returns a catalogue model: the festive model with the same official image (or id). */
export function festiveModelFor(brand: FestBrand, picked: LibraryVehicle): FestVehicle | undefined {
  return brand.models.find((m) => m.modelId === picked.modelId) ?? brand.models.find((m) => !!picked.image && libraryImageKey(m.imageAssetId) === picked.image.key);
}

/** Paper ids: feature 4 `18x24` ↔ festive `18 × 24 in`. */
export const festivePaper = (id: PrintSizeId): PaperSize => (id === '18x24' ? '18 × 24 in' : id);
export const libraryPaper = (p: PaperSize): PrintSizeId => (p === '18 × 24 in' ? '18x24' : p);

/** The lockup dealer for feature 4's BrandLockup. */
export const lockupDealerOf = (d: FestiveDealer) => ({ name: d.name || null, place: d.place, localName: d.localName, phones: [...d.phones], logo: 'none' as const });

/**
 * A festive creative as a library Creative (kind `festive`) for CreativeCard / My creatives. Vehicles are the catalogue
 * models with the same official image (so the thumbnail and the asset check match the creative).
 */
export function festiveAsCreative(c: FestiveCreative, d: FestiveDealer): Creative {
  const fest = festivalById(c.festivalId);
  const brand = d.brands.find((b) => b.oemId === c.oemId);
  const vehicles = c.modelIds.map((id) => libraryImageKey(brand?.models.find((m) => m.modelId === id)?.imageAssetId))
    .map((key) => MODELS.find((m) => !!key && m.image?.key === key)?.modelId).filter((x): x is string => !!x);
  return {
    id: c.id, jobId: c.id.replace(/-P\w+$/, ''), kind: 'festive', format: c.format, title: c.title, createdOn: c.createdAt.slice(0, 10), status: c.status,
    templateId: c.templateId, templateVersion: 1, brand: libraryOem(c.oemId), vehicles, showEmi: c.offer,
    headline: fest?.greeting.en ?? fest?.name ?? c.title, offerLine: '', subText: c.message, visualId: 'VIS-NONE', voice: c.lang === 'none' ? 'none' : c.lang === 'en' ? 'english' : 'hinglish',
    dealerName: d.name, dealerPlace: d.place, printSize: c.paper ? libraryPaper(c.paper) : undefined,
  };
}
