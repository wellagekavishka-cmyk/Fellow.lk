import { useEffect, useRef, useState } from 'react';
import type { MotifKey } from '../shared/types';
import { isLightHex } from '../shared/utils';
import { GarmentArtwork } from './GarmentArtworks';

export type ModelGarmentView = 'model' | 'front' | 'back' | 'detail';

interface ModelGarmentViewerProps {
  gender: 'men' | 'women' | 'unisex';
  colorHex: string;
  colorName?: string;
  motif: MotifKey;
  view?: ModelGarmentView;
  fit?: string;
  alt?: string;
  className?: string;
  compact?: boolean;
}

const MALE_FRONT_SRC = '/src/assets/images/men_editorial_front_studio_1797842942616.jpg';
const MALE_BACK_SRC = '/src/assets/images/men_studio_back_tee_1797842959316.jpg';
const FEMALE_FRONT_SRC = '/src/assets/images/collection_womens_streetwear_1797778300472.jpg';
const FEMALE_CROPPED_SRC = '/src/assets/images/women_cropped_editorial_tee_1797842942678.jpg';
const FEMALE_BACK_SRC = '/src/assets/images/women_studio_back_tee_1797842940682.jpg';

interface GarmentRig {
  src: string;
  polygon: Array<[number, number]>; // Normalized 0..1 coordinates
  baseMode: 'dark' | 'light' | 'navy';
  // Artwork placement bounds in normalized 0..1 image space
  artBox: { cx: number; cy: number; w: number; h: number; rotate?: number };
  objectPosition: string;
}

/**
 * Calibrated real-model garment segmentation polygons matching cohesive dark-navy studio photography.
 * Combined with luminance/chroma fabric affinity + skin/hair guards so ONLY the shirt fabric
 * is recoloured — face, skin, hair, accessories, trousers, and background stay untouched.
 */
const MALE_FRONT_RIG: GarmentRig = {
  src: MALE_FRONT_SRC,
  baseMode: 'light',
  objectPosition: '50% 18%',
  polygon: [
    [0.41, 0.175],
    [0.50, 0.165],
    [0.59, 0.175],
    [0.68, 0.220],
    [0.725, 0.305],
    [0.770, 0.415],
    [0.652, 0.425],
    [0.646, 0.595],
    [0.495, 0.605],
    [0.354, 0.595],
    [0.348, 0.425],
    [0.240, 0.415],
    [0.285, 0.305],
    [0.325, 0.220],
  ],
  artBox: { cx: 0.50, cy: 0.365, w: 0.22, h: 0.22, rotate: 0 },
};

const MALE_BACK_RIG: GarmentRig = {
  src: MALE_BACK_SRC,
  baseMode: 'light',
  objectPosition: '50% 18%',
  polygon: [
    [0.41, 0.175],
    [0.50, 0.170],
    [0.59, 0.175],
    [0.67, 0.218],
    [0.715, 0.315],
    [0.735, 0.395],
    [0.655, 0.415],
    [0.640, 0.562],
    [0.498, 0.570],
    [0.360, 0.562],
    [0.345, 0.415],
    [0.270, 0.395],
    [0.300, 0.305],
    [0.338, 0.218],
  ],
  artBox: { cx: 0.50, cy: 0.36, w: 0.21, h: 0.25, rotate: 0 },
};

const FEMALE_FRONT_RIG: GarmentRig = {
  src: FEMALE_FRONT_SRC,
  baseMode: 'light',
  objectPosition: '50% 18%',
  polygon: [
    [0.340, 0.190],
    [0.470, 0.190],
    [0.585, 0.190],
    [0.675, 0.200],
    [0.735, 0.305],
    [0.742, 0.412],
    [0.662, 0.422],
    [0.642, 0.470],
    [0.570, 0.478],
    [0.495, 0.506],
    [0.342, 0.538],
    [0.278, 0.410],
    [0.272, 0.305],
    [0.315, 0.210],
  ],
  artBox: { cx: 0.502, cy: 0.320, w: 0.18, h: 0.16, rotate: -1 },
};

const FEMALE_CROPPED_RIG: GarmentRig = {
  src: FEMALE_CROPPED_SRC,
  baseMode: 'dark',
  objectPosition: '50% 18%',
  polygon: [
    [0.39, 0.275],
    [0.495, 0.275],
    [0.60, 0.275],
    [0.72, 0.315],
    [0.785, 0.425],
    [0.825, 0.545],
    [0.695, 0.560],
    [0.688, 0.682],
    [0.50, 0.690],
    [0.315, 0.682],
    [0.305, 0.555],
    [0.180, 0.530],
    [0.235, 0.415],
    [0.285, 0.318],
  ],
  artBox: { cx: 0.50, cy: 0.455, w: 0.22, h: 0.21, rotate: 0 },
};

const FEMALE_BACK_RIG: GarmentRig = {
  src: FEMALE_BACK_SRC,
  baseMode: 'light',
  objectPosition: '50% 18%',
  polygon: [
    [0.405, 0.245],
    [0.50, 0.240],
    [0.595, 0.245],
    [0.725, 0.290],
    [0.775, 0.405],
    [0.805, 0.520],
    [0.685, 0.540],
    [0.695, 0.805],
    [0.50, 0.818],
    [0.305, 0.805],
    [0.315, 0.535],
    [0.195, 0.515],
    [0.245, 0.395],
    [0.290, 0.290],
  ],
  artBox: { cx: 0.50, cy: 0.505, w: 0.24, h: 0.28, rotate: 0 },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [13, 15, 20];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Cache loaded base images AND recoloured garment canvases so colour switching & 18+ card grids are instant
const imageCache = new Map<string, HTMLImageElement>();
const recoloredCache = new Map<string, HTMLCanvasElement>();
function loadImageCached(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

// Soft skin-tone affinity (0 = not skin, 1 = clear skin tone) so warm neck, forearms, and
// face near collar/sleeves never get dyed.
function skinAffinity(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;
  if (r < 95 || g < 55 || r <= g || g <= b - 6) return 0;
  const warmDiff = r - b;
  return smoothstep(26, 48, warmDiff) * smoothstep(24, 46, sat);
}

/**
 * Photorealistic garment-only colour changer on real male & female fashion model photos.
 * Preserves face, skin, hair, accessories, trousers, background, lighting folds, AND artwork.
 */
export function ModelGarmentViewer({
  gender,
  colorHex,
  colorName = 'Black',
  motif,
  view = 'model',
  fit = 'Oversized',
  alt = 'FELLOW Streetwear model preview',
  className = '',
  compact = false,
}: ModelGarmentViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgSize, setImgSize] = useState<{ w: number; h: number }>({ w: 960, h: 1280 });
  const [ready, setReady] = useState(false);

  const isFemale = gender === 'women';
  const isCropped = fit.toLowerCase().includes('crop');
  const rig: GarmentRig =
    isFemale
      ? view === 'back'
        ? FEMALE_BACK_RIG
        : isCropped
          ? FEMALE_CROPPED_RIG
          : FEMALE_FRONT_RIG
      : view === 'back'
        ? MALE_BACK_RIG
        : MALE_FRONT_RIG;

  useEffect(() => {
    let cancelled = false;

    loadImageCached(rig.src)
      .then((img) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Render at crisp balanced resolution for instant swatch switching
        const maxSide = view === 'detail' ? 1000 : compact ? 320 : 640;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.width = w;
        canvas.height = h;
        setImgSize({ w, h });

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const cacheKey = `${rig.src}|${colorHex.toLowerCase()}|${w}x${h}`;
        const cached = recoloredCache.get(cacheKey);
        if (cached) {
          ctx.drawImage(cached, 0, 0, w, h);
          setReady(true);
          return;
        }

        // Work on an offscreen buffer so we can cache the finished recoloured garment cleanly
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (!octx) return;

        // 1. Draw untouched real photograph
        octx.drawImage(img, 0, 0, w, h);

        // 2. Build tight, crisply anti-aliased garment bounding mask
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = w;
        maskCanvas.height = h;
        const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
        if (!mctx) return;

        mctx.clearRect(0, 0, w, h);
        mctx.fillStyle = '#FFFFFF';
        // Crisp 1px edge feathering (prevents glowing halos against dark/navy studio backdrops)
        mctx.filter = rig.baseMode === 'light' ? 'blur(1.2px)' : 'blur(0.9px)';
        mctx.beginPath();
        rig.polygon.forEach(([px, py], i) => {
          const x = px * w;
          const y = py * h;
          if (i === 0) mctx.moveTo(x, y);
          else mctx.lineTo(x, y);
        });
        mctx.closePath();
        mctx.fill();
        mctx.filter = 'none';

        // 3. Apply physically calibrated fabric recolouring ONLY on true shirt fabric pixels
        const imgData = octx.getImageData(0, 0, w, h);
        const maskData = mctx.getImageData(0, 0, w, h).data;
        const pixels = imgData.data;
        const [tr, tg, tb] = hexToRgb(colorHex);
        const targetLuma = (0.2126 * tr + 0.7152 * tg + 0.0722 * tb) / 255;

        // Sample average fabric luminance inside center torso for realistic cotton fold preservation
        let sumL = 0;
        let cntL = 0;
        const sx0 = Math.round((rig.artBox.cx - 0.07) * w);
        const sx1 = Math.round((rig.artBox.cx + 0.07) * w);
        const sy0 = Math.round((rig.artBox.cy - 0.05) * h);
        const sy1 = Math.round((rig.artBox.cy + 0.07) * h);
        for (let y = Math.max(0, sy0); y < Math.min(h, sy1); y += 2) {
          for (let x = Math.max(0, sx0); x < Math.min(w, sx1); x += 2) {
            const i = (y * w + x) * 4;
            const lum = (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
            if (rig.baseMode === 'dark' && lum > 0.36) continue;
            if (rig.baseMode === 'light' && lum < 0.34) continue;
            sumL += lum;
            cntL += 1;
          }
        }
        const avgL = cntL > 0 ? Math.max(0.06, sumL / cntL) : rig.baseMode === 'light' ? 0.80 : 0.14;

        for (let y = 0; y < h; y += 1) {
          const ny = y / h;
          for (let x = 0; x < w; x += 1) {
            const i = (y * w + x) * 4;
            const polyAlpha = maskData[i + 3] / 255;
            if (polyAlpha < 0.02) continue;

            const r = pixels[i];
            const g = pixels[i + 1];
            const b = pixels[i + 2];
            const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
            const maxC = Math.max(r, g, b);
            const minC = Math.min(r, g, b);
            const sat = maxC - minC;
            const skin = skinAffinity(r, g, b);

            let fabricWeight = polyAlpha;

            if (rig.baseMode === 'light') {
              const brightEnough = smoothstep(0.24, 0.38, lum);
              const neutralEnough = 1 - smoothstep(42, 84, sat);
              const creaseGuard = ny > 0.16 && ny < 0.83 ? smoothstep(0.18, 0.32, lum) * neutralEnough : brightEnough * neutralEnough;
              fabricWeight *= Math.max(brightEnough * neutralEnough, creaseGuard * 0.94);
              fabricWeight *= 1 - skin * 0.96;
            } else if (rig.baseMode === 'dark') {
              const aboveBg = smoothstep(0.055, 0.095, lum);
              const darkEnough = 1 - smoothstep(0.32, 0.48, lum);
              const neutralEnough = 1 - smoothstep(32, 68, sat);
              fabricWeight *= aboveBg * darkEnough * neutralEnough;
              fabricWeight *= 1 - skin * 0.95;
            } else {
              const darkNavyEnough = 1 - smoothstep(0.26, 0.40, lum);
              fabricWeight *= darkNavyEnough;
              fabricWeight *= 1 - skin * 0.95;
            }

            if (fabricWeight < 0.02) continue;

            let shade: number;
            if (rig.baseMode === 'light') {
              shade = Math.pow(Math.max(0.08, lum / avgL), 1.08);
              shade = Math.min(1.15, Math.max(0.30, shade));
            } else {
              const rawRatio = lum / avgL;
              const dampened = 0.90 + (rawRatio - 1) * (targetLuma > 0.5 ? 0.34 : 0.56);
              shade = Math.min(1.22, Math.max(0.34, dampened));
            }

            const nr = Math.min(255, Math.max(0, tr * shade + (targetLuma > 0.55 ? 2 : 0)));
            const ng = Math.min(255, Math.max(0, tg * shade + (targetLuma > 0.55 ? 3 : 1)));
            const nb = Math.min(255, Math.max(0, tb * shade + (targetLuma > 0.55 ? 5 : 3)));

            const mixFactor = rig.baseMode === 'dark' && targetLuma < 0.14 ? fabricWeight * 0.72 : fabricWeight;
            pixels[i] = Math.round(r * (1 - mixFactor) + nr * mixFactor);
            pixels[i + 1] = Math.round(g * (1 - mixFactor) + ng * mixFactor);
            pixels[i + 2] = Math.round(b * (1 - mixFactor) + nb * mixFactor);
          }
        }

        octx.putImageData(imgData, 0, 0);
        if (recoloredCache.size > 48) {
          const oldest = recoloredCache.keys().next().value;
          if (oldest) recoloredCache.delete(oldest);
        }
        recoloredCache.set(cacheKey, off);
        ctx.drawImage(off, 0, 0, w, h);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, [rig, colorHex, isFemale, view, compact]);

  const lightFabric = isLightHex(colorHex);
  const ink = lightFabric ? '#0B1220' : '#F4F7FC';
  const accent = lightFabric ? '#123B8C' : '#75B7FF';

  const aspectRatio = imgSize.w / imgSize.h;
  const artLeft = `${(rig.artBox.cx - rig.artBox.w / 2) * 100}%`;
  const artTop = `${(rig.artBox.cy - rig.artBox.h / 2) * 100}%`;
  const artWidth = `${rig.artBox.w * 100}%`;
  const artHeight = `${rig.artBox.h * 100}%`;

  const zoomTransform =
    view === 'detail'
      ? `scale(2.15) translate(${(0.5 - rig.artBox.cx) * 100}%, ${(0.5 - rig.artBox.cy) * 100}%)`
      : 'scale(1)';

  const artSide: 'front' | 'back' = view === 'back' ? 'back' : 'front';

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#060913] flex items-center justify-center ${className}`}
      data-testid="model-garment-viewer"
      data-gender={gender}
      data-color={colorName}
      data-color-hex={colorHex}
      data-view={view}
    >
      <div
        className="relative w-full h-full flex items-center justify-center overflow-hidden transition-transform duration-500 ease-out"
        style={{ transform: zoomTransform, transformOrigin: 'center center' }}
      >
        <div className="relative h-full w-full flex items-center justify-center">
          <div className="relative max-w-full max-h-full" style={{ aspectRatio: String(aspectRatio), width: '100%', height: '100%' }}>
            <canvas
              ref={canvasRef}
              aria-label={alt}
              className={`w-full h-full object-cover object-top block transition-opacity duration-300 ${
                ready ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Crisp Printed Artwork Layer — ALWAYS composited ABOVE the recoloured fabric mask
                so artwork colours remain 100% accurate and sharp! */}
            {motif !== 'studio-blank' && ready && (
              <svg
                viewBox="86 92 148 168"
                className="absolute pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
                style={{
                  left: artLeft,
                  top: artTop,
                  width: artWidth,
                  height: artHeight,
                  transform: `rotate(${rig.artBox.rotate || 0}deg)`,
                  opacity: lightFabric ? 0.94 : 0.96,
                  mixBlendMode: lightFabric ? 'multiply' : 'screen',
                }}
                aria-hidden="true"
              >
                <GarmentArtwork motif={motif} side={artSide} ink={ink} accent={accent} />
              </svg>
            )}
          </div>
        </div>
      </div>

      {view === 'detail' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}

      {!compact && (
        <span className="absolute bottom-2.5 left-3 text-[10px] font-mono uppercase tracking-[0.12em] text-[#E8EDF7]/85 bg-[#03040A]/70 px-2 py-0.5 border border-white/10 pointer-events-none transition-opacity duration-200 group-hover:opacity-0">
          {view === 'detail' ? 'Close-Up Print' : view === 'back' ? 'Back View' : isFemale ? 'Women Model' : 'Men Model'} · {colorName}
        </span>
      )}
    </div>
  );
}
