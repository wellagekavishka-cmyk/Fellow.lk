import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Bookmark,
  Box,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  FolderOpen,
  Grid3X3,
  Italic,
  Layers,
  LayoutTemplate,
  Lock,
  Move,
  Redo2,
  Save,
  Shapes,
  ShoppingBag,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Crop,
  ChevronRight,
  X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { apiRequest, getGuestDesignToken, uploadMediaFile } from '../lib/api';
import {
  ThreeCustomizer,
  type CameraViewPreset,
  type ThreeCustomizerControls,
  type ThreeDisplayLayout,
} from '../components/ThreeCustomizer';
import { PlacementCanvas2D } from '../components/studio/PlacementCanvas2D';
import { AiPhotoEditorPanel } from '../components/studio/AiPhotoEditorPanel';
import { FellowLogo, getOfficialFellowLogoDataUrl } from '../components/FellowLogo';
import {
  calculateCustomGarmentPrice,
  getPrintAreaSpec,
  PRINT_AREA_SPECS,
  PRINT_DIMENSIONS_LABEL,
} from '../shared/pricing';
import { evaluatePrintQuality } from '../shared/printQuality';
import { formatMoney, isLightHex } from '../shared/utils';
import { buildStickerDataUrl } from '../three/studioDraw';
import {
  GARMENT_SIZES,
  type CustomLayer,
  type GarmentSide,
  type PrintAreaId,
  type PrintMethod,
  type SavedDesign,
  type ShapeKind,
} from '../shared/types';

type LeftToolTab = 'upload' | 'ai' | 'uploads' | 'text' | 'graphics' | 'templates' | 'layers' | 'saved';

const STUDIO_FONTS = [
  { label: 'Cormorant Serif', value: 'Cormorant Garamond' },
  { label: 'Cinzel Luxury', value: 'Cinzel' },
  { label: 'Playfair Display', value: 'Playfair Display' },
  { label: 'Oswald Condensed', value: 'Oswald' },
  { label: 'Archivo Bold', value: 'Archivo' },
  { label: 'Manrope Clean', value: 'Manrope' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono' },
];

const FITS = ['Oversized', 'Regular', 'Boxy', 'Relaxed', 'Cropped'];
const PRINT_METHODS: PrintMethod[] = ['DTG', 'Screen Print', 'Embroidery'];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

const SHAPE_OPTIONS: Array<{ kind: ShapeKind; label: string }> = [
  { kind: 'rect', label: 'Rectangle' },
  { kind: 'circle', label: 'Circle' },
  { kind: 'ring', label: 'Ring' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'diamond', label: 'Diamond' },
  { kind: 'star', label: 'Star' },
  { kind: 'frame', label: 'Frame' },
  { kind: 'line', label: 'Line Bar' },
];

interface StarterTemplate {
  id: string;
  label: string;
  subtitle: string;
  colorName: string;
  colorHex: string;
  build: () => CustomLayer[];
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'fellow-classic',
    label: 'FELLOW Heritage',
    subtitle: 'Official monogram + stacked back',
    colorName: 'Black',
    colorHex: '#0D0F14',
    build: () => [
      {
        id: `tpl-${Date.now()}-1`,
        name: 'FELLOW Monogram (Chest)',
        type: 'image',
        area: 'left_chest',
        side: 'front',
        x: 0.64,
        y: 0.34,
        scale: 0.36,
        rotation: 0,
        opacity: 1,
        visible: true,
        src: getOfficialFellowLogoDataUrl('monogram', '#FFFFFF'),
        fileName: 'fellow-monogram.svg',
      },
      {
        id: `tpl-${Date.now()}-2`,
        name: 'FELLOW Stacked (Back)',
        type: 'image',
        area: 'center_back',
        side: 'back',
        x: 0.5,
        y: 0.45,
        scale: 1.05,
        rotation: 0,
        opacity: 1,
        visible: true,
        src: getOfficialFellowLogoDataUrl('stacked', '#FFFFFF'),
        fileName: 'fellow-stacked.svg',
      },
    ],
  },
  {
    id: 'galaxy-editorial',
    label: 'Galaxy Editorial',
    subtitle: 'Front serif + blue orbit bar',
    colorName: 'Black',
    colorHex: '#0D0F14',
    build: () => [
      {
        id: `tpl-${Date.now()}-3`,
        name: 'FELLOW Headline',
        type: 'text',
        area: 'center_chest',
        side: 'front',
        x: 0.5,
        y: 0.35,
        scale: 1,
        rotation: 0,
        opacity: 1,
        visible: true,
        text: 'FELLOW',
        fontFamily: 'Cormorant Garamond',
        fontSize: 58,
        fontWeight: '500',
        letterSpacing: 14,
        color: '#FFFFFF',
        textAlign: 'center',
      },
      {
        id: `tpl-${Date.now()}-4`,
        name: 'Accent Bar',
        type: 'shape',
        shapeKind: 'line',
        area: 'center_chest',
        side: 'front',
        x: 0.5,
        y: 0.44,
        scale: 0.52,
        rotation: 0,
        opacity: 1,
        visible: true,
        fillColor: '#1677FF',
      },
      {
        id: `tpl-${Date.now()}-5`,
        name: 'Subhead',
        type: 'text',
        area: 'center_chest',
        side: 'front',
        x: 0.5,
        y: 0.5,
        scale: 0.72,
        rotation: 0,
        opacity: 0.85,
        visible: true,
        text: 'EST. 2026 · GLOBAL STUDIO',
        fontFamily: 'JetBrains Mono',
        fontSize: 20,
        fontWeight: '500',
        letterSpacing: 4,
        color: '#8EC5FF',
        textAlign: 'center',
      },
    ],
  },
  {
    id: 'tokyo-street',
    label: 'Tokyo Drop',
    subtitle: 'Wave crest + sleeve mark',
    colorName: 'White',
    colorHex: '#F3F5F8',
    build: () => [
      {
        id: `tpl-${Date.now()}-6`,
        name: 'Tokyo Wave Crest',
        type: 'image',
        area: 'full_back',
        side: 'back',
        x: 0.5,
        y: 0.45,
        scale: 1.15,
        rotation: 0,
        opacity: 1,
        visible: true,
        src: buildStickerDataUrl('kanji-wave', '#0D0F14'),
        fileName: 'tokyo-wave.svg',
      },
      {
        id: `tpl-${Date.now()}-7`,
        name: 'Wordmark Front',
        type: 'image',
        area: 'center_chest',
        side: 'front',
        x: 0.5,
        y: 0.34,
        scale: 0.86,
        rotation: 0,
        opacity: 1,
        visible: true,
        src: getOfficialFellowLogoDataUrl('wordmark', '#0D0F14'),
        fileName: 'fellow-wordmark.svg',
      },
    ],
  },
  {
    id: 'minimal-sleeve',
    label: 'Minimalist Blank',
    subtitle: 'Clean chest mark + barcode',
    colorName: 'Navy Blue',
    colorHex: '#10203F',
    build: () => [
      {
        id: `tpl-${Date.now()}-8`,
        name: 'FELLOW Wordmark',
        type: 'text',
        area: 'left_chest',
        side: 'front',
        x: 0.64,
        y: 0.34,
        scale: 0.62,
        rotation: 0,
        opacity: 1,
        visible: true,
        text: 'FELLOW',
        fontFamily: 'Cinzel',
        fontSize: 38,
        fontWeight: '600',
        letterSpacing: 7,
        color: '#FFFFFF',
        textAlign: 'center',
      },
      {
        id: `tpl-${Date.now()}-9`,
        name: 'Edition Barcode',
        type: 'image',
        area: 'left_sleeve',
        side: 'left_sleeve',
        x: 0.5,
        y: 0.5,
        scale: 0.72,
        rotation: 0,
        opacity: 0.92,
        visible: true,
        src: buildStickerDataUrl('barcode', '#E8EDF7'),
        fileName: 'barcode.svg',
      },
    ],
  },
];

function sideFromCamera(preset: CameraViewPreset): GarmentSide {
  if (preset === 'back' || preset === 'back_neck') return 'back';
  if (preset === 'left_sleeve') return 'left_sleeve';
  if (preset === 'right_sleeve') return 'right_sleeve';
  return 'front';
}

function cameraFromSide(side: GarmentSide): CameraViewPreset {
  if (side === 'back') return 'back';
  if (side === 'left_sleeve') return 'left_sleeve';
  if (side === 'right_sleeve') return 'right_sleeve';
  return 'front';
}

export function CustomizePage() {
  const {
    settings,
    products,
    addToCart,
    navigate,
    notify,
    customizeSeedProduct,
    setCustomizeSeedProduct,
    user,
  } = useStore();

  const pricingConfig = settings.pricingConfig;
  const enabledSizes = pricingConfig.enabledSizes.length > 0 ? pricingConfig.enabledSizes : [...GARMENT_SIZES];
  const colorPalette =
    settings.customizerColors.length > 0
      ? settings.customizerColors
      : [
          { name: 'Black', hex: '#0D0F14' },
          { name: 'White', hex: '#F3F5F8' },
          { name: 'Navy Blue', hex: '#10203F' },
          { name: 'Midnight Blue', hex: '#091326' },
          { name: 'Charcoal', hex: '#232830' },
          { name: 'Grey', hex: '#647082' },
          { name: 'Cream', hex: '#EDE6D6' },
          { name: 'Beige', hex: '#C8B9A6' },
          { name: 'Burgundy', hex: '#5C1628' },
          { name: 'Forest Green', hex: '#16382C' },
          { name: 'Galaxy Blue', hex: '#123B8C' },
          { name: 'Slate Steel', hex: '#3A4C66' },
        ];

  const [designId, setDesignId] = useState<string | null>(null);
  const [designName, setDesignName] = useState('Untitled Studio Tee');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [fit, setFit] = useState('Oversized');
  const [fabricId, setFabricId] = useState(pricingConfig.fabricOptions[0]?.id || 'standard-280');
  const [printMethod, setPrintMethod] = useState<PrintMethod>('DTG');
  const [selectedColor, setSelectedColor] = useState(colorPalette[0]);
  const [size, setSize] = useState(enabledSizes.includes('L') ? 'L' : enabledSizes[0]);
  const [quantity, setQuantity] = useState(1);

  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [threeLayout, setThreeLayout] = useState<ThreeDisplayLayout>('dual');
  const [cameraPreset, setCameraPreset] = useState<CameraViewPreset>('front');
  const [showBoundaries, setShowBoundaries] = useState(false);
  const [previewOnly, setPreviewOnly] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftToolTab>('graphics');
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'tools' | 'options'>('none');
  const [activeArea, setActiveArea] = useState<PrintAreaId>('center_chest');

  const initialLayers = useMemo<CustomLayer[]>(
    () => [
      {
        id: 'initial-fellow-front',
        name: 'FELLOW Headline',
        type: 'text',
        area: 'center_chest',
        side: 'front',
        x: 0.5,
        y: 0.36,
        scale: 1,
        rotation: 0,
        opacity: 1,
        visible: true,
        text: 'FELLOW',
        fontFamily: 'Cormorant Garamond',
        fontSize: 54,
        fontWeight: '500',
        fontStyle: 'normal',
        textAlign: 'center',
        letterSpacing: 12,
        color: '#FFFFFF',
      },
    ],
    [],
  );

  const [layers, setLayers] = useState<CustomLayer[]>(initialLayers);
  const [history, setHistory] = useState<CustomLayer[][]>([initialLayers]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(initialLayers[0].id);

  // Uploaded assets gallery & saved designs
  const [uploadedAssets, setUploadedAssets] = useState<
    Array<{ id: string; url: string; name: string; preview: string }>
  >([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [loadingDesigns, setLoadingDesigns] = useState(false);
  const [savingDesign, setSavingDesign] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  // Quick text draft input
  const [newTextValue, setNewTextValue] = useState('WEAR YOUR ATTITUDE');
  const [newTextFont, setNewTextFont] = useState('Cormorant Garamond');

  const exporterRef = useRef<(() => Record<GarmentSide, string>) | null>(null);
  const controlsRef = useRef<ThreeCustomizerControls | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const guestHeaders = useCallback(
    () => ({ 'X-Guest-Design-Token': getGuestDesignToken() }),
    [],
  );

  // Apply seed product if navigating from PDP "Customize in 3D"
  useEffect(() => {
    if (!customizeSeedProduct) return;
    setGender(customizeSeedProduct.gender === 'women' ? 'female' : 'male');
    setFit(customizeSeedProduct.fit || 'Oversized');
    setDesignName(`${customizeSeedProduct.name} Custom`);
    const v = customizeSeedProduct.variants[0];
    if (v) {
      setSelectedColor({ name: v.color_name, hex: v.color_hex });
    }
    setCustomizeSeedProduct(null);
  }, [customizeSeedProduct, setCustomizeSeedProduct]);

  const activeSide = sideFromCamera(cameraPreset);
  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) || null,
    [layers, selectedLayerId],
  );

  const priceBreakdown = useMemo(
    () =>
      calculateCustomGarmentPrice({
        config: pricingConfig,
        size,
        colorName: selectedColor.name,
        fabricId,
        printMethod,
        layers,
        quantity,
      }),
    [pricingConfig, size, selectedColor.name, fabricId, printMethod, layers, quantity],
  );

  const commitLayers = useCallback(
    (next: CustomLayer[]) => {
      setLayers(next);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const updated = [...sliced, next].slice(-40);
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex],
  );

  const updateLayer = useCallback(
    (id: string, patch: Partial<CustomLayer>, commitHistory = false) => {
      setLayers((prev) => {
        const next = prev.map((l) => (l.id === id ? { ...l, ...patch } : l));
        if (commitHistory) {
          setHistory((h) => {
            const sliced = h.slice(0, historyIndex + 1);
            const updated = [...sliced, next].slice(-40);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
        }
        return next;
      });
    },
    [historyIndex],
  );

  const undo = () => {
    if (historyIndex <= 0) return;
    const idx = historyIndex - 1;
    setHistoryIndex(idx);
    setLayers(history[idx]);
  };

  const redo = () => {
    if (historyIndex >= history.length - 1) return;
    const idx = historyIndex + 1;
    setHistoryIndex(idx);
    setLayers(history[idx]);
  };

  const handleColorChange = (nextColor: { name: string; hex: string }) => {
    const prevIsLight = isLightHex(selectedColor.hex);
    const nextIsLight = isLightHex(nextColor.hex);
    setSelectedColor(nextColor);
    // Automatically flip ONLY default white/black monochrome text if garment flips light/dark while preserving all custom artwork!
    if (prevIsLight !== nextIsLight) {
      setLayers((prev) =>
        prev.map((l) => {
          if (l.type === 'text') {
            if (nextIsLight && l.color?.toUpperCase() === '#FFFFFF') {
              return { ...l, color: '#0D0F14' };
            }
            if (!nextIsLight && l.color?.toUpperCase() === '#0D0F14') {
              return { ...l, color: '#FFFFFF' };
            }
          }
          return l;
        }),
      );
    }
  };

  const applyAreaPreset = (areaId: PrintAreaId) => {
    const spec = getPrintAreaSpec(areaId);
    setActiveArea(areaId);
    setCameraPreset(areaId === 'back_neck' ? 'back_neck' : cameraFromSide(spec.side));
    if (selectedLayer && !selectedLayer.locked) {
      updateLayer(
        selectedLayer.id,
        {
          area: spec.id,
          side: spec.side,
          x: spec.x,
          y: spec.y,
          scale: Math.max(0.28, Math.min(1.5, selectedLayer.type === 'image' ? spec.scale : spec.scale)),
        },
        true,
      );
    }
  };

  const addTextLayer = (text = newTextValue, font = newTextFont) => {
    const spec = getPrintAreaSpec(activeArea);
    const ink = isLightHex(selectedColor.hex) ? '#0D0F14' : '#FFFFFF';
    const layer: CustomLayer = {
      id: `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: text.trim().slice(0, 22) || 'Text Layer',
      type: 'text',
      area: spec.id,
      side: spec.side,
      x: spec.x,
      y: spec.y,
      scale: 0.9,
      rotation: 0,
      opacity: 1,
      visible: true,
      text: text.trim() || 'FELLOW',
      fontFamily: font,
      fontSize: 44,
      fontWeight: '600',
      fontStyle: 'normal',
      textAlign: 'center',
      letterSpacing: 4,
      color: ink,
    };
    commitLayers([...layers, layer]);
    setSelectedLayerId(layer.id);
    setCameraPreset(cameraFromSide(spec.side));
  };

  const addShapeLayer = (kind: ShapeKind) => {
    const spec = getPrintAreaSpec(activeArea);
    const layer: CustomLayer = {
      id: `shp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${kind.charAt(0).toUpperCase() + kind.slice(1)} Shape`,
      type: 'shape',
      shapeKind: kind,
      area: spec.id,
      side: spec.side,
      x: spec.x,
      y: spec.y,
      scale: kind === 'line' ? 0.7 : 0.56,
      rotation: 0,
      opacity: 1,
      visible: true,
      fillColor: '#1677FF',
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
    };
    commitLayers([...layers, layer]);
    setSelectedLayerId(layer.id);
    setCameraPreset(cameraFromSide(spec.side));
  };

  const inspectImageMetrics = (dataUrl: string): Promise<{ width: number; height: number; hasTransparency: boolean }> =>
    new Promise((resolve) => {
      if (dataUrl.startsWith('data:image/svg')) {
        resolve({ width: 2000, height: 2000, hasTransparency: true });
        return;
      }
      const img = new Image();
      img.onload = () => {
        let hasTransparency = false;
        try {
          const probe = document.createElement('canvas');
          const pw = Math.min(64, Math.max(1, img.naturalWidth));
          const ph = Math.min(64, Math.max(1, img.naturalHeight));
          probe.width = pw;
          probe.height = ph;
          const pctx = probe.getContext('2d');
          if (pctx) {
            pctx.drawImage(img, 0, 0, pw, ph);
            const px = pctx.getImageData(0, 0, pw, ph).data;
            for (let i = 3; i < px.length; i += 4) {
              if (px[i] < 245) {
                hasTransparency = true;
                break;
              }
            }
          }
        } catch {
          hasTransparency = false;
        }
        resolve({ width: img.naturalWidth, height: img.naturalHeight, hasTransparency });
      };
      img.onerror = () => resolve({ width: 0, height: 0, hasTransparency: false });
      img.src = dataUrl;
    });

  const addImageDataLayer = (
    src: string,
    name: string,
    originalAssetUrl?: string,
    meta?: {
      naturalWidth?: number;
      naturalHeight?: number;
      hasTransparency?: boolean;
      aiEditId?: string;
      placementOverride?: { side: GarmentSide; area: PrintAreaId; x: number; y: number; scale: number } | null;
    },
  ) => {
    const spec = meta?.placementOverride
      ? {
          id: meta.placementOverride.area,
          side: meta.placementOverride.side,
          x: meta.placementOverride.x,
          y: meta.placementOverride.y,
          scale: meta.placementOverride.scale,
        }
      : getPrintAreaSpec(activeArea);
    const layer: CustomLayer = {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.slice(0, 26),
      type: 'image',
      area: spec.id,
      side: spec.side,
      x: spec.x,
      y: spec.y,
      scale: spec.scale,
      rotation: 0,
      opacity: 1,
      visible: true,
      src,
      fileName: name,
      originalAssetUrl: originalAssetUrl || (src.startsWith('data:') ? undefined : src),
      aiEditId: meta?.aiEditId,
      naturalWidth: meta?.naturalWidth,
      naturalHeight: meta?.naturalHeight,
      hasTransparency: meta?.hasTransparency,
      crop: { top: 0, right: 0, bottom: 0, left: 0 },
    };
    commitLayers([...layers, layer]);
    setSelectedLayerId(layer.id);
    setActiveArea(spec.id);
    setCameraPreset(cameraFromSide(spec.side));
    if (spec.side === 'left_sleeve' || spec.side === 'right_sleeve') {
      setThreeLayout('single');
    }
  };

  const handleFileUpload = async (file: File | null) => {
    if (!file) return;
    setUploadError(null);
    const mime = file.type.toLowerCase();
    if (!ALLOWED_MIME.includes(mime)) {
      setUploadError('Unsupported format. Upload PNG, JPG, JPEG, or WebP.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('File exceeds 10 MB limit. Compress or resize slightly and retry.');
      return;
    }

    setUploading(true);
    try {
      // Read preview data URL immediately so 3D canvas displays crisp artwork with zero auth issues
      const localDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });

      const metrics = await inspectImageMetrics(localDataUrl);

      let storedUrl = '';
      let storedId = `local-${Date.now()}`;
      try {
        const uploaded = await uploadMediaFile(file, 'private');
        storedUrl = uploaded.url;
        storedId = uploaded.id;
      } catch {
        // Fallback keeps original client preview intact if network upload fails
      }

      setUploadedAssets((prev) => [
        { id: storedId, url: storedUrl || localDataUrl, name: file.name, preview: localDataUrl },
        ...prev,
      ]);
      addImageDataLayer(localDataUrl, file.name, storedUrl || undefined, {
        naturalWidth: metrics.width,
        naturalHeight: metrics.height,
        hasTransparency: metrics.hasTransparency,
      });
      const quality = evaluatePrintQuality({
        widthPx: metrics.width,
        heightPx: metrics.height,
        side: activeSide,
        scale: getPrintAreaSpec(activeArea).scale,
        hasTransparency: metrics.hasTransparency,
      });
      if (quality.level === 'low') {
        notify(`Added "${file.name}" — Low resolution warning (${quality.estimatedDpi} DPI).`, 'info');
      } else {
        notify(`Added "${file.name}" (${metrics.width}×${metrics.height}px).`, 'success');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const duplicateLayer = (id: string) => {
    const target = layers.find((l) => l.id === id);
    if (!target) return;
    const copy: CustomLayer = {
      ...target,
      id: `${target.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${target.name || 'Layer'} Copy`,
      x: Math.min(0.86, target.x + 0.04),
      y: Math.min(0.86, target.y + 0.04),
      locked: false,
    };
    commitLayers([...layers, copy]);
    setSelectedLayerId(copy.id);
  };

  const deleteLayer = (id: string) => {
    const next = layers.filter((l) => l.id !== id);
    commitLayers(next);
    if (selectedLayerId === id) {
      setSelectedLayerId(next[next.length - 1]?.id || null);
    }
  };

  const reorderLayer = (id: string, dir: 'up' | 'down') => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const swapIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= layers.length) return;
    const next = [...layers];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    commitLayers(next);
  };

  const loadSavedDesigns = useCallback(async () => {
    setLoadingDesigns(true);
    try {
      const data = await apiRequest<{ designs: SavedDesign[] }>('/api/designs', {
        headers: guestHeaders(),
      });
      setSavedDesigns(data.designs || []);
    } catch {
      // ignore initial offline load
    } finally {
      setLoadingDesigns(false);
    }
  }, [guestHeaders]);

  useEffect(() => {
    if (leftTab === 'saved') {
      void loadSavedDesigns();
    }
  }, [leftTab, user, loadSavedDesigns]);

  const handleSaveDesign = async () => {
    setSavingDesign(true);
    try {
      const payload = {
        name: designName.trim() || 'Untitled Studio Tee',
        gender,
        fit,
        fabricId,
        printMethod,
        colorName: selectedColor.name,
        colorHex: selectedColor.hex,
        size,
        layers,
        originalUploads: uploadedAssets.map((a) => a.url).filter((u) => !u.startsWith('data:')),
      };
      if (designId) {
        const res = await apiRequest<{ design: SavedDesign }>(`/api/designs/${designId}`, {
          method: 'PUT',
          headers: guestHeaders(),
          body: JSON.stringify(payload),
        });
        setSavedDesigns((prev) => prev.map((d) => (d.id === designId ? res.design : d)));
        notify('Saved design changes.', 'success');
      } else {
        const res = await apiRequest<{ design: SavedDesign }>('/api/designs', {
          method: 'POST',
          headers: guestHeaders(),
          body: JSON.stringify(payload),
        });
        setDesignId(res.design.id);
        setSavedDesigns((prev) => [res.design, ...prev]);
        notify(`Saved "${res.design.name}" to My Designs.`, 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save design.', 'error');
    } finally {
      setSavingDesign(false);
    }
  };

  const openSavedDesign = (d: SavedDesign) => {
    setDesignId(d.id);
    setDesignName(d.name);
    setGender(d.gender === 'female' ? 'female' : 'male');
    setFit(d.fit || 'Oversized');
    setFabricId(d.fabric_id || pricingConfig.fabricOptions[0]?.id || 'standard-280');
    setPrintMethod(d.print_method || 'DTG');
    setSelectedColor({ name: d.color_name, hex: d.color_hex });
    setSize(d.size || 'L');
    const loadedLayers = Array.isArray(d.layers) ? d.layers : [];
    commitLayers(loadedLayers);
    setSelectedLayerId(loadedLayers[loadedLayers.length - 1]?.id || null);
    notify(`Loaded "${d.name}".`, 'info');
  };

  const duplicateSavedDesign = async (id: string) => {
    try {
      const res = await apiRequest<{ design: SavedDesign }>(`/api/designs/${id}/duplicate`, {
        method: 'POST',
        headers: guestHeaders(),
      });
      setSavedDesigns((prev) => [res.design, ...prev]);
      notify(`Duplicated "${res.design.name}".`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not duplicate design.', 'error');
    }
  };

  const deleteSavedDesign = async (id: string) => {
    try {
      await apiRequest(`/api/designs/${id}`, {
        method: 'DELETE',
        headers: guestHeaders(),
      });
      setSavedDesigns((prev) => prev.filter((d) => d.id !== id));
      if (designId === id) setDesignId(null);
      notify('Deleted saved design.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete design.', 'error');
    }
  };

  const handleAddToCart = async () => {
    const visibleLayers = layers.filter((l) => l.visible !== false);
    if (visibleLayers.length === 0) {
      notify('Add at least one visible design element before adding to bag.', 'error');
      return;
    }

    setAddingToCart(true);
    try {
      const exported = exporterRef.current ? exporterRef.current() : ({} as Record<GarmentSide, string>);
      const sideActive = new Set(visibleLayers.map((l) => l.side));
      const areaLabels = Array.from(
        new Set(visibleLayers.map((l) => getPrintAreaSpec(l.area).label)),
      );
      const selectedFabric = pricingConfig.fabricOptions.find((f) => f.id === fabricId);

      // Save high-resolution transparent print PNGs securely to server when possible
      const uploadSide = async (side: GarmentSide): Promise<string | undefined> => {
        if (!sideActive.has(side) || !exported[side]) return undefined;
        try {
          const res = await apiRequest<{ url: string }>('/api/media/upload', {
            method: 'POST',
            body: JSON.stringify({
              dataUrl: exported[side],
              originalName: `${designName.replace(/\s+/g, '-').toLowerCase()}-${side}.png`,
              visibility: 'private',
            }),
          });
          return res.url;
        } catch {
          return exported[side];
        }
      };

      const [frontPrintUrl, backPrintUrl, leftSleeveUrl, rightSleeveUrl] = await Promise.all([
        uploadSide('front'),
        uploadSide('back'),
        uploadSide('left_sleeve'),
        uploadSide('right_sleeve'),
      ]);

      const originalUploads = Array.from(
        new Set(
          visibleLayers
            .map((l) => l.originalAssetUrl)
            .filter((u): u is string => Boolean(u && !u.startsWith('data:'))),
        ),
      );

      // Also persist record in custom_designs for admin production review
      let finalDesignId = designId || undefined;
      try {
        const res = await apiRequest<{ design: SavedDesign }>('/api/designs', {
          method: 'POST',
          headers: guestHeaders(),
          body: JSON.stringify({
            name: designName.trim() || 'Custom Studio Tee',
            gender,
            fit,
            fabricId,
            printMethod,
            colorName: selectedColor.name,
            colorHex: selectedColor.hex,
            size,
            layers: visibleLayers,
            originalUploads,
            frontPrintFile: frontPrintUrl && !frontPrintUrl.startsWith('data:') ? frontPrintUrl : '',
            backPrintFile: backPrintUrl && !backPrintUrl.startsWith('data:') ? backPrintUrl : '',
            leftSleeveFile: leftSleeveUrl && !leftSleeveUrl.startsWith('data:') ? leftSleeveUrl : '',
            rightSleeveFile: rightSleeveUrl && !rightSleeveUrl.startsWith('data:') ? rightSleeveUrl : '',
          }),
        });
        finalDesignId = res.design.id;
      } catch {
        // Proceed cleanly even if background archive fails
      }

      const fallbackImg = products[0]?.main_image || '/src/assets/images/product_flatlay_studio_1797778301934.jpg';

      addToCart({
        productId: 'custom-studio-tee',
        slug: 'customize',
        name: `Custom ${designName.trim() || 'FELLOW Tee'}`,
        colorName: selectedColor.name,
        colorHex: selectedColor.hex,
        size,
        sku: `FLW-CUSTOM-${size}`,
        unitPrice: priceBreakdown.unitTotal,
        printingCharge: priceBreakdown.unitPrintingTotal,
        quantity,
        maxStock: 50,
        motifKey: 'studio-blank',
        image: fallbackImg,
        customization: {
          designId: finalDesignId,
          designName: designName.trim() || 'Custom Studio Tee',
          gender,
          fit,
          fabricId,
          fabricLabel: selectedFabric?.label || '280 GSM Combed Cotton',
          printMethod,
          layers: visibleLayers.map((l) => ({
            ...l,
            // Avoid stuffing giant base64 strings into localStorage cart if originalAssetUrl exists
            src: l.originalAssetUrl && l.src?.startsWith('data:') && l.src.length > 60000 ? l.originalAssetUrl : l.src,
          })),
          frontPrintUrl: frontPrintUrl && !frontPrintUrl.startsWith('data:') ? frontPrintUrl : undefined,
          backPrintUrl: backPrintUrl && !backPrintUrl.startsWith('data:') ? backPrintUrl : undefined,
          leftSleeveUrl: leftSleeveUrl && !leftSleeveUrl.startsWith('data:') ? leftSleeveUrl : undefined,
          rightSleeveUrl: rightSleeveUrl && !rightSleeveUrl.startsWith('data:') ? rightSleeveUrl : undefined,
          originalUploads,
          summary: `${gender === 'male' ? 'Men' : 'Women'} · ${fit} · ${printMethod} · ${areaLabels.join(', ')}`,
          priceBreakdown,
        },
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not prepare custom garment.', 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  const inkForSticker = isLightHex(selectedColor.hex) ? '#0D0F14' : '#FFFFFF';

  const leftTabs: Array<{ id: LeftToolTab; label: string; icon: typeof Upload }> = [
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'ai', label: 'Photo Edit', icon: Wand2 },
    { id: 'uploads', label: 'Uploads', icon: FolderOpen },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'graphics', label: 'Graphics', icon: Shapes },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'layers', label: 'Layers', icon: Layers },
    { id: 'saved', label: 'Saved', icon: Bookmark },
  ];

  const renderLeftPanelContent = () => {
    if (leftTab === 'ai') {
      return (
        <AiPhotoEditorPanel
          uploadedAssets={uploadedAssets}
          defaultStyle={settings.aiDefaultStyle}
          notify={notify}
          onAcceptArtwork={({ dataUrl, name, originalAssetUrl, aiEditId, placement }) => {
            void inspectImageMetrics(dataUrl).then((metrics) => {
              setUploadedAssets((prev) => [
                { id: aiEditId || `ai-${Date.now()}`, url: originalAssetUrl || dataUrl, name, preview: dataUrl },
                ...prev,
              ]);
              addImageDataLayer(dataUrl, name, originalAssetUrl, {
                naturalWidth: metrics.width,
                naturalHeight: metrics.height,
                hasTransparency: metrics.hasTransparency,
                aiEditId,
                placementOverride: placement || null,
              });
            });
          }}
        />
      );
    }

    if (leftTab === 'upload') {
      return (
        <div className="space-y-4">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Upload Artwork</h3>
            <p className="text-xs text-[#AAB4C3] mt-1">
              Transparent PNG, JPG, JPEG, or WebP up to 10 MB. Original quality is preserved for printing.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileUpload(e.target.files?.[0] || null)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-10 px-4 border border-dashed border-[#1677FF]/60 bg-[#080D1C] hover:bg-[#0D1730] transition-colors flex flex-col items-center justify-center gap-2 text-center"
          >
            <Upload className="w-6 h-6 text-[#8EC5FF]" />
            <span className="text-sm font-semibold text-white">
              {uploading ? 'Processing artwork…' : 'Choose Image or Photo'}
            </span>
            <span className="text-[11px] font-mono text-[#AAB4C3]">PNG · JPG · JPEG · WebP · Max 10 MB</span>
          </button>
          {uploadError && (
            <p className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 px-3 py-2">{uploadError}</p>
          )}
          <div className="bg-[#080D1C] border border-white/10 p-3 text-[11px] text-[#AAB4C3] space-y-1">
            <p className="font-semibold text-[#E8EDF7]">Print Area Resolution</p>
            <p>{PRINT_DIMENSIONS_LABEL[activeSide]}</p>
            <p className="text-[#8EC5FF]/90">Tip: Use transparent PNG logos for crisp garment integration.</p>
          </div>
        </div>
      );
    }

    if (leftTab === 'uploads') {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">My Uploads</h3>
            <button
              type="button"
              onClick={() => setLeftTab('upload')}
              className="text-[11px] text-[#8EC5FF] hover:text-white"
            >
              + Add
            </button>
          </div>
          {uploadedAssets.length === 0 ? (
            <p className="text-xs text-[#AAB4C3] py-8 text-center border border-white/10 bg-[#080D1C]">
              No uploads yet. Upload a photo, logo, or transparent PNG to reuse it across placements.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {uploadedAssets.map((asset) => (
                <div key={asset.id} className="group border border-white/10 bg-[#080D1C] p-1.5 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => addImageDataLayer(asset.preview, asset.name, asset.url)}
                    className="w-full aspect-square bg-[#111827] flex items-center justify-center overflow-hidden"
                  >
                    <img src={asset.preview} alt={asset.name} className="max-w-full max-h-full object-contain" />
                  </button>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] text-[#AAB4C3] truncate">{asset.name}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedAssets((prev) => prev.filter((a) => a.id !== asset.id))}
                      aria-label={`Remove ${asset.name}`}
                      className="text-[#AAB4C3] hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (leftTab === 'text') {
      return (
        <div className="space-y-4">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Typography</h3>
          <textarea
            rows={2}
            value={newTextValue}
            onChange={(e) => setNewTextValue(e.target.value)}
            placeholder="Enter headline or slogan…"
            className="w-full bg-[#080D1C] border border-white/15 px-3 py-2 text-sm text-white focus:border-[#1677FF] outline-none"
          />
          <div>
            <label className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#AAB4C3] block mb-1.5">
              Font Family
            </label>
            <div className="space-y-1">
              {STUDIO_FONTS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setNewTextFont(f.value)}
                  className={`w-full text-left px-3 py-2 border text-sm transition-colors ${
                    newTextFont === f.value
                      ? 'border-[#1677FF] bg-[#123B8C]/25 text-white'
                      : 'border-white/10 bg-[#080D1C] text-[#E8EDF7] hover:border-white/30'
                  }`}
                  style={{ fontFamily: `"${f.value}", serif` }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => addTextLayer(newTextValue, newTextFont)}
            className="w-full py-2.5 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-semibold uppercase tracking-[0.12em]"
          >
            Add Text to {getPrintAreaSpec(activeArea).label}
          </button>
        </div>
      );
    }

    if (leftTab === 'graphics') {
      const brandMarks: Array<{ label: string; mode: 'monogram' | 'stacked' | 'wordmark' }> = [
        { label: 'Official Monogram', mode: 'monogram' },
        { label: 'Stacked Crest', mode: 'stacked' },
        { label: 'Wordmark', mode: 'wordmark' },
      ];
      const stickers: Array<{ kind: 'globe' | 'orbital' | 'barcode' | 'kanji-wave' | 'crown'; label: string }> = [
        { kind: 'orbital', label: 'Galaxy Orbit' },
        { kind: 'globe', label: 'Wire Globe' },
        { kind: 'barcode', label: 'Edition Barcode' },
        { kind: 'kanji-wave', label: 'Tokyo Wave' },
        { kind: 'crown', label: 'Crown Mark' },
      ];

      return (
        <div className="space-y-5">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF] mb-2">
              Official FELLOW Marks
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {brandMarks.map((m) => {
                const url = getOfficialFellowLogoDataUrl(m.mode, inkForSticker);
                return (
                  <button
                    key={m.mode}
                    type="button"
                    onClick={() => addImageDataLayer(url, `FELLOW ${m.label}`)}
                    className="p-2 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] flex flex-col items-center gap-1.5"
                  >
                    <div
                      className={`w-full aspect-square flex items-center justify-center p-1 ${
                        isLightHex(selectedColor.hex) ? 'bg-[#E8EDF7]' : 'bg-[#03040A]'
                      }`}
                    >
                      <img src={url} alt={m.label} className="max-w-full max-h-full object-contain" />
                    </div>
                    <span className="text-[10px] text-[#AAB4C3] leading-tight text-center">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF] mb-2">
              Streetwear Stickers
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {stickers.map((s) => {
                const url = buildStickerDataUrl(s.kind, inkForSticker);
                return (
                  <button
                    key={s.kind}
                    type="button"
                    onClick={() => addImageDataLayer(url, s.label)}
                    className="p-2 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] flex flex-col items-center gap-1.5"
                  >
                    <div
                      className={`w-full h-14 flex items-center justify-center p-1 ${
                        isLightHex(selectedColor.hex) ? 'bg-[#E8EDF7]' : 'bg-[#03040A]'
                      }`}
                    >
                      <img src={url} alt={s.label} className="max-w-full max-h-full object-contain" />
                    </div>
                    <span className="text-[10px] text-[#AAB4C3]">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF] mb-2">
              Shapes & Lines
            </h3>
            <div className="grid grid-cols-4 gap-1.5">
              {SHAPE_OPTIONS.map((sh) => (
                <button
                  key={sh.kind}
                  type="button"
                  onClick={() => addShapeLayer(sh.kind)}
                  className="py-2 px-1 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] text-[10px] text-[#E8EDF7] text-center"
                >
                  {sh.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (leftTab === 'templates') {
      return (
        <div className="space-y-3">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Starter Templates</h3>
          <div className="space-y-2">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  const built = tpl.build();
                  setSelectedColor({ name: tpl.colorName, hex: tpl.colorHex });
                  commitLayers(built);
                  setSelectedLayerId(built[0]?.id || null);
                  setDesignName(tpl.label);
                  setCameraPreset('front');
                  notify(`Applied "${tpl.label}" template.`, 'info');
                }}
                className="w-full text-left p-3 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] transition-colors flex items-center gap-3"
              >
                <span
                  className="w-9 h-9 shrink-0 border border-white/25"
                  style={{ backgroundColor: tpl.colorHex }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{tpl.label}</p>
                  <p className="text-[11px] text-[#AAB4C3] truncate">{tpl.subtitle}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#AAB4C3] ml-auto shrink-0" />
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (leftTab === 'layers') {
      const reversed = [...layers].reverse();
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">
              Layers ({layers.length})
            </h3>
            {layers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  commitLayers([]);
                  setSelectedLayerId(null);
                }}
                className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#AAB4C3] hover:text-red-400"
              >
                Clear All
              </button>
            )}
          </div>
          {reversed.length === 0 ? (
            <p className="text-xs text-[#AAB4C3] py-6 text-center border border-white/10 bg-[#080D1C]">
              No layers yet. Add text, graphics, or upload artwork.
            </p>
          ) : (
            <div className="space-y-1.5">
              {reversed.map((layer) => {
                const isSelected = layer.id === selectedLayerId;
                return (
                  <div
                    key={layer.id}
                    className={`border p-2 transition-colors ${
                      isSelected
                        ? 'border-[#1677FF] bg-[#123B8C]/20'
                        : 'border-white/10 bg-[#080D1C] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLayerId(layer.id);
                          setActiveArea(layer.area);
                          setCameraPreset(cameraFromSide(layer.side));
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className={`text-xs font-medium truncate ${layer.visible === false ? 'text-[#AAB4C3]/50 line-through' : 'text-white'}`}>
                          {layer.name || layer.text || layer.fileName || layer.type}
                        </p>
                        <p className="text-[10px] font-mono uppercase text-[#8EC5FF]/80">
                          {getPrintAreaSpec(layer.area).label}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={layer.visible === false ? 'Show layer' : 'Hide layer'}
                        onClick={() => updateLayer(layer.id, { visible: layer.visible === false ? true : false }, true)}
                        className="p-1 text-[#AAB4C3] hover:text-white"
                      >
                        {layer.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                        onClick={() => updateLayer(layer.id, { locked: !layer.locked }, true)}
                        className="p-1 text-[#AAB4C3] hover:text-white"
                      >
                        {layer.locked ? <Lock className="w-3.5 h-3.5 text-[#8EC5FF]" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="flex items-center justify-end gap-1 mt-1.5 pt-1.5 border-t border-white/5">
                      <button
                        type="button"
                        onClick={() => reorderLayer(layer.id, 'up')}
                        aria-label="Bring forward"
                        className="p-1 text-[#AAB4C3] hover:text-white"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderLayer(layer.id, 'down')}
                        aria-label="Send backward"
                        className="p-1 text-[#AAB4C3] hover:text-white"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateLayer(layer.id)}
                        aria-label="Duplicate layer"
                        className="p-1 text-[#AAB4C3] hover:text-white"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLayer(layer.id)}
                        aria-label="Delete layer"
                        className="p-1 text-[#AAB4C3] hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // Saved Designs tab
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Saved Designs</h3>
          <button
            type="button"
            onClick={() => void handleSaveDesign()}
            disabled={savingDesign}
            className="text-[11px] text-[#8EC5FF] hover:text-white"
          >
            {savingDesign ? 'Saving…' : '+ Save Current'}
          </button>
        </div>
        {loadingDesigns ? (
          <p className="text-xs text-[#AAB4C3] py-6 text-center">Loading saved designs…</p>
        ) : savedDesigns.length === 0 ? (
          <p className="text-xs text-[#AAB4C3] py-6 text-center border border-white/10 bg-[#080D1C]">
            Save your current T-shirt anytime to reopen, rename, or duplicate it later.
          </p>
        ) : (
          <div className="space-y-2">
            {savedDesigns.map((d) => (
              <div key={d.id} className="border border-white/10 bg-[#080D1C] p-2.5 space-y-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 border border-white/25 shrink-0"
                    style={{ backgroundColor: d.color_hex }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate">{d.name}</p>
                    <p className="text-[10px] font-mono text-[#AAB4C3]">
                      {d.color_name} · {d.size} · {d.layers?.length || 0} layers
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openSavedDesign(d)}
                    className="flex-1 py-1.5 bg-[#123B8C]/40 hover:bg-[#1677FF] text-[10px] uppercase tracking-[0.1em] text-white"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => void duplicateSavedDesign(d.id)}
                    aria-label="Duplicate saved design"
                    className="p-1.5 border border-white/15 text-[#AAB4C3] hover:text-white"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteSavedDesign(d.id)}
                    aria-label="Delete saved design"
                    className="p-1.5 border border-white/15 text-[#AAB4C3] hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderRightPanelContent = () => (
    <div className="space-y-5">
      {/* Garment Specs */}
      <section className="space-y-3 pb-4 border-b border-white/10">
        <h3 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8EC5FF]">Garment Setup</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {(['male', 'female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGender(g)}
              className={`py-2 text-xs uppercase tracking-[0.1em] border transition-colors ${
                gender === g
                  ? 'bg-[#1677FF] border-[#1677FF] text-white font-semibold'
                  : 'bg-[#080D1C] border-white/12 text-[#AAB4C3] hover:text-white'
              }`}
            >
              {g === 'male' ? 'Men Fit' : 'Women Fit'}
            </button>
          ))}
        </div>

        <div>
          <span className="text-[11px] text-[#AAB4C3] block mb-1.5">
            Colour: <strong className="text-white">{selectedColor.name}</strong>
          </span>
          <div className="flex flex-wrap gap-2">
            {colorPalette.map((c) => {
              const active = selectedColor.name.toLowerCase() === c.name.toLowerCase();
              const surcharge = pricingConfig.colorSurcharges?.[c.name] || 0;
              return (
                <button
                  key={c.name}
                  type="button"
                  title={`${c.name}${surcharge > 0 ? ` (+${formatMoney(surcharge, settings.currency)})` : ''}`}
                  aria-label={`Select garment color ${c.name}`}
                  onClick={() => handleColorChange(c)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    active ? 'border-[#1677FF] scale-110 ring-2 ring-[#1677FF]/40' : 'border-white/25 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              );
            })}
          </div>
        </div>

        <div>
          <span className="text-[11px] text-[#AAB4C3] block mb-1.5">Size</span>
          <div className="grid grid-cols-4 gap-1.5">
            {GARMENT_SIZES.filter((s) => enabledSizes.includes(s)).map((s) => {
              const extra = pricingConfig.sizeSurcharges?.[s] || 0;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`py-1.5 border text-xs font-mono transition-colors ${
                    size === s
                      ? 'bg-white text-[#03040A] border-white font-bold'
                      : 'bg-[#080D1C] border-white/12 text-[#E8EDF7] hover:border-white/40'
                  }`}
                >
                  {s}
                  {extra > 0 && <span className="block text-[9px] opacity-70">+{extra}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-mono uppercase text-[#AAB4C3] block mb-1">Cut</label>
            <select
              value={fit}
              onChange={(e) => setFit(e.target.value)}
              className="w-full bg-[#080D1C] border border-white/12 px-2 py-1.5 text-xs text-white"
            >
              {FITS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] font-mono uppercase text-[#AAB4C3] block mb-1">Print Method</label>
            <select
              value={printMethod}
              onChange={(e) => setPrintMethod(e.target.value as PrintMethod)}
              className="w-full bg-[#080D1C] border border-white/12 px-2 py-1.5 text-xs text-white"
            >
              {PRINT_METHODS.map((pm) => {
                const fee = pricingConfig.printMethodSurcharges?.[pm] || 0;
                return (
                  <option key={pm} value={pm}>
                    {pm}{fee > 0 ? ` (+${fee})` : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-mono uppercase text-[#AAB4C3] block mb-1">Fabric Tier</label>
          <select
            value={fabricId}
            onChange={(e) => setFabricId(e.target.value)}
            className="w-full bg-[#080D1C] border border-white/12 px-2 py-1.5 text-xs text-white"
          >
            {pricingConfig.fabricOptions.map((fab) => (
              <option key={fab.id} value={fab.id}>
                {fab.label}{fab.surcharge > 0 ? ` (+${formatMoney(fab.surcharge, settings.currency)})` : ''}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 12 Print Placements */}
      <section className="space-y-2.5 pb-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8EC5FF]">Print Placement</h3>
          <span className="text-[10px] font-mono text-[#AAB4C3]">{PRINT_AREA_SPECS.length} Zones</span>
        </div>
        {(['front', 'back', 'sleeve'] as const).map((group) => {
          const items = PRINT_AREA_SPECS.filter((p) =>
            group === 'sleeve' ? p.side.includes('sleeve') : p.side === group,
          );
          return (
            <div key={group} className="space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#AAB4C3]">{group}</p>
              <div className="grid grid-cols-2 gap-1">
                {items.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => applyAreaPreset(spec.id)}
                    className={`px-2 py-1.5 text-[11px] border text-left transition-colors ${
                      activeArea === spec.id
                        ? 'border-[#1677FF] bg-[#123B8C]/35 text-white font-semibold'
                        : 'border-white/10 bg-[#080D1C] text-[#AAB4C3] hover:text-white'
                    }`}
                  >
                    {spec.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* Selected Artwork Inspector */}
      {selectedLayer && (
        <section className="space-y-3 pb-4 border-b border-white/10">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#8EC5FF]">
              Selected Artwork
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => duplicateLayer(selectedLayer.id)}
                className="p-1 text-[#AAB4C3] hover:text-white"
                aria-label="Duplicate selected layer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => deleteLayer(selectedLayer.id)}
                className="p-1 text-[#AAB4C3] hover:text-red-400"
                aria-label="Delete selected layer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {selectedLayer.type === 'text' && (
            <div className="space-y-2.5">
              <textarea
                rows={2}
                value={selectedLayer.text || ''}
                onChange={(e) => updateLayer(selectedLayer.id, { text: e.target.value, name: e.target.value.slice(0, 22) })}
                className="w-full bg-[#080D1C] border border-white/15 px-2.5 py-1.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={selectedLayer.fontFamily || 'Cormorant Garamond'}
                  onChange={(e) => updateLayer(selectedLayer.id, { fontFamily: e.target.value }, true)}
                  className="bg-[#080D1C] border border-white/15 px-2 py-1 text-[11px] text-white"
                >
                  {STUDIO_FONTS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <input
                  type="color"
                  aria-label="Text color"
                  value={selectedLayer.color || '#FFFFFF'}
                  onChange={(e) => updateLayer(selectedLayer.id, { color: e.target.value })}
                  className="w-full h-7 bg-transparent border border-white/15 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateLayer(
                      selectedLayer.id,
                      { fontWeight: selectedLayer.fontWeight === '700' ? '400' : '700' },
                      true,
                    )
                  }
                  className={`p-1.5 border ${
                    selectedLayer.fontWeight === '700'
                      ? 'border-[#1677FF] bg-[#1677FF]/25 text-white'
                      : 'border-white/12 text-[#AAB4C3]'
                  }`}
                  aria-label="Toggle bold"
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateLayer(
                      selectedLayer.id,
                      { fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic' },
                      true,
                    )
                  }
                  className={`p-1.5 border ${
                    selectedLayer.fontStyle === 'italic'
                      ? 'border-[#1677FF] bg-[#1677FF]/25 text-white'
                      : 'border-white/12 text-[#AAB4C3]'
                  }`}
                  aria-label="Toggle italic"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <span className="w-px h-4 bg-white/15 mx-0.5" />
                {(['left', 'center', 'right'] as const).map((al) => {
                  const Icon = al === 'left' ? AlignLeft : al === 'right' ? AlignRight : AlignCenter;
                  return (
                    <button
                      key={al}
                      type="button"
                      onClick={() => updateLayer(selectedLayer.id, { textAlign: al }, true)}
                      className={`p-1.5 border ${
                        (selectedLayer.textAlign || 'center') === al
                          ? 'border-[#1677FF] bg-[#1677FF]/25 text-white'
                          : 'border-white/12 text-[#AAB4C3]'
                      }`}
                      aria-label={`Align ${al}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
              <label className="block text-[10px] font-mono text-[#AAB4C3]">
                Letter Spacing ({selectedLayer.letterSpacing || 0}px)
                <input
                  type="range"
                  min={-2}
                  max={28}
                  value={selectedLayer.letterSpacing || 0}
                  onChange={(e) => updateLayer(selectedLayer.id, { letterSpacing: Number(e.target.value) })}
                  className="w-full accent-[#1677FF]"
                />
              </label>
            </div>
          )}

          {selectedLayer.type === 'shape' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#AAB4C3]">Fill</span>
              <input
                type="color"
                aria-label="Shape fill color"
                value={selectedLayer.fillColor || '#1677FF'}
                onChange={(e) => updateLayer(selectedLayer.id, { fillColor: e.target.value })}
                className="w-10 h-7 bg-transparent border border-white/15 cursor-pointer"
              />
            </div>
          )}

          {/* Transform Sliders */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX }, true)}
              className={`py-1.5 text-[11px] border inline-flex items-center justify-center gap-1 ${
                selectedLayer.flipX ? 'border-[#1677FF] bg-[#1677FF]/25 text-white' : 'border-white/12 text-[#AAB4C3]'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" /> Flip H
            </button>
            <button
              type="button"
              onClick={() => updateLayer(selectedLayer.id, { flipY: !selectedLayer.flipY }, true)}
              className={`py-1.5 text-[11px] border inline-flex items-center justify-center gap-1 ${
                selectedLayer.flipY ? 'border-[#1677FF] bg-[#1677FF]/25 text-white' : 'border-white/12 text-[#AAB4C3]'
              }`}
            >
              <FlipVertical className="w-3.5 h-3.5" /> Flip V
            </button>
          </div>

          <label className="block text-[10px] font-mono text-[#AAB4C3]">
            Scale ({Math.round((selectedLayer.scale || 1) * 100)}%)
            <input
              type="range"
              min={0.2}
              max={2.2}
              step={0.02}
              value={selectedLayer.scale || 1}
              onChange={(e) => updateLayer(selectedLayer.id, { scale: Number(e.target.value) })}
              className="w-full accent-[#1677FF]"
            />
          </label>
          <label className="block text-[10px] font-mono text-[#AAB4C3]">
            Rotation ({Math.round(selectedLayer.rotation || 0)}°)
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={selectedLayer.rotation || 0}
              onChange={(e) => updateLayer(selectedLayer.id, { rotation: Number(e.target.value) })}
              className="w-full accent-[#1677FF]"
            />
          </label>
          <label className="block text-[10px] font-mono text-[#AAB4C3]">
            Opacity ({Math.round((selectedLayer.opacity ?? 1) * 100)}%)
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={selectedLayer.opacity ?? 1}
              onChange={(e) => updateLayer(selectedLayer.id, { opacity: Number(e.target.value) })}
              className="w-full accent-[#1677FF]"
            />
          </label>

          {/* Image Print Quality & Crop Controls */}
          {selectedLayer.type === 'image' && (() => {
            const isVector = Boolean(selectedLayer.src?.startsWith('data:image/svg') || selectedLayer.fileName?.endsWith('.svg'));
            const quality = evaluatePrintQuality({
              widthPx: selectedLayer.naturalWidth || (isVector ? 2000 : 0),
              heightPx: selectedLayer.naturalHeight || (isVector ? 2000 : 0),
              side: selectedLayer.side,
              scale: selectedLayer.scale,
              hasTransparency: selectedLayer.hasTransparency,
              isVector,
            });
            const badgeStyle =
              quality.level === 'low'
                ? 'border-red-500/45 bg-red-950/35 text-red-200'
                : quality.level === 'warning'
                  ? 'border-amber-500/45 bg-amber-950/35 text-amber-200'
                  : 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200';
            return (
              <div className="pt-2 border-t border-white/10 space-y-2.5">
                {quality.widthPx > 0 || isVector ? (
                  <div className={`p-2 border text-[10px] space-y-1 ${badgeStyle}`} data-testid="print-quality-card">
                    <div className="flex items-center justify-between font-mono uppercase">
                      <span>{quality.label}</span>
                      <span>{isVector ? 'SVG' : `${quality.estimatedDpi} DPI`}</span>
                    </div>
                    {!isVector && (
                      <p className="opacity-85">
                        {quality.widthPx}×{quality.heightPx}px · Print ~{quality.targetWidthInches}" wide ·{' '}
                        {quality.hasTransparency ? 'Transparent BG' : 'Opaque BG'}
                      </p>
                    )}
                    <p className="opacity-80 leading-snug">{quality.guidance}</p>
                  </div>
                ) : null}

                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#8EC5FF]">
                  <Crop className="w-3 h-3" /> Crop Edges
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['top', 'bottom', 'left', 'right'] as const).map((edge) => {
                    const val = selectedLayer.crop?.[edge] || 0;
                    return (
                      <label key={edge} className="text-[10px] font-mono text-[#AAB4C3] capitalize">
                        {edge} ({Math.round(val * 100)}%)
                        <input
                          type="range"
                          min={0}
                          max={0.4}
                          step={0.02}
                          value={val}
                          onChange={(e) =>
                            updateLayer(selectedLayer.id, {
                              crop: {
                                top: selectedLayer.crop?.top || 0,
                                right: selectedLayer.crop?.right || 0,
                                bottom: selectedLayer.crop?.bottom || 0,
                                left: selectedLayer.crop?.left || 0,
                                [edge]: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full accent-[#1677FF]"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Smart Live Price Calculator */}
      <section className="space-y-2.5 bg-[#080D1C] border border-[#1677FF]/35 p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8EC5FF] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Live Price Calculator
          </h3>
        </div>
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#AAB4C3]">
            <span>Base Garment ({size})</span>
            <span className="font-mono text-[#E8EDF7]">{formatMoney(priceBreakdown.basePrice + priceBreakdown.sizeSurcharge + priceBreakdown.colorSurcharge + priceBreakdown.fabricSurcharge, settings.currency)}</span>
          </div>
          {priceBreakdown.frontPrintFee > 0 && (
            <div className="flex justify-between text-[#AAB4C3]">
              <span>Front Print</span>
              <span className="font-mono text-[#E8EDF7]">{formatMoney(priceBreakdown.frontPrintFee, settings.currency)}</span>
            </div>
          )}
          {priceBreakdown.backPrintFee > 0 && (
            <div className="flex justify-between text-[#AAB4C3]">
              <span>Back Print</span>
              <span className="font-mono text-[#E8EDF7]">{formatMoney(priceBreakdown.backPrintFee, settings.currency)}</span>
            </div>
          )}
          {(priceBreakdown.leftSleevePrintFee + priceBreakdown.rightSleevePrintFee) > 0 && (
            <div className="flex justify-between text-[#AAB4C3]">
              <span>Sleeve Print(s)</span>
              <span className="font-mono text-[#E8EDF7]">{formatMoney(priceBreakdown.leftSleevePrintFee + priceBreakdown.rightSleevePrintFee, settings.currency)}</span>
            </div>
          )}
          {priceBreakdown.additionalAreaFee > 0 && (
            <div className="flex justify-between text-[#AAB4C3]">
              <span>Additional Print Zone(s)</span>
              <span className="font-mono text-[#E8EDF7]">{formatMoney(priceBreakdown.additionalAreaFee, settings.currency)}</span>
            </div>
          )}
          {priceBreakdown.printMethodSurcharge > 0 && (
            <div className="flex justify-between text-[#AAB4C3]">
              <span>{printMethod} Finish</span>
              <span className="font-mono text-[#E8EDF7]">{formatMoney(priceBreakdown.printMethodSurcharge, settings.currency)}</span>
            </div>
          )}
          {priceBreakdown.quantityDiscount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Bulk Discount ({priceBreakdown.quantityDiscountPct}%)</span>
              <span className="font-mono">-{formatMoney(priceBreakdown.quantityDiscount, settings.currency)}</span>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase text-[#AAB4C3]">Qty</span>
          <div className="inline-flex items-center border border-white/15 bg-[#03040A]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-2.5 py-1 text-white hover:bg-white/10"
            >
              -
            </button>
            <span className="px-3 text-xs font-mono text-white">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(100, q + 1))}
              className="px-2.5 py-1 text-white hover:bg-white/10"
            >
              +
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-white/10 flex items-baseline justify-between">
          <span className="text-xs font-semibold text-white uppercase tracking-[0.08em]">Estimated Total</span>
          <span className="text-lg font-mono font-bold text-white" data-testid="studio-live-total">
            {formatMoney(priceBreakdown.netSubtotal, settings.currency)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void handleAddToCart()}
          disabled={addingToCart}
          className="w-full py-3 bg-[#1677FF] hover:bg-[#246BFF] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
        >
          <ShoppingBag className="w-4 h-4" />
          {addingToCart ? 'Preparing Print Files…' : 'Add Custom Tee to Bag'}
        </button>
      </section>
    </div>
  );

  return (
    <div className="min-h-[100dvh] h-[100dvh] flex flex-col bg-[#03040A] text-[#E8EDF7] overflow-hidden">
      {/* Studio Top Toolbar */}
      <header className="h-14 shrink-0 border-b border-white/12 bg-[#05070B] px-3 sm:px-4 flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-2 min-w-0 flex-1 max-w-[340px]">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Back to storefront"
            className="p-1.5 text-[#AAB4C3] hover:text-white border border-white/10 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <FellowLogo compact className="hidden md:inline-flex" />
          <input
            type="text"
            aria-label="Design title"
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            className="bg-[#080D1C] border border-white/12 px-2.5 py-1 text-xs sm:text-sm text-white min-w-0 flex-1 focus:border-[#1677FF] outline-none"
          />
        </div>

        {/* Center Undo/Redo/Zoom/Boundaries */}
        <div className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={undo}
            disabled={historyIndex <= 0}
            aria-label="Undo"
            className="p-1.5 border border-white/10 text-[#E8EDF7] hover:bg-white/10 disabled:opacity-35"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            aria-label="Redo"
            className="p-1.5 border border-white/10 text-[#E8EDF7] hover:bg-white/10 disabled:opacity-35"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <span className="w-px h-5 bg-white/15 mx-1" />
          <button
            type="button"
            onClick={() => controlsRef.current?.zoomOut()}
            aria-label="Zoom out"
            className="p-1.5 border border-white/10 text-[#AAB4C3] hover:text-white"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => controlsRef.current?.zoomIn()}
            aria-label="Zoom in"
            className="p-1.5 border border-white/10 text-[#AAB4C3] hover:text-white"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => controlsRef.current?.resetZoom()}
            aria-label="Reset zoom"
            className="p-1.5 border border-white/10 text-[#AAB4C3] hover:text-white"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <span className="w-px h-5 bg-white/15 mx-1" />
          <button
            type="button"
            onClick={() => setShowBoundaries((v) => !v)}
            className={`px-2.5 py-1.5 border text-[10px] font-mono uppercase tracking-[0.1em] inline-flex items-center gap-1.5 ${
              showBoundaries ? 'border-[#1677FF] bg-[#1677FF]/25 text-white' : 'border-white/10 text-[#AAB4C3]'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            Safe Area
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleSaveDesign()}
            disabled={savingDesign}
            className="px-2.5 py-1.5 border border-white/15 hover:border-white/40 text-xs inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{savingDesign ? 'Saving…' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewOnly((v) => !v)}
            className={`hidden sm:inline-flex px-2.5 py-1.5 border text-xs items-center gap-1.5 ${
              previewOnly ? 'border-[#1677FF] bg-[#1677FF]/25 text-white' : 'border-white/15 text-[#AAB4C3]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {previewOnly ? 'Edit' : 'Preview'}
          </button>
          <button
            type="button"
            onClick={() => void handleAddToCart()}
            disabled={addingToCart}
            className="px-3 py-1.5 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add to Bag</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Desktop Left Rail (7 Tools) */}
        {!previewOnly && (
          <aside className="hidden lg:flex shrink-0 border-r border-white/12 bg-[#05070B]">
            <nav className="w-[68px] border-r border-white/10 flex flex-col items-center py-2 gap-1">
              {leftTabs.map((tab) => {
                const Icon = tab.icon;
                const active = leftTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeftTab(tab.id)}
                    className={`w-14 py-2.5 flex flex-col items-center gap-1 text-[10px] transition-colors ${
                      active ? 'bg-[#123B8C]/35 text-[#8EC5FF]' : 'text-[#AAB4C3] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="w-[270px] overflow-y-auto p-3.5 bg-[#05070B]">{renderLeftPanelContent()}</div>
          </aside>
        )}

        {/* Center Interactive Viewport (3D T-shirt + 2D Drag Editor toggle) */}
        <main className="flex-1 min-w-0 relative flex flex-col bg-[#060913]">
          <div className="h-10 shrink-0 border-b border-white/10 bg-[#05070B]/95 px-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`px-2.5 py-1 text-[11px] uppercase tracking-[0.08em] whitespace-nowrap inline-flex items-center gap-1.5 ${
                  viewMode === '3d' ? 'bg-[#1677FF] text-white font-semibold' : 'text-[#AAB4C3] hover:text-white'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span className="sm:hidden">3D</span>
                <span className="hidden sm:inline">3D Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`px-2.5 py-1 text-[11px] uppercase tracking-[0.08em] whitespace-nowrap inline-flex items-center gap-1.5 ${
                  viewMode === '2d' ? 'bg-[#1677FF] text-white font-semibold' : 'text-[#AAB4C3] hover:text-white'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                <span className="sm:hidden">2D</span>
                <span className="hidden sm:inline">2D Drag Canvas</span>
              </button>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto">
              {viewMode === '3d' && (
                <>
                  <button
                    type="button"
                    onClick={() => setThreeLayout('dual')}
                    className={`px-2 py-0.5 text-[10px] font-mono uppercase whitespace-nowrap ${
                      threeLayout === 'dual'
                        ? 'text-white bg-[#123B8C]/60 border-b border-[#1677FF]'
                        : 'text-[#AAB4C3] hover:text-white'
                    }`}
                  >
                    Dual
                  </button>
                  <button
                    type="button"
                    onClick={() => setThreeLayout('single')}
                    className={`px-2 py-0.5 text-[10px] font-mono uppercase whitespace-nowrap ${
                      threeLayout === 'single'
                        ? 'text-white bg-[#123B8C]/60 border-b border-[#1677FF]'
                        : 'text-[#AAB4C3] hover:text-white'
                    }`}
                  >
                    360°
                  </button>
                  <span className="w-px h-3.5 bg-white/15 mx-0.5 shrink-0" />
                </>
              )}
              {(['front', 'back', 'left_sleeve', 'right_sleeve'] as GarmentSide[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setCameraPreset(cameraFromSide(s));
                    if (viewMode === '3d' && (s === 'left_sleeve' || s === 'right_sleeve')) {
                      setThreeLayout('single');
                    }
                  }}
                  className={`px-2 py-0.5 text-[10px] font-mono uppercase whitespace-nowrap ${
                    activeSide === s ? 'text-[#8EC5FF] border-b border-[#1677FF]' : 'text-[#AAB4C3] hover:text-white'
                  }`}
                >
                  {s === 'left_sleeve' ? 'L Sleeve' : s === 'right_sleeve' ? 'R Sleeve' : s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-0 relative">
            {viewMode === '3d' ? (
              <ThreeCustomizer
                gender={gender}
                fit={fit}
                size={size}
                colorHex={selectedColor.hex}
                layers={layers}
                cameraPreset={cameraPreset}
                onCameraPresetChange={setCameraPreset}
                displayLayout={threeLayout}
                onDisplayLayoutChange={setThreeLayout}
                onReadyExport={(fn) => {
                  exporterRef.current = fn;
                }}
                onReadyControls={(ctrl) => {
                  controlsRef.current = ctrl;
                }}
                showBoundaries={showBoundaries}
                selectedLayerId={selectedLayerId}
                minHeightClass="min-h-0"
              />
            ) : (
              <PlacementCanvas2D
                side={activeSide}
                colorHex={selectedColor.hex}
                layers={layers}
                selectedLayerId={selectedLayerId}
                showBoundaries={showBoundaries}
                onSelectLayer={setSelectedLayerId}
                onUpdateLayer={updateLayer}
                clampInsideSafeArea
              />
            )}
          </div>
        </main>

        {/* Desktop Right Inspector & Sticky Live Price Footer */}
        {!previewOnly && (
          <aside className="hidden lg:flex flex-col w-[308px] shrink-0 border-l border-white/12 bg-[#05070B] min-h-0">
            <div className="flex-1 overflow-y-auto p-4">{renderRightPanelContent()}</div>
            <div className="shrink-0 border-t border-[#1677FF]/35 bg-[#080D1C] px-4 py-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#8EC5FF]">Live Total</p>
                <p className="text-base font-mono font-bold text-white">
                  {formatMoney(priceBreakdown.netSubtotal, settings.currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleAddToCart()}
                disabled={addingToCart}
                className="px-4 py-2.5 bg-[#1677FF] hover:bg-[#246BFF] disabled:opacity-60 text-white text-[11px] font-bold uppercase tracking-[0.1em] whitespace-nowrap"
              >
                {addingToCart ? 'Saving…' : 'Add to Bag'}
              </button>
            </div>
          </aside>
        )}

        {/* Mobile Bottom Sheet Drawer */}
        {mobileDrawer !== 'none' && (
          <div className="lg:hidden fixed inset-x-0 bottom-14 top-20 z-40 bg-[#05070B] border-t border-white/20 flex flex-col">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
              <span className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">
                {mobileDrawer === 'tools' ? leftTabs.find((t) => t.id === leftTab)?.label : 'Shirt & Price'}
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawer('none')}
                className="p-1 text-[#AAB4C3] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {mobileDrawer === 'tools' && (
              <div className="flex items-center gap-1 px-2 py-1.5 border-b border-white/10 overflow-x-auto">
                {leftTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLeftTab(t.id)}
                    className={`px-2.5 py-1 text-[10px] font-mono uppercase whitespace-nowrap ${
                      leftTab === t.id ? 'bg-[#1677FF] text-white' : 'text-[#AAB4C3]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-4">
              {mobileDrawer === 'tools' ? renderLeftPanelContent() : renderRightPanelContent()}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <footer className="lg:hidden h-14 shrink-0 border-t border-white/12 bg-[#05070B] px-2 flex items-center justify-between gap-2 z-50">
        <button
          type="button"
          onClick={() => setMobileDrawer((d) => (d === 'tools' ? 'none' : 'tools'))}
          className={`flex-1 py-2 text-[11px] font-mono uppercase inline-flex items-center justify-center gap-1.5 border ${
            mobileDrawer === 'tools' ? 'border-[#1677FF] bg-[#1677FF]/20 text-white' : 'border-white/10 text-[#E8EDF7]'
          }`}
        >
          <Shapes className="w-3.5 h-3.5" /> Design Tools
        </button>
        <button
          type="button"
          onClick={() => setMobileDrawer((d) => (d === 'options' ? 'none' : 'options'))}
          className={`flex-1 py-2 text-[11px] font-mono uppercase inline-flex items-center justify-center gap-1.5 border ${
            mobileDrawer === 'options' ? 'border-[#1677FF] bg-[#1677FF]/20 text-white' : 'border-white/10 text-[#E8EDF7]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" /> {formatMoney(priceBreakdown.netSubtotal, settings.currency)}
        </button>
      </footer>
    </div>
  );
}
