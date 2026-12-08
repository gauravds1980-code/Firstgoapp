import { DEMO_MODE } from './phases';
/**
 * Shared journey config per product. Every journey screen reads from here, so
 * Two Wheeler, Car and Commercial Vehicle run the same steps with different catalogue / limits.
 */
export type ProductId = 'twoWheeler' | 'car' | 'cv';

export interface Asset {
  id: string;
  brand: string;
  model: string;
  variant: string;
  onRoadPrice: number;
}

export interface ProductConfig {
  id: ProductId;
  label: string;
  headerSubtitle: string; // "Two-wheeler loan" (sentence case, one line in the header)
  icon: 'motorbike' | 'car-side' | 'truck';
  onRoadPriceRange: [number, number];
  ltv: number; // max loan as fraction of on-road price
  tenureOptions: number[]; // months
  defaultTenure: number;
  annualRate: number; // indicative, for EMI preview only
  minLoan: number;
  loanStep: number;
  catalogue: Asset[];
  /** Customer charges deducted from the loan to get net disbursal. */
  charges: { processingFeePct: number; gstPct: number; stampDuty: number; documentation: number; insurancePct: number };
}

export const PRODUCTS: Record<ProductId, ProductConfig> = {
  twoWheeler: {
    id: 'twoWheeler',
    label: 'Two Wheeler',
    headerSubtitle: 'Two-wheeler loan',
    icon: 'motorbike',
    onRoadPriceRange: [60000, 450000],
    ltv: 0.9,
    tenureOptions: [12, 18, 24, 30, 36],
    defaultTenure: 24,
    annualRate: 0.165,
    minLoan: 25000,
    loanStep: 1000,
    catalogue: [
      { id: 'hero-splendor', brand: 'Hero MotoCorp', model: 'Splendor+', variant: 'XTEC 2.0', onRoadPrice: 92000 },
      { id: 'hero-xtreme', brand: 'Hero MotoCorp', model: 'Xtreme 125R', variant: 'ABS', onRoadPrice: 118000 },
      { id: 'hero-vida', brand: 'Hero MotoCorp', model: 'Vida V2', variant: 'Pro', onRoadPrice: 135000 },
      { id: 're-bullet', brand: 'Royal Enfield', model: 'Bullet 350', variant: 'Battalion Black', onRoadPrice: 225000 },
      { id: 'honda-activa', brand: 'Honda', model: 'Activa 6G', variant: 'DLX', onRoadPrice: 98000 },
      { id: 'tvs-apache', brand: 'TVS', model: 'Apache RTR 160 4V', variant: 'Dual Disc', onRoadPrice: 152000 },
      { id: 'bajaj-pulsar', brand: 'Bajaj', model: 'Pulsar N250', variant: 'Dual Channel ABS', onRoadPrice: 176000 },
      { id: 'ather-450x', brand: 'Ather', model: '450X', variant: '3.7 kWh', onRoadPrice: 165000 },
    ],
    charges: { processingFeePct: 0.02, gstPct: 0.18, stampDuty: 500, documentation: 1000, insurancePct: 0.06 },
  },
  car: {
    id: 'car',
    label: 'Car',
    headerSubtitle: 'Car loan',
    icon: 'car-side',
    onRoadPriceRange: [450000, 3500000],
    ltv: 0.85,
    tenureOptions: [12, 24, 36, 48, 60, 72, 84],
    defaultTenure: 60,
    annualRate: 0.095,
    minLoan: 100000,
    loanStep: 5000,
    catalogue: [
      { id: 'maruti-swift', brand: 'Maruti Suzuki', model: 'Swift', variant: 'VXi', onRoadPrice: 780000 },
      { id: 'maruti-baleno', brand: 'Maruti Suzuki', model: 'Baleno', variant: 'Zeta', onRoadPrice: 890000 },
      { id: 'maruti-brezza', brand: 'Maruti Suzuki', model: 'Brezza', variant: 'ZXi', onRoadPrice: 1240000 },
      { id: 'tata-nexon', brand: 'Tata Motors', model: 'Nexon', variant: 'Creative+ S', onRoadPrice: 1150000 },
      { id: 'hyundai-creta', brand: 'Hyundai', model: 'Creta', variant: 'SX 1.5', onRoadPrice: 1620000 },
      { id: 'mahindra-xuv700', brand: 'Mahindra', model: 'XUV700', variant: 'AX5', onRoadPrice: 2050000 },
    ],
    charges: { processingFeePct: 0.01, gstPct: 0.18, stampDuty: 1000, documentation: 2500, insurancePct: 0.025 },
  },
  /**
   * New commercial vehicles (v1.2.2). EXAMPLE on-road prices and terms for the prototype only,
   * not IDFC FIRST pricing: higher ticket than 2W, car-like shape, slightly higher rate.
   */
  cv: {
    id: 'cv',
    label: 'Commercial Vehicle',
    headerSubtitle: 'Commercial vehicle loan',
    icon: 'truck',
    onRoadPriceRange: [550000, 3000000],
    ltv: 0.85,
    tenureOptions: [12, 24, 36, 48, 60],
    defaultTenure: 48,
    annualRate: 0.115,
    minLoan: 150000,
    loanStep: 5000,
    catalogue: [
      { id: 'tata-ace-gold', brand: 'Tata Motors', model: 'Ace Gold', variant: 'Petrol CX', onRoadPrice: 620000 },
      { id: 'tata-intra-v30', brand: 'Tata Motors', model: 'Intra V30', variant: 'Diesel', onRoadPrice: 890000 },
      { id: 'tata-yodha', brand: 'Tata Motors', model: 'Yodha 2.0', variant: '4x2 Pickup', onRoadPrice: 1040000 },
      { id: 'tata-407-gold', brand: 'Tata Motors', model: '407 Gold SFC', variant: '3.0 CBC', onRoadPrice: 1480000 },
      { id: 'tata-ultra-t7', brand: 'Tata Motors', model: 'Ultra T.7', variant: 'Cab Chassis', onRoadPrice: 1950000 },
    ],
    charges: { processingFeePct: 0.015, gstPct: 0.18, stampDuty: 1500, documentation: 3000, insurancePct: 0.02 },
  },
};

export const PRODUCT_IDS: ProductId[] = ['twoWheeler', 'car', 'cv'];

/**
 * v1.5.7-demo: extra models so each one-product demo dealer has a full shelf (the car dealer is a Maruti Suzuki dealer:
 * hatch, sedan, SUV and MPV). EXAMPLE ex-showroom-plus-charges prices for the prototype only. Added only in the demo
 * build; with the flag off the catalogue is exactly PRODUCTS[p].catalogue.
 */
export const DEMO_CATALOGUE_EXTRAS: Record<ProductId, Asset[]> = {
  twoWheeler: [],
  car: [
    { id: 'maruti-dzire', brand: 'Maruti Suzuki', model: 'Dzire', variant: 'ZXi', onRoadPrice: 860000 },
    { id: 'maruti-ertiga', brand: 'Maruti Suzuki', model: 'Ertiga', variant: 'VXi', onRoadPrice: 1190000 },
  ],
  cv: [],
};
/**
 * v1.5.8-demo: the Honda demo dealer's shelf (Honda two-wheelers only). Used only when the demo dealer's OEM is Honda
 * (no other dealer has OEM Honda), so the multi-brand two-wheeler dealer (1111) keeps its v1.5.4 shelf unchanged.
 * The first model is the journey default: Activa 6G ₹98,000 → loan ₹88,200 → EMI ≈ ₹4,340 / 24 m, under the UPI cap.
 * EXAMPLE on-road prices for the prototype only.
 */
export const DEMO_OEM_CATALOGUE: Readonly<Record<string, { product: ProductId; assets: Asset[] }>> = {
  Honda: { product: 'twoWheeler', assets: [
    { id: 'honda-activa', brand: 'Honda', model: 'Activa 6G', variant: 'DLX', onRoadPrice: 98000 },
    { id: 'honda-activa-125', brand: 'Honda', model: 'Activa 125', variant: 'H-Smart', onRoadPrice: 108000 },
    { id: 'honda-dio', brand: 'Honda', model: 'Dio', variant: 'STD', onRoadPrice: 86000 },
    { id: 'honda-shine-100', brand: 'Honda', model: 'Shine 100', variant: 'OBD2B', onRoadPrice: 78000 },
    { id: 'honda-shine', brand: 'Honda', model: 'Shine 125', variant: 'Disc', onRoadPrice: 96000 },
    { id: 'honda-sp125', brand: 'Honda', model: 'SP 125', variant: 'Disc', onRoadPrice: 105000 },
    { id: 'honda-unicorn', brand: 'Honda', model: 'Unicorn', variant: 'Standard', onRoadPrice: 128000 },
    { id: 'honda-hornet', brand: 'Honda', model: 'Hornet 2.0', variant: 'Standard', onRoadPrice: 168000 },
  ] },
};

/** Demo shelf: the product's catalogue, with each demo extra placed after the last model of its brand. */
export function demoCatalogue(product: ProductId): Asset[] {
  const out = [...PRODUCTS[product].catalogue];
  for (const x of DEMO_CATALOGUE_EXTRAS[product]) {
    let i = -1;
    out.forEach((a, k) => { if (a.brand === x.brand) i = k; });
    out.splice(i < 0 ? out.length : i + 1, 0, x);
  }
  return out;
}

/* ---------------- New vs used ---------------- */
export type Condition = 'new' | 'used';
export const CONDITION_LABEL: Record<Condition, string> = { new: 'New', used: 'Used' };

/** Dealer-enabled product lines. Commercial vehicles are new-only (no used CV line). */
export type DealerProduct = 'newCar' | 'usedCar' | 'newTw' | 'usedTw' | 'newCv';
export const DEALER_PRODUCTS: { key: DealerProduct; product: ProductId; condition: Condition; label: string }[] = [
  { key: 'newTw', product: 'twoWheeler', condition: 'new', label: 'New Two-Wheeler loans' },
  { key: 'usedTw', product: 'twoWheeler', condition: 'used', label: 'Used Two-Wheeler loans' },
  { key: 'newCar', product: 'car', condition: 'new', label: 'New Car loans' },
  { key: 'usedCar', product: 'car', condition: 'used', label: 'Used Car loans' },
  { key: 'newCv', product: 'cv', condition: 'new', label: 'New Commercial Vehicle loans' },
];
/** Dealer product line for a product + condition; undefined when that line doesn't exist (e.g. used CV). */
export const dealerProductKey = (product: ProductId, condition: Condition): DealerProduct | undefined =>
  DEALER_PRODUCTS.find((d) => d.product === product && d.condition === condition)?.key;

/**
 * Used-vehicle terms. EXAMPLE VALUES for the prototype only (not IDFC FIRST pricing):
 * lower LTV and a slightly higher rate than new.
 */
export const USED_TERMS: Record<ProductId, { ltv: number; rateAdd: number; priceFactor: number; year: number }> = {
  twoWheeler: { ltv: 0.75, rateAdd: 0.02, priceFactor: 0.62, year: 2023 },
  car: { ltv: 0.75, rateAdd: 0.015, priceFactor: 0.68, year: 2022 },
  // Type completeness only — there is no used-CV dealer line, so this row is never offered.
  cv: { ltv: 0.7, rateAdd: 0.025, priceFactor: 0.6, year: 2022 },
};

/** Effective LTV and indicative rate for a product + condition. */
export function termsFor(product: ProductId, condition: Condition = 'new'): { ltv: number; annualRate: number } {
  const p = PRODUCTS[product];
  if (condition === 'new') return { ltv: p.ltv, annualRate: p.annualRate };
  const u = USED_TERMS[product];
  return { ltv: u.ltv, annualRate: p.annualRate + u.rateAdd };
}

/**
 * Asset catalogue for the journey: filtered to the dealer's OEM (OEM dealers / sub-dealers),
 * all brands for multi-brand dealers. Used vehicles are the same models at a used valuation.
 */
export function catalogueFor(product: ProductId, condition: Condition, oem?: string, demo: boolean = DEMO_MODE): Asset[] {
  // v1.5.8-demo: an OEM with its own demo shelf (Honda) gets exactly that shelf for its product.
  const oemShelf = demo && oem ? DEMO_OEM_CATALOGUE[oem] : undefined;
  const all = oemShelf && oemShelf.product === product ? oemShelf.assets : demo ? demoCatalogue(product) : PRODUCTS[product].catalogue;
  const base = all.filter((a) => !oem || a.brand === oem);
  const list = base.length ? base : all;
  if (condition === 'new') return list;
  const u = USED_TERMS[product];
  const step = product === 'twoWheeler' ? 1000 : 10000;
  return list.map((a) => ({ ...a, id: `${a.id}-used`, variant: `${u.year} · ${a.variant}`, onRoadPrice: Math.round((a.onRoadPrice * u.priceFactor) / step) * step }));
}

/** OEM brands per category (for profile display / validation). */
export const OEM_BRANDS: Record<ProductId, string[]> = {
  twoWheeler: ['Hero MotoCorp', 'Honda', 'TVS', 'Bajaj', 'Royal Enfield', 'Ather'],
  car: ['Maruti Suzuki', 'Hyundai', 'Tata Motors', 'Mahindra'],
  cv: ['Tata Motors', 'Ashok Leyland', 'Mahindra', 'Eicher'],
};
