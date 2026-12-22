import type {
  CustomLayer,
  DeliveryMethod,
  GarmentSide,
  PriceBreakdown,
  PricingConfig,
  PrintAreaId,
  PrintMethod,
} from './types';

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  baseCustomPrice: 2950,
  frontPrintFee: 450,
  backPrintFee: 550,
  leftSleevePrintFee: 300,
  rightSleevePrintFee: 300,
  additionalAreaFee: 150,
  sizeSurcharges: {
    XS: 0,
    S: 0,
    M: 0,
    L: 0,
    XL: 0,
    XXL: 300,
    XXXL: 500,
  },
  colorSurcharges: {},
  enabledSizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
  fabricOptions: [
    {
      id: 'standard-280',
      label: '280 GSM Combed Cotton',
      description: 'Structured signature jersey, breathable & durable.',
      surcharge: 0,
    },
    {
      id: 'heavy-320',
      label: '320 GSM Heavyweight Luxe',
      description: 'Ultra-thick boxy drape with matte double-stitched collar.',
      surcharge: 750,
    },
    {
      id: 'organic-fleece',
      label: 'Organic Brushed Cotton',
      description: 'Soft-touch brushed organic finish for elevated comfort.',
      surcharge: 950,
    },
  ],
  printMethodSurcharges: {
    DTG: 0,
    'Screen Print': 250,
    Embroidery: 650,
  },
  quantityTiers: [
    { minQty: 3, percentOff: 5, label: '3+ pieces (5% off)' },
    { minQty: 5, percentOff: 10, label: '5+ pieces (10% off)' },
    { minQty: 10, percentOff: 15, label: '10+ pieces (15% off)' },
  ],
  deliveryMethods: [
    {
      id: 'standard-lk',
      label: 'Standard Islandwide Delivery',
      description: 'Tracked courier across Sri Lanka (2–4 working days).',
      fee: 450,
      freeOver: 12000,
      eta: '2–4 business days',
      active: true,
    },
    {
      id: 'express-colombo',
      label: 'Express Same/Next-Day (Colombo)',
      description: 'Priority dispatch inside Colombo 01–15 & suburbs.',
      fee: 900,
      freeOver: 20000,
      eta: 'Same or next day',
      active: true,
    },
    {
      id: 'international-dhl',
      label: 'International Air Courier',
      description: 'UAE, UK, Europe, Australia, Singapore & worldwide.',
      fee: 4500,
      freeOver: 0,
      eta: '5–9 business days',
      active: true,
    },
    {
      id: 'studio-pickup',
      label: 'Colombo Studio Pickup',
      description: 'Collect directly from Colombo 07 once confirmed.',
      fee: 0,
      freeOver: 0,
      eta: 'Ready in 1–2 days',
      active: true,
    },
  ],
};

export interface PrintAreaSpec {
  id: PrintAreaId;
  label: string;
  side: GarmentSide;
  /** Default layer anchor inside normalized canvas (0..1) */
  x: number;
  y: number;
  scale: number;
  /** Printable bounding box inside normalized side canvas (0..1) */
  bounds: { x: number; y: number; w: number; h: number };
}

export const PRINT_AREA_SPECS: PrintAreaSpec[] = [
  // Front (6 placements)
  { id: 'left_chest', label: 'Left Chest', side: 'front', x: 0.64, y: 0.34, scale: 0.42, bounds: { x: 0.5, y: 0.22, w: 0.28, h: 0.22 } },
  { id: 'right_chest', label: 'Right Chest', side: 'front', x: 0.36, y: 0.34, scale: 0.42, bounds: { x: 0.22, y: 0.22, w: 0.28, h: 0.22 } },
  { id: 'center_chest', label: 'Centre Chest', side: 'front', x: 0.5, y: 0.36, scale: 0.65, bounds: { x: 0.24, y: 0.22, w: 0.52, h: 0.26 } },
  { id: 'upper_front', label: 'Upper Front', side: 'front', x: 0.5, y: 0.29, scale: 0.78, bounds: { x: 0.18, y: 0.18, w: 0.64, h: 0.24 } },
  { id: 'lower_front', label: 'Lower Front', side: 'front', x: 0.5, y: 0.68, scale: 0.78, bounds: { x: 0.18, y: 0.52, w: 0.64, h: 0.32 } },
  { id: 'full_front', label: 'Full Front', side: 'front', x: 0.5, y: 0.46, scale: 0.96, bounds: { x: 0.15, y: 0.17, w: 0.7, h: 0.68 } },
  // Back (5 placements including back neck logo)
  { id: 'back_neck', label: 'Back Neck Logo', side: 'back', x: 0.5, y: 0.145, scale: 0.28, bounds: { x: 0.34, y: 0.08, w: 0.32, h: 0.13 } },
  { id: 'upper_back', label: 'Upper Back', side: 'back', x: 0.5, y: 0.27, scale: 0.82, bounds: { x: 0.18, y: 0.15, w: 0.64, h: 0.24 } },
  { id: 'center_back', label: 'Centre Back', side: 'back', x: 0.5, y: 0.45, scale: 0.85, bounds: { x: 0.18, y: 0.26, w: 0.64, h: 0.38 } },
  { id: 'lower_back', label: 'Lower Back', side: 'back', x: 0.5, y: 0.69, scale: 0.78, bounds: { x: 0.18, y: 0.54, w: 0.64, h: 0.3 } },
  { id: 'full_back', label: 'Full Back', side: 'back', x: 0.5, y: 0.48, scale: 1.0, bounds: { x: 0.14, y: 0.15, w: 0.72, h: 0.7 } },
  // Sleeves (2 placements)
  { id: 'left_sleeve', label: 'Left Sleeve', side: 'left_sleeve', x: 0.5, y: 0.5, scale: 0.72, bounds: { x: 0.2, y: 0.22, w: 0.6, h: 0.56 } },
  { id: 'right_sleeve', label: 'Right Sleeve', side: 'right_sleeve', x: 0.5, y: 0.5, scale: 0.72, bounds: { x: 0.2, y: 0.22, w: 0.6, h: 0.56 } },
];

export const PRINT_DIMENSIONS_LABEL: Record<GarmentSide, string> = {
  front: '35 × 44 cm · 300 DPI equiv (1600×2000 px)',
  back: '35 × 44 cm · 300 DPI equiv (1600×2000 px)',
  left_sleeve: '12 × 12 cm · 300 DPI equiv (1200×1200 px)',
  right_sleeve: '12 × 12 cm · 300 DPI equiv (1200×1200 px)',
};

export function normalizePricingConfig(partial?: Partial<PricingConfig> | null, legacyBase?: number): PricingConfig {
  const base = DEFAULT_PRICING_CONFIG;
  if (!partial) {
    return {
      ...base,
      baseCustomPrice: typeof legacyBase === 'number' && legacyBase > 0 ? legacyBase : base.baseCustomPrice,
    };
  }
  return {
    baseCustomPrice:
      typeof partial.baseCustomPrice === 'number' && partial.baseCustomPrice >= 0
        ? partial.baseCustomPrice
        : typeof legacyBase === 'number' && legacyBase > 0
          ? legacyBase
          : base.baseCustomPrice,
    frontPrintFee: Number.isFinite(partial.frontPrintFee) ? Math.max(0, Number(partial.frontPrintFee)) : base.frontPrintFee,
    backPrintFee: Number.isFinite(partial.backPrintFee) ? Math.max(0, Number(partial.backPrintFee)) : base.backPrintFee,
    leftSleevePrintFee: Number.isFinite(partial.leftSleevePrintFee)
      ? Math.max(0, Number(partial.leftSleevePrintFee))
      : base.leftSleevePrintFee,
    rightSleevePrintFee: Number.isFinite(partial.rightSleevePrintFee)
      ? Math.max(0, Number(partial.rightSleevePrintFee))
      : base.rightSleevePrintFee,
    additionalAreaFee: Number.isFinite(partial.additionalAreaFee)
      ? Math.max(0, Number(partial.additionalAreaFee))
      : base.additionalAreaFee,
    sizeSurcharges: { ...base.sizeSurcharges, ...(partial.sizeSurcharges || {}) },
    colorSurcharges: { ...(partial.colorSurcharges || {}) },
    enabledSizes:
      Array.isArray(partial.enabledSizes) && partial.enabledSizes.length > 0
        ? partial.enabledSizes
        : [...base.enabledSizes],
    fabricOptions:
      Array.isArray(partial.fabricOptions) && partial.fabricOptions.length > 0
        ? partial.fabricOptions
        : base.fabricOptions,
    printMethodSurcharges: {
      ...base.printMethodSurcharges,
      ...(partial.printMethodSurcharges || {}),
    },
    quantityTiers:
      Array.isArray(partial.quantityTiers) ? partial.quantityTiers : base.quantityTiers,
    deliveryMethods:
      Array.isArray(partial.deliveryMethods) && partial.deliveryMethods.length > 0
        ? partial.deliveryMethods
        : base.deliveryMethods,
  };
}

/**
 * Pure server-authoritative smart price calculation for custom garments.
 * Shared identically between the Design Studio live calculator and POST /api/orders.
 */
export function calculateCustomGarmentPrice(params: {
  config: PricingConfig;
  size: string;
  colorName: string;
  fabricId?: string;
  printMethod?: PrintMethod;
  layers: CustomLayer[];
  quantity: number;
}): PriceBreakdown {
  const { config, size, colorName, fabricId, printMethod = 'DTG', layers } = params;
  const qty = Math.max(1, Math.min(500, Math.floor(params.quantity || 1)));

  const visibleLayers = (layers || []).filter((l) => l.visible !== false);
  const activeSidesSet = new Set<GarmentSide>();
  const activeAreasSet = new Set<string>();
  for (const l of visibleLayers) {
    activeSidesSet.add(l.side);
    activeAreasSet.add(l.area || l.side);
  }
  const activeSides = Array.from(activeSidesSet);
  const activeAreaCount = activeAreasSet.size;

  const basePrice = Math.max(0, Number(config.baseCustomPrice) || 0);
  const sizeSurcharge = Math.max(0, Number(config.sizeSurcharges?.[size] ?? 0));
  const colorKey = colorName.trim().toLowerCase();
  const colorEntry = Object.entries(config.colorSurcharges || {}).find(
    ([k]) => k.trim().toLowerCase() === colorKey,
  );
  const colorSurcharge = Math.max(0, Number(colorEntry?.[1] ?? 0));

  const fabric = config.fabricOptions.find((f) => f.id === fabricId);
  const fabricSurcharge = Math.max(0, Number(fabric?.surcharge ?? 0));

  const printMethodSurcharge =
    activeSides.length > 0 ? Math.max(0, Number(config.printMethodSurcharges?.[printMethod] ?? 0)) : 0;

  const frontPrintFee = activeSidesSet.has('front') ? Math.max(0, Number(config.frontPrintFee) || 0) : 0;
  const backPrintFee = activeSidesSet.has('back') ? Math.max(0, Number(config.backPrintFee) || 0) : 0;
  const leftSleevePrintFee = activeSidesSet.has('left_sleeve')
    ? Math.max(0, Number(config.leftSleevePrintFee) || 0)
    : 0;
  const rightSleevePrintFee = activeSidesSet.has('right_sleeve')
    ? Math.max(0, Number(config.rightSleevePrintFee) || 0)
    : 0;

  // Additional distinct placement zones beyond the number of active sides
  const extraAreas = Math.max(0, activeAreaCount - activeSides.length);
  const additionalAreaFee = extraAreas * Math.max(0, Number(config.additionalAreaFee) || 0);

  const unitBaseTotal = basePrice + sizeSurcharge + colorSurcharge + fabricSurcharge;
  const unitPrintingTotal =
    frontPrintFee +
    backPrintFee +
    leftSleevePrintFee +
    rightSleevePrintFee +
    additionalAreaFee +
    printMethodSurcharge;
  const unitTotal = unitBaseTotal + unitPrintingTotal;

  const productSubtotal = unitBaseTotal * qty;
  const printingSubtotal = unitPrintingTotal * qty;
  const grossSubtotal = productSubtotal + printingSubtotal;

  // Highest matching quantity discount tier
  let quantityDiscountPct = 0;
  const tiers = [...(config.quantityTiers || [])].sort((a, b) => a.minQty - b.minQty);
  for (const tier of tiers) {
    if (qty >= tier.minQty && tier.percentOff > quantityDiscountPct) {
      quantityDiscountPct = Math.max(0, Math.min(80, tier.percentOff));
    }
  }
  const quantityDiscount = Math.round((grossSubtotal * quantityDiscountPct) / 100);
  const netSubtotal = Math.max(0, grossSubtotal - quantityDiscount);

  return {
    basePrice,
    sizeSurcharge,
    colorSurcharge,
    fabricSurcharge,
    printMethodSurcharge,
    frontPrintFee,
    backPrintFee,
    leftSleevePrintFee,
    rightSleevePrintFee,
    additionalAreaFee,
    activeSides,
    activeAreaCount,
    unitBaseTotal,
    unitPrintingTotal,
    unitTotal,
    productSubtotal,
    printingSubtotal,
    grossSubtotal,
    quantityDiscountPct,
    quantityDiscount,
    netSubtotal,
  };
}

export function calculateDeliveryMethodFee(
  subtotalAfterDiscount: number,
  method?: DeliveryMethod | null,
  fallbackFee = 450,
  fallbackFreeOver = 12000,
): number {
  if (subtotalAfterDiscount <= 0) return 0;
  if (method) {
    if (method.freeOver > 0 && subtotalAfterDiscount >= method.freeOver) return 0;
    return Math.max(0, Number(method.fee) || 0);
  }
  if (fallbackFreeOver > 0 && subtotalAfterDiscount >= fallbackFreeOver) return 0;
  return Math.max(0, fallbackFee);
}

/** Clamp normalized layer position strictly inside printable area bounds unless unlocked */
export function clampToPrintBounds(
  x: number,
  y: number,
  bounds: { x: number; y: number; w: number; h: number },
): { x: number; y: number } {
  const pad = 0.03;
  return {
    x: Math.max(bounds.x + pad, Math.min(bounds.x + bounds.w - pad, x)),
    y: Math.max(bounds.y + pad, Math.min(bounds.y + bounds.h - pad, y)),
  };
}

export function getPrintAreaSpec(areaId: PrintAreaId): PrintAreaSpec {
  const normalized = areaId === 'chest' ? 'left_chest' : areaId;
  return PRINT_AREA_SPECS.find((p) => p.id === normalized) || PRINT_AREA_SPECS[5]; // full_front fallback
}
