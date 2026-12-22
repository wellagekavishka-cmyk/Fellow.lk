export type CropAspect = 'original' | '1:1' | '4:5' | '3:4' | '16:9';
export type PhotoFilterId = 'none' | 'bw' | 'high-contrast' | 'vintage' | 'cool' | 'invert';
export type TextOverlayPosition = 'top' | 'center' | 'bottom';

export interface PhotoEditState {
  cropAspect: CropAspect;
  zoom: number; // 1.0 - 3.0
  panX: number; // -100 - 100
  panY: number; // -100 - 100
  rotation: number; // -180 - 180
  flipH: boolean;
  flipV: boolean;
  brightness: number; // 50 - 180 (%)
  contrast: number; // 50 - 200 (%)
  saturation: number; // 0 - 220 (%)
  filter: PhotoFilterId;
  maxOutputPx: number; // 0 = auto (source capped at 2400)
  overlayText: string;
  overlayColor: string;
  overlaySizePct: number; // 4 - 18 (%)
  overlayPosition: TextOverlayPosition;
}

export const DEFAULT_PHOTO_EDIT_STATE: PhotoEditState = {
  cropAspect: 'original',
  zoom: 1,
  panX: 0,
  panY: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  filter: 'none',
  maxOutputPx: 0,
  overlayText: '',
  overlayColor: '#FFFFFF',
  overlaySizePct: 9,
  overlayPosition: 'bottom',
};

export const PHOTO_FILTER_PRESETS: Array<{ id: PhotoFilterId; label: string; cssExtra: string }> = [
  { id: 'none', label: 'Original', cssExtra: '' },
  { id: 'bw', label: 'B&W Print', cssExtra: 'grayscale(100%)' },
  { id: 'high-contrast', label: 'High Contrast', cssExtra: 'contrast(135%) saturate(110%)' },
  { id: 'vintage', label: 'Warm Vintage', cssExtra: 'sepia(45%) contrast(108%)' },
  { id: 'cool', label: 'Cool Slate', cssExtra: 'hue-rotate(15deg) saturate(85%) brightness(103%)' },
  { id: 'invert', label: 'Invert', cssExtra: 'invert(100%)' },
];

export const CROP_ASPECT_OPTIONS: Array<{ id: CropAspect; label: string; ratio: number | null }> = [
  { id: 'original', label: 'Orig', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
];

export function buildCanvasFilter(state: Pick<PhotoEditState, 'brightness' | 'contrast' | 'saturation' | 'filter'>): string {
  const parts = [
    `brightness(${Math.max(50, Math.min(180, state.brightness))}%)`,
    `contrast(${Math.max(50, Math.min(200, state.contrast))}%)`,
    `saturate(${Math.max(0, Math.min(220, state.saturation))}%)`,
  ];
  const preset = PHOTO_FILTER_PRESETS.find((p) => p.id === state.filter);
  if (preset?.cssExtra) parts.push(preset.cssExtra);
  return parts.join(' ');
}

export function computeOutputDimensions(
  srcWidth: number,
  srcHeight: number,
  cropAspect: CropAspect,
  maxOutputPx: number,
): { width: number; height: number } {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const aspectDef = CROP_ASPECT_OPTIONS.find((o) => o.id === cropAspect);
  const targetRatio = aspectDef?.ratio ?? safeW / safeH;

  let baseW = safeW;
  let baseH = safeH;
  if (safeW / safeH > targetRatio) {
    baseH = safeH;
    baseW = Math.round(safeH * targetRatio);
  } else {
    baseW = safeW;
    baseH = Math.round(safeW / targetRatio);
  }

  const cap = maxOutputPx > 0 ? Math.min(2400, Math.max(200, maxOutputPx)) : Math.min(2400, Math.max(baseW, baseH));
  const longest = Math.max(baseW, baseH);
  const scale = longest > cap || maxOutputPx > 0 ? cap / longest : 1;

  return {
    width: Math.max(1, Math.round(baseW * scale)),
    height: Math.max(1, Math.round(baseH * scale)),
  };
}

export function computeCropSourceRect(
  srcWidth: number,
  srcHeight: number,
  targetRatio: number,
  zoom: number,
  panX: number,
  panY: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const safeZoom = Math.max(1, Math.min(3, zoom));
  let baseW = srcWidth;
  let baseH = srcHeight;
  if (srcWidth / srcHeight > targetRatio) {
    baseW = srcHeight * targetRatio;
  } else {
    baseH = srcWidth / targetRatio;
  }

  const sw = Math.max(1, baseW / safeZoom);
  const sh = Math.max(1, baseH / safeZoom);
  const maxOffsetX = Math.max(0, (srcWidth - sw) / 2);
  const maxOffsetY = Math.max(0, (srcHeight - sh) / 2);

  const clampedPanX = Math.max(-100, Math.min(100, panX)) / 100;
  const clampedPanY = Math.max(-100, Math.min(100, panY)) / 100;

  const sx = Math.max(0, Math.min(srcWidth - sw, (srcWidth - sw) / 2 - clampedPanX * maxOffsetX));
  const sy = Math.max(0, Math.min(srcHeight - sh, (srcHeight - sh) / 2 - clampedPanY * maxOffsetY));
  return { sx, sy, sw, sh };
}

export function renderEditedImageToDataUrl(
  img: HTMLImageElement,
  state: PhotoEditState,
  format: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.92,
): string {
  const natW = img.naturalWidth || img.width || 800;
  const natH = img.naturalHeight || img.height || 800;
  const { width, height } = computeOutputDimensions(natW, natH, state.cropAspect, state.maxOutputPx);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }

  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  const targetRatio = width / height;
  const { sx, sy, sw, sh } = computeCropSourceRect(natW, natH, targetRatio, state.zoom, state.panX, state.panY);

  ctx.save();
  ctx.filter = buildCanvasFilter(state);
  ctx.translate(width / 2, height / 2);
  ctx.rotate((state.rotation * Math.PI) / 180);
  ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
  ctx.drawImage(img, sx, sy, sw, sh, -width / 2, -height / 2, width, height);
  ctx.restore();

  const overlay = state.overlayText.trim();
  if (overlay) {
    const fontSize = Math.max(16, Math.round((Math.min(width, height) * state.overlaySizePct) / 100));
    ctx.save();
    ctx.filter = 'none';
    ctx.font = `700 ${fontSize}px Archivo, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y =
      state.overlayPosition === 'top'
        ? Math.round(height * 0.14)
        : state.overlayPosition === 'bottom'
          ? Math.round(height * 0.86)
          : Math.round(height * 0.5);
    ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.12));
    ctx.strokeStyle = state.overlayColor.toLowerCase() === '#000000' ? 'rgba(255,255,255,0.65)' : 'rgba(3,4,10,0.72)';
    ctx.strokeText(overlay, width / 2, y, width * 0.9);
    ctx.fillStyle = state.overlayColor || '#FFFFFF';
    ctx.fillText(overlay, width / 2, y, width * 0.9);
    ctx.restore();
  }

  return canvas.toDataURL(format, format === 'image/jpeg' ? quality : undefined);
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image in browser Canvas.'));
    img.src = src;
  });
}
