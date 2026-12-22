import { useState } from 'react';
import { Edit2, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest, uploadMediaFile } from '../../lib/api';
import { formatMoney, getUniqueColors } from '../../shared/utils';
import {
  GARMENT_SIZES,
  type Collection,
  type MotifKey,
  type Product,
} from '../../shared/types';

interface AdminProductsTabProps {
  products: Product[];
  collections: Collection[];
  currency: string;
  onRefresh: () => Promise<void>;
  notify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const MOTIF_OPTIONS: MotifKey[] = [
  'fellow-original',
  'galaxy-orbit',
  'nova-halo',
  'tokyo-wave',
  'tokyo-night',
  'seoul-minimal',
  'dragon-ink',
  'mecha-ronin',
  'cyber-blossom',
  'kandyan-lion',
  'lotus-crest',
  'colombo-palm',
  'abstract-type',
  'vintage-street',
  'minimal-chest',
  'back-statement',
  'cyber-grid',
  'brutalist-arch',
  'y2k-chrome',
  'future-kinetic',
  'tokyo-shrine',
  'eclipse-geo',
  'atelier-crest',
  'botanical-fern',
  'lunar-phase',
  'wild-iris',
  'kyoto-crane',
  'y2k-angel',
  'velvet-type',
  'aura-wave',
  'studio-blank',
];

const COLOR_PRESETS = [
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

export function AdminProductsTab({
  products,
  collections,
  currency,
  onRefresh,
  notify,
}: AdminProductsTabProps) {
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [variantProduct, setVariantProduct] = useState<Product | null>(null);

  // Create form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [basePrice, setBasePrice] = useState('5900');
  const [discountPrice, setDiscountPrice] = useState('');
  const [skuPrefix, setSkuPrefix] = useState('FLW-NEW');
  const [collectionIds, setCollectionIds] = useState<string[]>(collections[0]?.id ? [collections[0].id] : ['col-unisex']);
  const [gender, setGender] = useState<'men' | 'women' | 'unisex'>('unisex');
  const [fit, setFit] = useState('Oversized');
  const [motifKey, setMotifKey] = useState<MotifKey>('fellow-original');
  const [mainImage, setMainImage] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [initialStock, setInitialStock] = useState('12');
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['S', 'M', 'L', 'XL', 'XXL']);

  // Variant add form
  const [newVarColor, setNewVarColor] = useState('Galaxy Blue');
  const [newVarHex, setNewVarHex] = useState('#123B8C');
  const [newVarSize, setNewVarSize] = useState('L');
  const [newVarStock, setNewVarStock] = useState('10');

  const collectionNameById = new Map(collections.map((c) => [c.id, c.name]));

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku_prefix.toLowerCase().includes(search.toLowerCase()) ||
      (p.collection_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.collection_ids || []).some((cid) => (collectionNameById.get(cid) || '').toLowerCase().includes(search.toLowerCase())),
  );

  const toggleCreateCollection = (id: string) => {
    setCollectionIds((prev) =>
      prev.includes(id)
        ? prev.length > 1 ? prev.filter((x) => x !== id) : prev
        : [...prev, id],
    );
  };

  const toggleEditCollection = (id: string) => {
    if (!editing) return;
    const current = editing.collection_ids?.length ? editing.collection_ids : [editing.collection_id];
    const next = current.includes(id)
      ? current.length > 1 ? current.filter((x) => x !== id) : current
      : [...current, id];
    setEditing({ ...editing, collection_ids: next, collection_id: next[0] });
  };

  const handleUploadProductImg = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'create' | 'edit' | 'edit-front' | 'edit-back',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await uploadMediaFile(file, 'public');
      if (target === 'create') setMainImage(res.url);
      else if (editing && target === 'edit') setEditing({ ...editing, main_image: res.url, front_image: res.url });
      else if (editing && target === 'edit-front') setEditing({ ...editing, front_image: res.url });
      else if (editing && target === 'edit-back') setEditing({ ...editing, back_image: res.url });
      notify('Graphic/image uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    }
  };

  const handleUploadProductVideo = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'create' | 'edit',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await uploadMediaFile(file, 'public');
      if (target === 'create') setVideoUrl(res.url);
      else if (editing) setEditing({ ...editing, video_url: res.url });
      notify('Product video uploaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Video upload failed.', 'error');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const resolvedColIds = collectionIds.length ? collectionIds : [collections[0]?.id || 'col-unisex'];
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description,
          base_price: Number(basePrice),
          discount_price: discountPrice ? Number(discountPrice) : null,
          sku_prefix: skuPrefix,
          collection_id: resolvedColIds[0],
          collection_ids: resolvedColIds,
          gender,
          fit,
          motif_key: motifKey,
          main_image: mainImage,
          front_image: mainImage,
          back_image: mainImage,
          video_url: videoUrl,
          sizes: selectedSizes.length ? selectedSizes : ['M', 'L', 'XL'],
          colors: [
            { name: 'Black', hex: '#0D0F14' },
            { name: 'White', hex: '#F3F5F8' },
            { name: 'Navy Blue', hex: '#10203F' },
            { name: 'Galaxy Blue', hex: '#123B8C' },
          ],
          initial_stock: Number(initialStock) || 10,
        }),
      });
      setShowCreate(false);
      setName('');
      setDescription('');
      setMainImage('');
      setVideoUrl('');
      await onRefresh();
      notify('Product and multi-variant matrix created.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Create failed.', 'error');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const resolvedColIds = editing.collection_ids?.length ? editing.collection_ids : [editing.collection_id];
      await apiRequest(`/api/admin/products/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editing.name,
          description: editing.description,
          base_price: Number(editing.base_price),
          discount_price: editing.discount_price ? Number(editing.discount_price) : null,
          collection_id: resolvedColIds[0],
          collection_ids: resolvedColIds,
          gender: editing.gender,
          fit: editing.fit,
          motif_key: editing.motif_key,
          main_image: editing.main_image,
          front_image: editing.front_image || editing.main_image,
          back_image: editing.back_image || editing.main_image,
          video_url: editing.video_url || '',
          active: editing.active,
          featured: editing.featured,
          best_seller: editing.best_seller,
          new_arrival: editing.new_arrival,
          customizer_enabled: editing.customizer_enabled,
        }),
      });
      setEditing(null);
      await onRefresh();
      notify('Product updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDeleteProduct = async (id: string, title: string) => {
    await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE' });
    await onRefresh();
    notify(`Deleted ${title}.`, 'info');
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantProduct) return;
    try {
      await apiRequest(`/api/admin/products/${variantProduct.id}/variants`, {
        method: 'POST',
        body: JSON.stringify({
          color_name: newVarColor,
          color_hex: newVarHex,
          size: newVarSize,
          stock: Number(newVarStock) || 0,
        }),
      });
      await onRefresh();
      const refreshed = products.find((p) => p.id === variantProduct.id);
      if (refreshed) setVariantProduct(refreshed);
      notify('Variant added.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add variant.', 'error');
    }
  };

  const handleUpdateVariantStock = async (variantId: string, stock: number) => {
    try {
      await apiRequest(`/api/admin/variants/${variantId}`, {
        method: 'PUT',
        body: JSON.stringify({ stock: Math.max(0, stock), reason: 'Admin variant matrix edit' }),
      });
      await onRefresh();
      notify('Stock updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Stock update failed.', 'error');
    }
  };

  const liveVariantProduct = variantProduct
    ? products.find((p) => p.id === variantProduct.id) || variantProduct
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products or SKU prefix..."
          aria-label="Search admin products"
          className="w-full sm:w-80 bg-[#080D1C] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#1677FF]"
        />
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center justify-center gap-2 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold uppercase tracking-[0.14em] px-5 py-3 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Responsive Table / Mobile Cards */}
      <div className="overflow-x-auto border border-white/10 bg-[#05070B]">
        <table className="w-full text-left text-sm min-w-[720px]">
          <thead className="bg-[#080D1C] border-b border-white/10 text-[11px] uppercase tracking-[0.12em] text-[#AAB4C3]">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Collection</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Variants / Stock</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((p) => {
              const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
              const colorCount = getUniqueColors(p.variants).length;
              return (
                <tr key={p.id} className="hover:bg-[#080D1C]/60">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {p.main_image ? (
                        <img src={p.main_image} alt={p.name} className="w-10 h-12 object-cover bg-[#0B1220] shrink-0" />
                      ) : (
                        <div className="w-10 h-12 bg-[#0B1220] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate max-w-[220px]">{p.name}</p>
                        <p className="text-[11px] font-mono text-[#AAB4C3]">{p.sku_prefix} · {p.gender}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[#AAB4C3]">
                    {(() => {
                      const ids = p.collection_ids?.length ? p.collection_ids : [p.collection_id];
                      const labels = ids.map((id) => collectionNameById.get(id)).filter(Boolean) as string[];
                      if (labels.length === 0) return p.collection_name || '—';
                      return labels.length > 2 ? `${labels[0]}, ${labels[1]} +${labels.length - 2}` : labels.join(', ');
                    })()}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-white">
                    {formatMoney(p.discount_price || p.base_price, currency)}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#AAB4C3]">
                    {colorCount} col · {p.variants.length} var · <strong className="text-white">{totalStock}</strong> units
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={p.active ? 'text-[#8EC5FF]' : 'text-[#AAB4C3]'}>
                      {p.active ? 'Active' : 'Hidden'}
                    </span>
                    {p.featured && <span className="text-[#AAB4C3]"> · Featured</span>}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setVariantProduct(p)}
                      className="text-xs text-[#8EC5FF] hover:text-white mr-3"
                    >
                      Variants
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${p.name}`}
                      onClick={() =>
                        setEditing({
                          ...p,
                          collection_ids: p.collection_ids?.length ? p.collection_ids : [p.collection_id],
                        })
                      }
                      className="p-1.5 text-[#AAB4C3] hover:text-white mr-1"
                    >
                      <Edit2 className="w-4 h-4 inline" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      className="p-1.5 text-[#AAB4C3] hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create Product Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCreateProduct} className="w-full max-w-2xl bg-[#080D1C] border border-white/15 p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Create New Product</h3>
              <button type="button" onClick={() => setShowCreate(false)} aria-label="Close modal" className="text-[#AAB4C3] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Product name *" value={name} onChange={(e) => setName(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              <input required placeholder="SKU Prefix (e.g. FLW-SKY) *" value={skuPrefix} onChange={(e) => setSkuPrefix(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
              <input required type="number" placeholder="Base Price (LKR) *" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
              <input type="number" placeholder="Discount Price (optional)" value={discountPrice} onChange={(e) => setDiscountPrice(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
              <select value={gender} onChange={(e) => setGender(e.target.value as typeof gender)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white">
                <option value="unisex">Unisex</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
              </select>
              <input placeholder="Fit (Oversized, Cropped...)" value={fit} onChange={(e) => setFit(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              <select value={motifKey} onChange={(e) => setMotifKey(e.target.value as MotifKey)} className="sm:col-span-2 bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white">
                {MOTIF_OPTIONS.map((m) => (
                  <option key={m} value={m}>Graphic: {m}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#AAB4C3]">Assign Collections ({collectionIds.length})</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2.5 bg-[#03040A] border border-white/10">
                {collections.map((c) => (
                  <label key={c.id} className="inline-flex items-center gap-2 text-xs text-[#E8EDF7] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={collectionIds.includes(c.id)}
                      onChange={() => toggleCreateCollection(c.id)}
                    />
                    <span className="truncate">{c.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <textarea rows={2} placeholder="Product description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-xs text-white cursor-pointer hover:border-[#1677FF]">
                <Upload className="w-3.5 h-3.5" />
                Upload Main Image
                <input type="file" accept="image/*" onChange={(e) => handleUploadProductImg(e, 'create')} className="sr-only" />
              </label>
              <input placeholder="Or paste image URL" value={mainImage} onChange={(e) => setMainImage(e.target.value)} className="flex-1 bg-[#03040A] border border-white/15 px-3 py-2 text-xs text-white" />
              <input type="number" placeholder="Initial Stock" value={initialStock} onChange={(e) => setInitialStock(e.target.value)} className="w-28 bg-[#03040A] border border-white/15 px-3 py-2 text-xs font-mono text-white" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-xs text-white cursor-pointer hover:border-[#1677FF]">
                <Upload className="w-3.5 h-3.5" />
                Upload Product Video
                <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => handleUploadProductVideo(e, 'create')} className="sr-only" />
              </label>
              <input placeholder="Optional product video URL (MP4 / WebM)" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} className="flex-1 bg-[#03040A] border border-white/15 px-3 py-2 text-xs text-white" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GARMENT_SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    setSelectedSizes((prev) =>
                      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                    )
                  }
                  className={`px-2.5 py-1 text-xs font-mono border ${
                    selectedSizes.includes(s) ? 'border-[#1677FF] bg-[#1677FF]/25 text-white' : 'border-white/15 text-[#AAB4C3]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button type="submit" className="w-full py-3 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.14em]">
              Save Product
            </button>
          </form>
        </div>
      )}

      {/* Edit Product Modal */}
      {editing && (
        <div className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveEdit} className="w-full max-w-2xl bg-[#080D1C] border border-white/15 p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">Edit Product</h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close modal" className="text-[#AAB4C3] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
            <textarea rows={2} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input type="number" value={editing.base_price} onChange={(e) => setEditing({ ...editing, base_price: Number(e.target.value) })} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
              <input type="number" placeholder="Discount" value={editing.discount_price ?? ''} onChange={(e) => setEditing({ ...editing, discount_price: e.target.value ? Number(e.target.value) : null })} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
              <select value={editing.gender} onChange={(e) => setEditing({ ...editing, gender: e.target.value as Product['gender'] })} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white">
                <option value="unisex">Unisex</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
              </select>
              <input placeholder="Fit" value={editing.fit} onChange={(e) => setEditing({ ...editing, fit: e.target.value })} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
            </div>
            <select value={editing.motif_key} onChange={(e) => setEditing({ ...editing, motif_key: e.target.value as MotifKey })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white">
              {MOTIF_OPTIONS.map((m) => (
                <option key={m} value={m}>Graphic: {m}</option>
              ))}
            </select>
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#AAB4C3]">
                Collections ({(editing.collection_ids?.length ? editing.collection_ids : [editing.collection_id]).length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2.5 bg-[#03040A] border border-white/10">
                {collections.map((c) => {
                  const activeCols = editing.collection_ids?.length ? editing.collection_ids : [editing.collection_id];
                  return (
                    <label key={c.id} className="inline-flex items-center gap-2 text-xs text-[#E8EDF7] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activeCols.includes(c.id)}
                        onChange={() => toggleEditCollection(c.id)}
                      />
                      <span className="truncate">{c.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-3 items-center">
                <label className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-xs text-white cursor-pointer hover:border-[#1677FF]">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Main Image
                  <input type="file" accept="image/*" onChange={(e) => handleUploadProductImg(e, 'edit')} className="sr-only" />
                </label>
                <input placeholder="Main model image URL" value={editing.main_image} onChange={(e) => setEditing({ ...editing, main_image: e.target.value })} className="flex-1 bg-[#03040A] border border-white/15 px-3 py-2 text-xs text-white" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex gap-1.5">
                  <input placeholder="Front Canva graphic / image URL" value={editing.front_image || ''} onChange={(e) => setEditing({ ...editing, front_image: e.target.value })} className="flex-1 min-w-0 bg-[#03040A] border border-white/15 px-3 py-2 text-xs text-white" />
                  <label title="Upload Front Canva Graphic (PNG/JPG/WebP)" className="inline-flex items-center gap-1 border border-white/20 px-2.5 py-2 text-[10px] font-mono uppercase text-[#8EC5FF] cursor-pointer hover:border-[#1677FF] shrink-0">
                    <Upload className="w-3 h-3" />
                    Front
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleUploadProductImg(e, 'edit-front')} className="sr-only" />
                  </label>
                </div>
                <div className="flex gap-1.5">
                  <input placeholder="Back Canva graphic / image URL" value={editing.back_image || ''} onChange={(e) => setEditing({ ...editing, back_image: e.target.value })} className="flex-1 min-w-0 bg-[#03040A] border border-white/15 px-3 py-2 text-xs text-white" />
                  <label title="Upload Back Canva Graphic (PNG/JPG/WebP)" className="inline-flex items-center gap-1 border border-white/20 px-2.5 py-2 text-[10px] font-mono uppercase text-[#8EC5FF] cursor-pointer hover:border-[#1677FF] shrink-0">
                    <Upload className="w-3 h-3" />
                    Back
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleUploadProductImg(e, 'edit-back')} className="sr-only" />
                  </label>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <label className="inline-flex items-center gap-2 border border-white/20 px-3 py-2 text-xs text-white cursor-pointer hover:border-[#1677FF]">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Product Video
                  <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => handleUploadProductVideo(e, 'edit')} className="sr-only" />
                </label>
                <input placeholder="Optional product video URL (MP4 / WebM)" value={editing.video_url || ''} onChange={(e) => setEditing({ ...editing, video_url: e.target.value })} className="flex-1 bg-[#03040A] border border-white/15 px-3 py-2 text-xs text-white" />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-[#E8EDF7]">
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} /> Active</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} /> Featured</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={editing.best_seller} onChange={(e) => setEditing({ ...editing, best_seller: e.target.checked })} /> Best Seller</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={editing.customizer_enabled} onChange={(e) => setEditing({ ...editing, customizer_enabled: e.target.checked })} /> Customizer</label>
            </div>
            <button type="submit" className="w-full py-3 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.14em]">
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Variant Matrix Modal */}
      {liveVariantProduct && (
        <div className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-[#080D1C] border border-white/15 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">Variants: {liveVariantProduct.name}</h3>
                <p className="text-xs text-[#AAB4C3]">Independent colour × size stock & SKU control</p>
              </div>
              <button type="button" onClick={() => setVariantProduct(null)} aria-label="Close variants modal" className="text-[#AAB4C3] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 p-3 bg-[#05070B] border border-white/10">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-mono uppercase text-[#AAB4C3] mr-1">Presets:</span>
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setNewVarColor(preset.name);
                      setNewVarHex(preset.hex);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] border ${
                      newVarColor === preset.name ? 'border-[#1677FF] text-white bg-[#123B8C]/30' : 'border-white/15 text-[#AAB4C3] hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full border border-white/30" style={{ backgroundColor: preset.hex }} />
                    {preset.name}
                  </button>
                ))}
              </div>
              <form onSubmit={handleAddVariant} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input placeholder="Colour name" value={newVarColor} onChange={(e) => setNewVarColor(e.target.value)} className="bg-[#03040A] border border-white/15 px-2.5 py-2 text-xs text-white" />
                <input type="color" value={newVarHex} onChange={(e) => setNewVarHex(e.target.value)} className="w-full h-9 bg-[#03040A] border border-white/15" />
                <select value={newVarSize} onChange={(e) => setNewVarSize(e.target.value)} className="bg-[#03040A] border border-white/15 px-2.5 py-2 text-xs text-white">
                  {GARMENT_SIZES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input type="number" placeholder="Stock" value={newVarStock} onChange={(e) => setNewVarStock(e.target.value)} className="bg-[#03040A] border border-white/15 px-2.5 py-2 text-xs font-mono text-white" />
                <button type="submit" className="bg-[#1677FF] text-white text-xs font-semibold uppercase col-span-2 sm:col-span-1">Add</button>
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#AAB4C3]">
                  <tr>
                    <th className="py-2 pr-3">Colour</th>
                    <th className="py-2 pr-3">Size</th>
                    <th className="py-2 pr-3">SKU</th>
                    <th className="py-2 pr-3">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {liveVariantProduct.variants.map((v) => (
                    <tr key={v.id}>
                      <td className="py-2 pr-3 flex items-center gap-2 text-white">
                        <span className="w-3 h-3 rounded-full border border-white/25" style={{ backgroundColor: v.color_hex }} />
                        {v.color_name}
                      </td>
                      <td className="py-2 pr-3 font-mono text-white">{v.size}</td>
                      <td className="py-2 pr-3 font-mono text-[#AAB4C3]">{v.sku}</td>
                      <td className="py-2 pr-3">
                        <input
                          type="number"
                          defaultValue={v.stock}
                          min={0}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val !== v.stock) void handleUpdateVariantStock(v.id, val);
                          }}
                          className="w-20 bg-[#03040A] border border-white/15 px-2 py-1 font-mono text-white"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
