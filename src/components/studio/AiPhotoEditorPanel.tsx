import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  FlipHorizontal,
  FlipVertical,
  Info,
  MapPin,
  RotateCcw,
  RotateCw,
  Sliders,
  Upload,
} from 'lucide-react';
import { uploadMediaFile } from '../../lib/api';
import {
  CROP_ASPECT_OPTIONS,
  DEFAULT_PHOTO_EDIT_STATE,
  PHOTO_FILTER_PRESETS,
  loadImageElement,
  renderEditedImageToDataUrl,
  type PhotoEditState,
} from '../../lib/freeImageEditor';
import { parseInstructionFallback, type AiPlacementDirective } from '../../shared/aiIntent';

interface AiPhotoEditorPanelProps {
  uploadedAssets: Array<{ id: string; url: string; name: string; preview: string }>;
  defaultStyle?: string;
  onAcceptArtwork: (payload: {
    dataUrl: string;
    name: string;
    originalAssetUrl?: string;
    aiEditId?: string;
    placement?: AiPlacementDirective | null;
  }) => void;
  notify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const PLACEMENT_EXAMPLES = [
  { label: 'Front small', prompt: 'Issarahata podiyata danna.' },
  { label: 'Back large', prompt: 'Pitipasse loku karala danna.' },
  { label: 'Front center', prompt: 'Me photo eka shirt ekata danna.' },
  { label: 'පිටිපස්සේ ලොකුවට', prompt: 'පිටිපස්සේ ලොකුවට දාන්න' },
];

export function AiPhotoEditorPanel({
  uploadedAssets,
  onAcceptArtwork,
  notify,
}: AiPhotoEditorPanelProps) {
  const [sourcePreview, setSourcePreview] = useState<string>('');
  const [sourceName, setSourceName] = useState<string>('custom-photo.png');
  const [originalAssetUrl, setOriginalAssetUrl] = useState<string>('');
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [editState, setEditState] = useState<PhotoEditState>(DEFAULT_PHOTO_EDIT_STATE);
  const [editedPreview, setEditedPreview] = useState<string>('');
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [placementPrompt, setPlacementPrompt] = useState<string>('');
  const [parsedPlacement, setParsedPlacement] = useState<AiPlacementDirective | null>(null);
  const [placementNote, setPlacementNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sourcePreview) {
      setLoadedImg(null);
      setEditedPreview('');
      return;
    }
    let cancelled = false;
    loadImageElement(sourcePreview)
      .then((img) => {
        if (!cancelled) setLoadedImg(img);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedImg(null);
          setErrorMsg('Could not open this image in the browser editor. Try another PNG, JPEG, or WebP file.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [sourcePreview]);

  useEffect(() => {
    if (!loadedImg) return;
    try {
      const next = renderEditedImageToDataUrl(loadedImg, editState, exportFormat, 0.92);
      setEditedPreview(next);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to render preview.');
    }
  }, [loadedImg, editState, exportFormat]);

  const handlePickLocalFile = async (file: File | null) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type.toLowerCase())) {
      setErrorMsg('Upload a PNG, JPG, JPEG, or WebP photo.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image exceeds 10 MB limit.');
      return;
    }
    setErrorMsg(null);
    setEditState(DEFAULT_PHOTO_EDIT_STATE);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
    setSourcePreview(dataUrl);
    setSourceName(file.name);
    try {
      const uploaded = await uploadMediaFile(file, 'private');
      setOriginalAssetUrl(uploaded.url);
    } catch {
      setOriginalAssetUrl('');
    }
  };

  const handleParsePlacement = (rawText: string) => {
    setPlacementPrompt(rawText);
    const trimmed = rawText.trim();
    if (trimmed.length < 2) {
      setParsedPlacement(null);
      setPlacementNote('');
      return;
    }
    const parsed = parseInstructionFallback(trimmed, 'natural');
    setParsedPlacement(parsed.placement);
    setPlacementNote(parsed.explanation);
  };

  const handleDownload = (format: 'image/png' | 'image/jpeg') => {
    if (!loadedImg) return;
    try {
      const url = renderEditedImageToDataUrl(loadedImg, editState, format, 0.92);
      const ext = format === 'image/jpeg' ? 'jpg' : 'png';
      const base = sourceName.replace(/\.[^.]+$/, '') || 'fellow-artwork';
      const a = document.createElement('a');
      a.href = url;
      a.download = `${base}-edited.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      notify(`Exported edited ${ext.toUpperCase()} image locally (free, zero API calls).`, 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleApplyToShirt = () => {
    if (!editedPreview) {
      setErrorMsg('Upload or select a photo first.');
      return;
    }
    const ext = exportFormat === 'image/jpeg' ? 'jpg' : 'png';
    const base = sourceName.replace(/\.[^.]+$/, '') || 'custom-photo';
    onAcceptArtwork({
      dataUrl: editedPreview,
      name: `${base}-edited.${ext}`,
      originalAssetUrl: originalAssetUrl || undefined,
      placement: parsedPlacement,
    });
    notify(
      parsedPlacement
        ? `Edited artwork placed on ${parsedPlacement.areaLabel} (${parsedPlacement.sizeLabel}).`
        : 'Edited artwork applied directly to your 3D T-shirt.',
      'success',
    );
  };

  const patch = <K extends keyof PhotoEditState>(key: K, val: PhotoEditState[K]) => {
    setEditState((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF] inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" /> Free Photo Editor
          </h3>
          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 border border-emerald-500/40 text-emerald-300 whitespace-nowrap shrink-0">
            100% Free
          </span>
        </div>
        <p className="text-[11px] text-[#AAB4C3] mt-1 leading-relaxed">
          Edit PNG, JPEG, or WebP right in your browser using the free Canvas API. No paid APIs or external uploads required to edit.
        </p>
      </div>

      {/* Honest Free-Mode notice (never pretends local editing is generative AI) */}
      <div
        className="p-2.5 bg-[#080D1C] border border-white/15 text-[10px] text-[#AAB4C3] flex items-start gap-2 leading-relaxed"
        data-testid="free-mode-notice"
      >
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8EC5FF]" />
        <span>
          <strong className="text-white">Generative AI editing is unavailable</strong> in 100% Free Mode (no paid Gemini API or billing). All crop, resize, rotate, flip, color, filter, and text tools below run locally for free.
        </span>
      </div>

      {/* Upload or pick existing */}
      <input
        ref={fileRef}
        type="file"
        data-testid="free-photo-file-input"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        onChange={(e) => void handlePickLocalFile(e.target.files?.[0] || null)}
        className="hidden"
      />
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full py-2.5 px-3 border border-dashed border-[#1677FF]/60 bg-[#080D1C] hover:bg-[#0D1730] text-xs text-white inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Upload className="w-3.5 h-3.5 text-[#8EC5FF]" />
          {sourcePreview ? 'Replace Source Photo' : 'Upload PNG / JPEG / WebP'}
        </button>

        {uploadedAssets.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {uploadedAssets.slice(0, 6).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setSourcePreview(a.preview);
                  setSourceName(a.name);
                  setOriginalAssetUrl(a.url.startsWith('data:') ? '' : a.url);
                  setEditState(DEFAULT_PHOTO_EDIT_STATE);
                  setErrorMsg(null);
                }}
                className="w-11 h-11 shrink-0 border border-white/15 hover:border-[#1677FF] bg-[#111827] overflow-hidden"
                title={`Edit ${a.name}`}
              >
                <img src={a.preview} alt={a.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {sourcePreview && (
        <div className="space-y-3" data-testid="free-photo-editor-controls">
          {/* Side-by-side Original vs Live Edited Preview */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="space-y-1">
              <div className="aspect-square bg-[#03040A] border border-white/10 p-1 flex items-center justify-center overflow-hidden">
                <img src={sourcePreview} alt="Original upload" className="max-w-full max-h-full object-contain" />
              </div>
              <span className="block text-[9px] font-mono text-center text-[#AAB4C3] uppercase">Original</span>
            </div>
            <div className="space-y-1">
              <div className="aspect-square bg-[#03040A] border border-[#1677FF]/60 p-1 flex items-center justify-center overflow-hidden">
                {editedPreview ? (
                  <img
                    src={editedPreview}
                    alt="Edited preview"
                    data-testid="free-photo-edited-preview"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] text-[#AAB4C3]">Rendering…</span>
                )}
              </div>
              <span className="block text-[9px] font-mono text-center text-[#8EC5FF] uppercase">Preview</span>
            </div>
          </div>

          {/* Crop & Resize */}
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#AAB4C3]">
              <span>Crop Aspect &amp; Zoom</span>
              <button
                type="button"
                onClick={() => setEditState(DEFAULT_PHOTO_EDIT_STATE)}
                className="text-[#8EC5FF] hover:text-white inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {CROP_ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patch('cropAspect', opt.id)}
                  className={`py-1 text-[10px] font-mono border ${
                    editState.cropAspect === opt.id
                      ? 'border-[#1677FF] bg-[#123B8C]/40 text-white'
                      : 'border-white/10 bg-[#080D1C] text-[#AAB4C3] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <label className="block text-[10px] font-mono text-[#AAB4C3]">
              Zoom {editState.zoom.toFixed(1)}×
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={editState.zoom}
                onChange={(e) => patch('zoom', Number(e.target.value))}
                className="w-full accent-[#1677FF]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[10px] font-mono text-[#AAB4C3]">
                Pan X ({editState.panX})
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={editState.panX}
                  onChange={(e) => patch('panX', Number(e.target.value))}
                  className="w-full accent-[#1677FF]"
                />
              </label>
              <label className="block text-[10px] font-mono text-[#AAB4C3]">
                Pan Y ({editState.panY})
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={editState.panY}
                  onChange={(e) => patch('panY', Number(e.target.value))}
                  className="w-full accent-[#1677FF]"
                />
              </label>
            </div>
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#AAB4C3]">
              <span>Resize Max</span>
              <select
                value={editState.maxOutputPx}
                onChange={(e) => patch('maxOutputPx', Number(e.target.value))}
                className="bg-[#080D1C] border border-white/15 px-2 py-1 text-[10px] text-white"
              >
                <option value={0}>Auto (up to 2400px)</option>
                <option value={1000}>1000 px</option>
                <option value={1600}>1600 px</option>
                <option value={2400}>2400 px (Print)</option>
              </select>
            </div>
          </div>

          {/* Rotate & Flip */}
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <span className="block text-[10px] font-mono uppercase text-[#AAB4C3]">Rotate &amp; Flip</span>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => patch('rotation', ((editState.rotation - 90 + 540) % 360) - 180)}
                className="py-1.5 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] text-[10px] text-white inline-flex items-center justify-center gap-1"
                title="Rotate -90°"
              >
                <RotateCcw className="w-3 h-3" /> -90°
              </button>
              <button
                type="button"
                onClick={() => patch('rotation', ((editState.rotation + 90 + 540) % 360) - 180)}
                className="py-1.5 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] text-[10px] text-white inline-flex items-center justify-center gap-1"
                title="Rotate +90°"
              >
                <RotateCw className="w-3 h-3" /> +90°
              </button>
              <button
                type="button"
                onClick={() => patch('flipH', !editState.flipH)}
                className={`py-1.5 border text-[10px] inline-flex items-center justify-center gap-1 ${
                  editState.flipH ? 'border-[#1677FF] bg-[#123B8C]/40 text-white' : 'border-white/12 bg-[#080D1C] text-[#AAB4C3]'
                }`}
                title="Flip Horizontal"
              >
                <FlipHorizontal className="w-3 h-3" /> H
              </button>
              <button
                type="button"
                onClick={() => patch('flipV', !editState.flipV)}
                className={`py-1.5 border text-[10px] inline-flex items-center justify-center gap-1 ${
                  editState.flipV ? 'border-[#1677FF] bg-[#123B8C]/40 text-white' : 'border-white/12 bg-[#080D1C] text-[#AAB4C3]'
                }`}
                title="Flip Vertical"
              >
                <FlipVertical className="w-3 h-3" /> V
              </button>
            </div>
            <label className="block text-[10px] font-mono text-[#AAB4C3]">
              Angle {editState.rotation}°
              <input
                type="range"
                min={-180}
                max={180}
                value={editState.rotation}
                onChange={(e) => patch('rotation', Number(e.target.value))}
                className="w-full accent-[#1677FF]"
              />
            </label>
          </div>

          {/* Color & Filters */}
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <span className="block text-[10px] font-mono uppercase text-[#AAB4C3]">Brightness, Contrast &amp; Filters</span>
            <label className="block text-[10px] font-mono text-[#AAB4C3]">
              Brightness {editState.brightness}%
              <input
                type="range"
                min={50}
                max={180}
                value={editState.brightness}
                onChange={(e) => patch('brightness', Number(e.target.value))}
                className="w-full accent-[#1677FF]"
              />
            </label>
            <label className="block text-[10px] font-mono text-[#AAB4C3]">
              Contrast {editState.contrast}%
              <input
                type="range"
                min={50}
                max={200}
                value={editState.contrast}
                onChange={(e) => patch('contrast', Number(e.target.value))}
                className="w-full accent-[#1677FF]"
              />
            </label>
            <label className="block text-[10px] font-mono text-[#AAB4C3]">
              Saturation {editState.saturation}%
              <input
                type="range"
                min={0}
                max={220}
                value={editState.saturation}
                onChange={(e) => patch('saturation', Number(e.target.value))}
                className="w-full accent-[#1677FF]"
              />
            </label>
            <div className="grid grid-cols-2 gap-1">
              {PHOTO_FILTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => patch('filter', preset.id)}
                  className={`px-2 py-1 border text-[10px] text-left ${
                    editState.filter === preset.id
                      ? 'border-[#1677FF] bg-[#123B8C]/40 text-white'
                      : 'border-white/10 bg-[#080D1C] text-[#AAB4C3] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Text Overlay */}
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <span className="block text-[10px] font-mono uppercase text-[#AAB4C3]">Text Overlay (Optional)</span>
            <input
              type="text"
              maxLength={40}
              value={editState.overlayText}
              onChange={(e) => patch('overlayText', e.target.value)}
              placeholder="Add caption on image…"
              className="w-full bg-[#080D1C] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-[#1677FF] outline-none"
            />
            {editState.overlayText.trim() && (
              <div className="grid grid-cols-3 gap-1.5 items-center">
                <select
                  value={editState.overlayPosition}
                  onChange={(e) => patch('overlayPosition', e.target.value as PhotoEditState['overlayPosition'])}
                  className="bg-[#080D1C] border border-white/15 px-1.5 py-1 text-[10px] text-white"
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
                <input
                  type="color"
                  value={editState.overlayColor}
                  onChange={(e) => patch('overlayColor', e.target.value)}
                  className="w-full h-7 bg-[#080D1C] border border-white/15 cursor-pointer"
                  title="Text color"
                />
                <input
                  type="range"
                  min={4}
                  max={18}
                  value={editState.overlaySizePct}
                  onChange={(e) => patch('overlaySizePct', Number(e.target.value))}
                  className="w-full accent-[#1677FF]"
                  title="Text size"
                />
              </div>
            )}
          </div>

          {/* Free Local Placement Helper (Sinhala / Singlish / English — Rule-Based) */}
          <div className="space-y-1.5 border-t border-white/10 pt-2.5">
            <span className="block text-[10px] font-mono uppercase text-[#AAB4C3]">
              Placement Helper (Local Rules · සිංහල / EN)
            </span>
            <div className="flex flex-wrap gap-1">
              {PLACEMENT_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => handleParsePlacement(ex.prompt)}
                  className="px-1.5 py-0.5 border border-white/12 bg-[#080D1C] hover:border-[#1677FF] text-[9px] text-[#DCE6F5]"
                >
                  {ex.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={placementPrompt}
              onChange={(e) => handleParsePlacement(e.target.value)}
              placeholder='e.g. "Pitipasse loku karala danna"'
              className="w-full bg-[#080D1C] border border-white/15 px-2 py-1.5 text-[11px] text-white focus:border-[#1677FF] outline-none"
            />
            {parsedPlacement && (
              <p className="text-[10px] font-mono text-[#8EC5FF] inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {parsedPlacement.areaLabel} · {parsedPlacement.sizeLabel}
              </p>
            )}
            {placementNote && <p className="text-[10px] text-[#AAB4C3] leading-snug">{placementNote}</p>}
          </div>

          {/* Export Format & Actions */}
          <div className="space-y-2 border-t border-white/10 pt-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#AAB4C3]">
              <span>Export Format</span>
              <div className="inline-flex border border-white/15">
                <button
                  type="button"
                  onClick={() => setExportFormat('image/png')}
                  className={`px-2 py-0.5 ${exportFormat === 'image/png' ? 'bg-[#1677FF] text-white' : 'text-[#AAB4C3]'}`}
                >
                  PNG
                </button>
                <button
                  type="button"
                  onClick={() => setExportFormat('image/jpeg')}
                  className={`px-2 py-0.5 ${exportFormat === 'image/jpeg' ? 'bg-[#1677FF] text-white' : 'text-[#AAB4C3]'}`}
                >
                  JPEG
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleApplyToShirt}
              data-testid="free-photo-apply-btn"
              className="w-full py-2.5 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" /> Apply to 3D Tee
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleDownload('image/png')}
                className="py-1.5 border border-white/15 bg-[#080D1C] hover:border-[#1677FF] text-[10px] font-mono uppercase text-white inline-flex items-center justify-center gap-1"
              >
                <Download className="w-3 h-3" /> Save PNG
              </button>
              <button
                type="button"
                onClick={() => handleDownload('image/jpeg')}
                className="py-1.5 border border-white/15 bg-[#080D1C] hover:border-[#1677FF] text-[10px] font-mono uppercase text-white inline-flex items-center justify-center gap-1"
              >
                <Download className="w-3 h-3" /> Save JPEG
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-2.5 bg-red-950/35 border border-red-500/35 text-[11px] text-red-200 leading-relaxed">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
