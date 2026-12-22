import { useEffect, useRef, useState } from 'react';
import { Move, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import type { CustomLayer, GarmentSide } from '../../shared/types';
import { PRINT_AREA_SPECS, clampToPrintBounds } from '../../shared/pricing';
import { drawStudioSideCanvas } from '../../three/studioDraw';

interface PlacementCanvas2DProps {
  side: GarmentSide;
  colorHex: string;
  layers: CustomLayer[];
  selectedLayerId: string | null;
  showBoundaries: boolean;
  onSelectLayer: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<CustomLayer>, commitHistory?: boolean) => void;
  clampInsideSafeArea?: boolean;
}

export function PlacementCanvas2D({
  side,
  colorHex,
  layers,
  selectedLayerId,
  showBoundaries,
  onSelectLayer,
  onUpdateLayer,
  clampInsideSafeArea = true,
}: PlacementCanvas2DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragRef = useRef<{
    layerId: string;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const [imageTick, setImageTick] = useState(0);

  const isSleeve = side === 'left_sleeve' || side === 'right_sleeve';
  const canvasW = 640;
  const canvasH = isSleeve ? 640 : 800;

  // Load any uncached image sources
  useEffect(() => {
    layers.forEach((l) => {
      if (l.type === 'image' && l.src && !imageCacheRef.current.has(l.src)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => setImageTick((t) => t + 1);
        img.src = l.src;
        imageCacheRef.current.set(l.src, img);
      }
    });
  }, [layers]);

  // Repaint 2D studio canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawStudioSideCanvas(canvas, colorHex, side, layers, imageCacheRef.current, {
      transparent: false,
      showBoundaries,
      selectedLayerId,
    });
  }, [colorHex, side, layers, selectedLayerId, showBoundaries, imageTick]);

  const toNormalizedCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / Math.max(1, rect.width),
      y: (clientY - rect.top) / Math.max(1, rect.height),
    };
  };

  const findHitLayer = (nx: number, ny: number): CustomLayer | null => {
    const sideLayers = layers.filter((l) => l.side === side && l.visible !== false);
    for (let i = sideLayers.length - 1; i >= 0; i--) {
      const l = sideLayers[i];
      const radiusX = Math.max(0.11, 0.2 * (l.scale || 1));
      const radiusY = Math.max(0.09, 0.14 * (l.scale || 1));
      if (Math.abs(nx - l.x) <= radiusX && Math.abs(ny - l.y) <= radiusY) {
        return l;
      }
    }
    return null;
  };

  const safeBounds =
    side === 'front'
      ? PRINT_AREA_SPECS.find((p) => p.id === 'full_front')!.bounds
      : side === 'back'
        ? PRINT_AREA_SPECS.find((p) => p.id === 'full_back')!.bounds
        : PRINT_AREA_SPECS.find((p) => p.id === side)!.bounds;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toNormalizedCoords(e.clientX, e.clientY);
    const hit = findHitLayer(x, y);
    if (!hit) {
      onSelectLayer(null);
      return;
    }
    onSelectLayer(hit.id);
    if (hit.locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      layerId: hit.id,
      startX: x,
      startY: y,
      originX: hit.x,
      originY: hit.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, y } = toNormalizedCoords(e.clientX, e.clientY);
    let nextX = drag.originX + (x - drag.startX);
    let nextY = drag.originY + (y - drag.startY);
    if (clampInsideSafeArea) {
      const clamped = clampToPrintBounds(nextX, nextY, safeBounds);
      nextX = clamped.x;
      nextY = clamped.y;
    } else {
      nextX = Math.max(0.06, Math.min(0.94, nextX));
      nextY = Math.max(0.06, Math.min(0.94, nextY));
    }
    drag.moved = true;
    onUpdateLayer(drag.layerId, { x: Number(nextX.toFixed(3)), y: Number(nextY.toFixed(3)) }, false);
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag?.moved) {
      const target = layers.find((l) => l.id === drag.layerId);
      if (target) {
        onUpdateLayer(drag.layerId, { x: target.x, y: target.y }, true);
      }
    }
  };

  const selectedLayer = layers.find((l) => l.id === selectedLayerId && l.side === side) || null;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#060913] p-4 sm:p-6 overflow-hidden">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono uppercase tracking-[0.12em] text-[#AAB4C3]">
        <span className="inline-flex items-center gap-1.5 text-[#8EC5FF]">
          <Move className="w-3.5 h-3.5" />
          Drag artwork to position
        </span>
        <span className="text-white/20">·</span>
        <span>{side.replace('_', ' ')} print zone</span>
      </div>

      <div className="relative w-full max-w-[440px] flex-1 min-h-0 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          data-testid="placement-canvas-2d"
          className="max-h-full max-w-full w-auto h-auto border border-white/15 shadow-2xl touch-none cursor-grab active:cursor-grabbing"
          style={{ aspectRatio: `${canvasW} / ${canvasH}` }}
        />
      </div>

      {selectedLayer && !selectedLayer.locked && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 bg-[#03040A]/90 border border-white/12 px-3 py-2">
          <button
            type="button"
            onClick={() =>
              onUpdateLayer(
                selectedLayer.id,
                { scale: Number(Math.max(0.2, (selectedLayer.scale || 1) - 0.1).toFixed(2)) },
                true,
              )
            }
            className="p-1.5 text-[#E8EDF7] hover:bg-white/10"
            aria-label="Scale down artwork"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-mono text-[#AAB4C3] w-12 text-center">
            {Math.round((selectedLayer.scale || 1) * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              onUpdateLayer(
                selectedLayer.id,
                { scale: Number(Math.min(2.4, (selectedLayer.scale || 1) + 0.1).toFixed(2)) },
                true,
              )
            }
            className="p-1.5 text-[#E8EDF7] hover:bg-white/10"
            aria-label="Scale up artwork"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-white/15 mx-1" />
          <button
            type="button"
            onClick={() =>
              onUpdateLayer(
                selectedLayer.id,
                { rotation: ((selectedLayer.rotation || 0) + 15) % 360 },
                true,
              )
            }
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-[#E8EDF7] hover:bg-white/10"
          >
            <RotateCw className="w-3.5 h-3.5" />
            {Math.round(selectedLayer.rotation || 0)}°
          </button>
        </div>
      )}
    </div>
  );
}
