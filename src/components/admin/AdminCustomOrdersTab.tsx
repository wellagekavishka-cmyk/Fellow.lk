import { useEffect, useState } from 'react';
import { Box, CheckCircle2, Download, Save, X, XCircle, AlertTriangle } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../lib/api';
import { useStore } from '../../lib/store';
import type { ArtworkReviewStatus, SavedDesign } from '../../shared/types';
import { ThreeCustomizer, type CameraViewPreset } from '../ThreeCustomizer';

interface AdminCustomOrdersTabProps {
  designs: SavedDesign[];
  onRefresh: () => Promise<void>;
}

const STATUS_STYLE: Record<ArtworkReviewStatus, string> = {
  'Pending Review': 'border-amber-500/40 bg-amber-950/30 text-amber-300',
  Approved: 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300',
  'Needs Revision': 'border-blue-500/40 bg-blue-950/30 text-[#8EC5FF]',
  Rejected: 'border-red-500/40 bg-red-950/30 text-red-300',
};

function PrivateImageThumb({ url, alt }: { url: string; alt: string }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    if (url.startsWith('data:')) {
      setBlobUrl(url);
      return;
    }
    let active = true;
    let created: string | null = null;
    const token = getAuthToken();
    fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (blob && active) {
          created = URL.createObjectURL(blob);
          setBlobUrl(created);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [url]);

  if (!blobUrl) {
    return (
      <div className="w-16 h-20 bg-[#080D1C] border border-white/10 flex items-center justify-center text-[9px] font-mono text-[#AAB4C3]">
        Loading
      </div>
    );
  }
  return (
    <img
      src={blobUrl}
      alt={alt}
      className="w-16 h-20 object-contain bg-[#111827] border border-white/15 p-1"
    />
  );
}

export function AdminCustomOrdersTab({ designs, onRefresh }: AdminCustomOrdersTabProps) {
  const { notify } = useStore();
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [previewDesign, setPreviewDesign] = useState<SavedDesign | null>(null);
  const [previewCamera, setPreviewCamera] = useState<CameraViewPreset>('front');

  const downloadPrivateFile = async (url: string, filename: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not download artwork file.', 'error');
    }
  };

  const updateDesignReview = async (
    design: SavedDesign,
    status: ArtworkReviewStatus,
    notesOverride?: string,
  ) => {
    setSavingId(design.id);
    try {
      await apiRequest(`/api/admin/custom-designs/${design.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          artworkStatus: status,
          productionNotes: notesOverride ?? notesDraft[design.id] ?? design.production_notes ?? '',
        }),
      });
      await onRefresh();
      notify(`Updated "${design.name}" → ${status}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update design review.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-semibold text-white">Custom 3D Designs & Artwork Review</h2>
        <p className="text-xs text-[#AAB4C3] mt-1">
          Inspect authenticated artwork previews, download print-ready PNGs and original uploads, approve or request revisions.
        </p>
      </div>

      {designs.length === 0 ? (
        <div className="bg-[#05070B] border border-white/10 p-10 text-center text-sm text-[#AAB4C3]">
          No custom designs submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {designs.map((d) => {
            const status: ArtworkReviewStatus = d.artwork_status || 'Pending Review';
            const noteVal = notesDraft[d.id] ?? d.production_notes ?? '';
            const printFiles = [
              { label: 'Front Print PNG', url: d.front_print_file, file: `${d.id}-front.png` },
              { label: 'Back Print PNG', url: d.back_print_file, file: `${d.id}-back.png` },
              { label: 'Left Sleeve PNG', url: d.left_sleeve_file, file: `${d.id}-left-sleeve.png` },
              { label: 'Right Sleeve PNG', url: d.right_sleeve_file, file: `${d.id}-right-sleeve.png` },
            ].filter((f): f is { label: string; url: string; file: string } => Boolean(f.url));

            return (
              <div key={d.id} className="bg-[#05070B] border border-white/12 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      className="w-10 h-10 border border-white/25 shrink-0"
                      style={{ backgroundColor: d.color_hex }}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">{d.name || 'Custom Studio Tee'}</h3>
                        <span className={`px-2 py-0.5 text-[10px] font-mono uppercase border ${STATUS_STYLE[status]}`}>
                          {status}
                        </span>
                      </div>
                      <p className="text-xs text-[#AAB4C3] mt-1 font-mono">
                        {d.gender} · {d.fit} · {d.color_name} · Size {d.size} · {d.print_method || 'DTG'} ·{' '}
                        {d.layers?.length || 0} layers
                      </p>
                      <p className="text-[11px] text-[#AAB4C3]/70 mt-0.5">
                        ID: {d.id} · {new Date(d.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewCamera('front');
                      setPreviewDesign(d);
                    }}
                    className="px-3.5 py-2 border border-[#1677FF]/60 bg-[#123B8C]/25 hover:bg-[#1677FF] text-xs font-mono uppercase text-white inline-flex items-center gap-1.5"
                  >
                    <Box className="w-3.5 h-3.5" /> 3D Preview
                  </button>
                </div>

                {/* Authenticated Previews & Downloads */}
                {(printFiles.length > 0 || (d.original_uploads && d.original_uploads.length > 0) || (d.ai_edits && d.ai_edits.length > 0)) && (
                  <div className="space-y-4 pt-3 border-t border-white/10">
                    {(printFiles.length > 0 || (d.original_uploads && d.original_uploads.length > 0)) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {printFiles.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8EC5FF]">
                              Production Print Exports
                            </p>
                            <div className="flex flex-wrap gap-3">
                              {printFiles.map((f) => (
                                <div key={f.label} className="space-y-1">
                                  <PrivateImageThumb url={f.url} alt={f.label} />
                                  <button
                                    type="button"
                                    onClick={() => void downloadPrivateFile(f.url, f.file)}
                                    className="block w-full text-[10px] font-mono text-[#8EC5FF] hover:text-white inline-flex items-center gap-1"
                                  >
                                    <Download className="w-3 h-3" /> {f.label.replace(' Print PNG', '')}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {d.original_uploads && d.original_uploads.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8EC5FF]">
                              Original Uploaded Artwork
                            </p>
                            <div className="flex flex-wrap gap-3">
                              {d.original_uploads.map((url, idx) => (
                                <div key={url} className="space-y-1">
                                  <PrivateImageThumb url={url} alt={`Upload ${idx + 1}`} />
                                  <button
                                    type="button"
                                    onClick={() => void downloadPrivateFile(url, `${d.id}-original-${idx + 1}.png`)}
                                    className="block w-full text-[10px] font-mono text-[#8EC5FF] hover:text-white inline-flex items-center gap-1"
                                  >
                                    <Download className="w-3 h-3" /> Orig #{idx + 1}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {d.ai_edits && d.ai_edits.length > 0 && (
                      <div className="space-y-2 pt-3 border-t border-white/10">
                        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#8EC5FF]">
                          AI Edited Artwork History ({d.ai_edits.length})
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {d.ai_edits.map((edit) => (
                            <div key={edit.id} className="bg-[#080D1C] border border-white/10 p-3 flex gap-3 items-start">
                              <div className="flex gap-2 shrink-0">
                                <div className="space-y-1">
                                  <PrivateImageThumb url={edit.original_url} alt="AI edit original" />
                                  <button
                                    type="button"
                                    onClick={() => void downloadPrivateFile(edit.original_url, `${edit.id}-original.png`)}
                                    className="text-[9px] font-mono text-[#AAB4C3] hover:text-white inline-flex items-center gap-0.5"
                                  >
                                    <Download className="w-2.5 h-2.5" /> Orig
                                  </button>
                                </div>
                                <div className="space-y-1">
                                  <PrivateImageThumb url={edit.edited_url} alt="AI edited output" />
                                  <button
                                    type="button"
                                    onClick={() => void downloadPrivateFile(edit.edited_url, `${edit.id}-edited.png`)}
                                    className="text-[9px] font-mono text-[#8EC5FF] hover:text-white inline-flex items-center gap-0.5"
                                  >
                                    <Download className="w-2.5 h-2.5" /> Edit
                                  </button>
                                </div>
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-mono uppercase text-[#8EC5FF]">{edit.style}</span>
                                  <span className={`px-1.5 py-0.5 text-[9px] font-mono uppercase border ${
                                    edit.status === 'accepted'
                                      ? 'border-emerald-500/40 text-emerald-300'
                                      : edit.status === 'rejected'
                                        ? 'border-red-500/40 text-red-300'
                                        : 'border-amber-500/40 text-amber-300'
                                  }`}>
                                    {edit.status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#E8EDF7] line-clamp-3">{edit.prompt}</p>
                                <p className="text-[9px] font-mono text-[#AAB4C3]/70 truncate">
                                  {edit.model} · {new Date(edit.created_at).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Production Notes & Approval Controls */}
                <div className="pt-3 border-t border-white/10 space-y-3">
                  <textarea
                    rows={2}
                    value={noteVal}
                    onChange={(e) => setNotesDraft((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    placeholder="Production / print shop notes (e.g., Pantone match, DPI verified, embroidery stitch density)..."
                    className="w-full bg-[#080D1C] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#1677FF] outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={savingId === d.id}
                      onClick={() => void updateDesignReview(d, 'Approved')}
                      className="px-3 py-1.5 bg-emerald-700/80 hover:bg-emerald-600 text-white text-[11px] font-mono uppercase inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={savingId === d.id}
                      onClick={() => void updateDesignReview(d, 'Needs Revision')}
                      className="px-3 py-1.5 bg-[#123B8C] hover:bg-[#1677FF] text-white text-[11px] font-mono uppercase inline-flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Needs Revision
                    </button>
                    <button
                      type="button"
                      disabled={savingId === d.id}
                      onClick={() => void updateDesignReview(d, 'Rejected')}
                      className="px-3 py-1.5 bg-red-900/70 hover:bg-red-800 text-white text-[11px] font-mono uppercase inline-flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      disabled={savingId === d.id}
                      onClick={() => void updateDesignReview(d, status)}
                      className="ml-auto px-3 py-1.5 border border-white/20 hover:border-white text-[#E8EDF7] text-[11px] font-mono uppercase inline-flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Notes
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive 3D Preview Modal */}
      {previewDesign && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[82vh] bg-[#05070B] border border-white/20 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">{previewDesign.name}</p>
                <p className="text-[11px] font-mono text-[#AAB4C3]">
                  {previewDesign.gender} · {previewDesign.fit} · {previewDesign.color_name} · {previewDesign.size}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDesign(null)}
                className="p-1.5 text-[#AAB4C3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <ThreeCustomizer
                gender={previewDesign.gender === 'female' ? 'female' : 'male'}
                fit={previewDesign.fit || 'Oversized'}
                colorHex={previewDesign.color_hex}
                layers={previewDesign.layers || []}
                cameraPreset={previewCamera}
                onCameraPresetChange={setPreviewCamera}
                minHeightClass="min-h-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
