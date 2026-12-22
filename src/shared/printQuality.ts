import type { GarmentSide } from './types';

export interface PrintQualityResult {
  widthPx: number;
  heightPx: number;
  estimatedDpi: number;
  targetWidthInches: number;
  hasTransparency: boolean;
  isVector: boolean;
  level: 'excellent' | 'good' | 'warning' | 'low';
  label: string;
  guidance: string;
}

/**
 * Physical print width baselines (inches) for each garment side at scale=1.0.
 */
const BASE_PRINT_WIDTH_INCHES: Record<GarmentSide, number> = {
  front: 11.5,
  back: 12.5,
  left_sleeve: 3.8,
  right_sleeve: 3.8,
};

/**
 * Computes real estimated print DPI for an artwork layer without falsely claiming
 * low-resolution images are print-ready.
 */
export function evaluatePrintQuality(params: {
  widthPx: number;
  heightPx: number;
  side: GarmentSide;
  scale?: number;
  hasTransparency?: boolean;
  isVector?: boolean;
}): PrintQualityResult {
  const {
    widthPx,
    heightPx,
    side,
    scale = 1,
    hasTransparency = false,
    isVector = false,
  } = params;

  const targetWidthInches = Math.max(1.5, BASE_PRINT_WIDTH_INCHES[side] * Math.max(0.2, scale));

  if (isVector) {
    return {
      widthPx,
      heightPx,
      estimatedDpi: 300,
      targetWidthInches: Number(targetWidthInches.toFixed(1)),
      hasTransparency: true,
      isVector: true,
      level: 'excellent',
      label: 'Vector Print Ready',
      guidance: 'Scales cleanly to any garment print size.',
    };
  }

  const safeW = Math.max(0, Math.round(widthPx));
  const safeH = Math.max(0, Math.round(heightPx));
  const estimatedDpi = safeW > 0 ? Math.round(safeW / targetWidthInches) : 0;

  if (safeW < 600 || safeH < 600 || estimatedDpi < 120) {
    return {
      widthPx: safeW,
      heightPx: safeH,
      estimatedDpi,
      targetWidthInches: Number(targetWidthInches.toFixed(1)),
      hasTransparency,
      isVector: false,
      level: 'low',
      label: 'Low Resolution',
      guidance: `About ${estimatedDpi} DPI at ${targetWidthInches.toFixed(1)}" wide. Upload a larger file (1800px+ recommended) or reduce print size.`,
    };
  }

  if (estimatedDpi < 180) {
    return {
      widthPx: safeW,
      heightPx: safeH,
      estimatedDpi,
      targetWidthInches: Number(targetWidthInches.toFixed(1)),
      hasTransparency,
      isVector: false,
      level: 'warning',
      label: 'Acceptable (Soft Edge)',
      guidance: `About ${estimatedDpi} DPI at ${targetWidthInches.toFixed(1)}" wide. Fine detail may soften slightly; 240+ DPI is ideal.`,
    };
  }

  if (estimatedDpi < 260) {
    return {
      widthPx: safeW,
      heightPx: safeH,
      estimatedDpi,
      targetWidthInches: Number(targetWidthInches.toFixed(1)),
      hasTransparency,
      isVector: false,
      level: 'good',
      label: 'Good Print Quality',
      guidance: `About ${estimatedDpi} DPI at ${targetWidthInches.toFixed(1)}" wide. Suitable for DTG and Screen Print.`,
    };
  }

  return {
    widthPx: safeW,
    heightPx: safeH,
    estimatedDpi,
    targetWidthInches: Number(targetWidthInches.toFixed(1)),
    hasTransparency,
    isVector: false,
    level: 'excellent',
    label: 'High-Res Print Ready',
    guidance: `About ${estimatedDpi} DPI at ${targetWidthInches.toFixed(1)}" wide. Crisp production quality.`,
  };
}
