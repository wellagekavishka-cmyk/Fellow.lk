import type { CustomLayer, GarmentSide } from '../shared/types';
import { PRINT_AREA_SPECS } from '../shared/pricing';

/**
 * Shared Canva-grade canvas renderer powering:
 * 1. Live Three.js 3D garment textures (with shirt base colour + cotton contour shading)
 * 2. Interactive 2D placement preview (with optional printable-area boundary guides)
 * 3. High-resolution transparent PNG print-ready production exports (1600×2000 front/back, 1200×1200 sleeves)
 */
export function drawStudioSideCanvas(
  canvas: HTMLCanvasElement,
  colorHex: string,
  side: GarmentSide,
  layers: CustomLayer[],
  imageCache: Map<string, HTMLImageElement>,
  options?: {
    transparent?: boolean;
    showBoundaries?: boolean;
    selectedLayerId?: string | null;
  },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const transparent = Boolean(options?.transparent);

  ctx.clearRect(0, 0, w, h);

  if (!transparent) {
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle multi-axis studio cotton shading beneath artwork so folds & edges feel tangible
    const sideGrad = ctx.createLinearGradient(0, 0, w, 0);
    sideGrad.addColorStop(0, 'rgba(0,0,0,0.19)');
    sideGrad.addColorStop(0.18, 'rgba(0,0,0,0.04)');
    sideGrad.addColorStop(0.42, 'rgba(255,255,255,0.04)');
    sideGrad.addColorStop(0.58, 'rgba(255,255,255,0.03)');
    sideGrad.addColorStop(0.82, 'rgba(0,0,0,0.04)');
    sideGrad.addColorStop(1, 'rgba(0,0,0,0.19)');
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, w, h);

    const vGrad = ctx.createLinearGradient(0, 0, 0, h);
    vGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
    vGrad.addColorStop(0.28, 'rgba(255,255,255,0.025)');
    vGrad.addColorStop(0.72, 'rgba(0,0,0,0.03)');
    vGrad.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Optional printable-area boundary guide (never included on production print exports)
  if (options?.showBoundaries && !transparent) {
    const mainBounds =
      side === 'front'
        ? PRINT_AREA_SPECS.find((p) => p.id === 'full_front')!.bounds
        : side === 'back'
          ? PRINT_AREA_SPECS.find((p) => p.id === 'full_back')!.bounds
          : PRINT_AREA_SPECS.find((p) => p.id === side)!.bounds;

    ctx.save();
    ctx.strokeStyle = 'rgba(22, 119, 255, 0.72)';
    ctx.lineWidth = Math.max(1.5, w * 0.003);
    ctx.setLineDash([Math.round(w * 0.016), Math.round(w * 0.012)]);
    ctx.strokeRect(
      mainBounds.x * w,
      mainBounds.y * h,
      mainBounds.w * w,
      mainBounds.h * h,
    );
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(142, 197, 255, 0.85)';
    ctx.font = `600 ${Math.round(w * 0.02)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('SAFE PRINT AREA', mainBounds.x * w + 4, mainBounds.y * h - 6);

    if (side === 'back') {
      const neckSpec = PRINT_AREA_SPECS.find((p) => p.id === 'back_neck');
      if (neckSpec) {
        const nb = neckSpec.bounds;
        ctx.strokeStyle = 'rgba(142, 197, 255, 0.72)';
        ctx.lineWidth = Math.max(1.2, w * 0.0025);
        ctx.setLineDash([Math.round(w * 0.012), Math.round(w * 0.01)]);
        ctx.strokeRect(nb.x * w, nb.y * h, nb.w * w, nb.h * h);
        ctx.setLineDash([]);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `600 ${Math.round(w * 0.018)}px "JetBrains Mono", monospace`;
        ctx.fillText('BACK NECK LOGO', (nb.x + nb.w / 2) * w, (nb.y + nb.h / 2) * h);
      }
    }
    ctx.restore();
  }

  const sideLayers = layers.filter((l) => l.side === side && l.visible !== false);
  for (const layer of sideLayers) {
    ctx.save();
    const cx = layer.x * w;
    const cy = layer.y * h;
    ctx.translate(cx, cy);
    ctx.rotate(((layer.rotation || 0) * Math.PI) / 180);
    ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
    ctx.globalAlpha = Math.max(0.05, Math.min(1, layer.opacity ?? 1));

    if (layer.type === 'text' && layer.text) {
      const fontSize = (layer.fontSize || 48) * (w / 512) * (layer.scale || 1);
      const fontStyle = layer.fontStyle === 'italic' ? 'italic' : 'normal';
      const weight = layer.fontWeight || '700';
      const family = layer.fontFamily || 'Archivo, sans-serif';
      const align = layer.textAlign || 'center';
      const letterSpacingPx = (layer.letterSpacing || 0) * (w / 512) * (layer.scale || 1);

      ctx.font = `${fontStyle} ${weight} ${fontSize}px "${family}", Georgia, sans-serif`;
      ctx.fillStyle = layer.color || '#FFFFFF';
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';

      const lines = layer.text.split('\n');
      const lineHeight = fontSize * 1.16;
      const startY = -((lines.length - 1) * lineHeight) / 2;

      lines.forEach((line, idx) => {
        const yPos = startY + idx * lineHeight;
        if (Math.abs(letterSpacingPx) > 0.2) {
          drawTrackedText(ctx, line, 0, yPos, letterSpacingPx, align);
        } else {
          ctx.fillText(line, 0, yPos);
        }
      });
    } else if (layer.type === 'image' && layer.src) {
      const img = imageCache.get(layer.src);
      if (img && img.complete && img.naturalWidth > 0) {
        const crop = layer.crop || { top: 0, right: 0, bottom: 0, left: 0 };
        const cl = Math.max(0, Math.min(0.45, crop.left || 0));
        const cr = Math.max(0, Math.min(0.45, crop.right || 0));
        const ct = Math.max(0, Math.min(0.45, crop.top || 0));
        const cb = Math.max(0, Math.min(0.45, crop.bottom || 0));

        const sx = img.naturalWidth * cl;
        const sy = img.naturalHeight * ct;
        const sw = Math.max(1, img.naturalWidth * (1 - cl - cr));
        const sh = Math.max(1, img.naturalHeight * (1 - ct - cb));

        const baseW = w * 0.38 * (layer.scale || 1);
        const aspect = sh / sw;
        const drawH = baseW * aspect;
        ctx.drawImage(img, sx, sy, sw, sh, -baseW / 2, -drawH / 2, baseW, drawH);
      }
    } else if (layer.type === 'shape') {
      drawShapeLayer(ctx, layer, w);
    }

    // Active selection outline (only on interactive 2D edit views)
    if (options?.selectedLayerId && layer.id === options.selectedLayerId && !transparent) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#1677FF';
      ctx.lineWidth = Math.max(1.5, w * 0.004);
      const box = w * 0.2 * Math.max(0.4, layer.scale || 1);
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-box, -box * 0.65, box * 2, box * 1.3);
      ctx.setLineDash([]);
    }

    ctx.restore();
  }
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'left' | 'center' | 'right',
) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * spacing;
  let cursor = x;
  if (align === 'center') cursor = x - totalWidth / 2;
  else if (align === 'right') cursor = x - totalWidth;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursor, y);
    cursor += widths[idx] + spacing;
  });
}

function drawShapeLayer(ctx: CanvasRenderingContext2D, layer: CustomLayer, canvasW: number) {
  const size = canvasW * 0.24 * (layer.scale || 1);
  const half = size / 2;
  const fill = layer.fillColor || layer.color || '#1677FF';
  const stroke = layer.strokeColor || '#FFFFFF';
  const strokeW = (layer.strokeWidth ?? 0) * (canvasW / 512);

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeW;

  ctx.beginPath();
  switch (layer.shapeKind) {
    case 'circle':
      ctx.arc(0, 0, half, 0, Math.PI * 2);
      ctx.fill();
      if (strokeW > 0) ctx.stroke();
      break;
    case 'ring':
      ctx.arc(0, 0, half, 0, Math.PI * 2);
      ctx.strokeStyle = fill;
      ctx.lineWidth = Math.max(4, size * 0.08);
      ctx.stroke();
      break;
    case 'triangle':
      ctx.moveTo(0, -half);
      ctx.lineTo(half, half * 0.85);
      ctx.lineTo(-half, half * 0.85);
      ctx.closePath();
      ctx.fill();
      if (strokeW > 0) ctx.stroke();
      break;
    case 'diamond':
      ctx.moveTo(0, -half);
      ctx.lineTo(half * 0.82, 0);
      ctx.lineTo(0, half);
      ctx.lineTo(-half * 0.82, 0);
      ctx.closePath();
      ctx.fill();
      if (strokeW > 0) ctx.stroke();
      break;
    case 'star': {
      const spikes = 5;
      const outer = half;
      const inner = half * 0.42;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      if (strokeW > 0) ctx.stroke();
      break;
    }
    case 'line':
      ctx.fillRect(-half * 1.1, -Math.max(2, size * 0.03), size * 1.1, Math.max(4, size * 0.06));
      break;
    case 'frame':
      ctx.strokeStyle = fill;
      ctx.lineWidth = Math.max(3, size * 0.055);
      ctx.strokeRect(-half * 1.1, -half * 0.72, size * 1.1, size * 0.72);
      break;
    case 'rect':
    default:
      ctx.fillRect(-half, -half * 0.65, size, size * 0.65);
      if (strokeW > 0) ctx.strokeRect(-half, -half * 0.65, size, size * 0.65);
      break;
  }
}

/** Built-in streetwear graphic sticker data URLs */
export function buildStickerDataUrl(kind: 'globe' | 'orbital' | 'barcode' | 'kanji-wave' | 'crown', color = '#FFFFFF'): string {
  const c = encodeURIComponent(color);
  let svg = '';
  if (kind === 'globe') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 200 200" fill="none" stroke="${c}" stroke-width="4"><circle cx="100" cy="100" r="82"/><ellipse cx="100" cy="100" rx="38" ry="82"/><line x1="18" y1="100" x2="182" y2="100"/><path d="M32 58 Q100 76 168 58"/><path d="M32 142 Q100 124 168 142"/></svg>`;
  } else if (kind === 'orbital') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="320" viewBox="0 0 220 160" fill="none"><ellipse cx="110" cy="80" rx="96" ry="30" transform="rotate(-18 110 80)" stroke="${c}" stroke-width="4"/><circle cx="110" cy="80" r="28" stroke="${c}" stroke-width="4"/><circle cx="192" cy="52" r="7" fill="%231677FF"/></svg>`;
  } else if (kind === 'barcode') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="180" viewBox="0 0 210 90" fill="${c}"><rect x="10" y="10" width="6" height="54"/><rect x="22" y="10" width="2" height="54"/><rect x="30" y="10" width="8" height="54"/><rect x="44" y="10" width="4" height="54"/><rect x="54" y="10" width="10" height="54"/><rect x="70" y="10" width="3" height="54"/><rect x="79" y="10" width="7" height="54"/><rect x="92" y="10" width="2" height="54"/><rect x="100" y="10" width="9" height="54"/><rect x="115" y="10" width="5" height="54"/><rect x="126" y="10" width="3" height="54"/><rect x="135" y="10" width="8" height="54"/><rect x="149" y="10" width="4" height="54"/><rect x="159" y="10" width="10" height="54"/><rect x="175" y="10" width="3" height="54"/><rect x="184" y="10" width="7" height="54"/><rect x="197" y="10" width="3" height="54"/><text x="105" y="82" text-anchor="middle" font-family="monospace" font-size="11" letter-spacing="5" fill="${c}">FLW-2026-ED01</text></svg>`;
  } else if (kind === 'kanji-wave') {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="78" stroke="${c}" stroke-width="3"/><path d="M26 112 C56 68 88 128 118 82 C136 56 158 92 174 84" stroke="${c}" stroke-width="5"/><path d="M36 134 C66 94 98 144 134 106 C150 90 162 110 172 106" stroke="%231677FF" stroke-width="4"/><text x="100" y="58" text-anchor="middle" font-family="serif" font-size="22" letter-spacing="6" fill="${c}">TOKYO</text></svg>`;
  } else {
    svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="320" viewBox="0 0 200 160" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="miter"><polygon points="24,126 18,46 66,86 100,28 134,86 182,46 176,126"/><line x1="24" y1="142" x2="176" y2="142" stroke="%231677FF" stroke-width="5"/></svg>`;
  }
  return `data:image/svg+xml;charset=utf-8,${svg}`;
}
