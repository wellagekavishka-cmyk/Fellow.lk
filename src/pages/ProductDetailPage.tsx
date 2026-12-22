import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Box, Check, Film, Heart, Minus, Plus, Ruler } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatMoney, getEffectiveProductPrice, getUniqueColors } from '../shared/utils';
import { GarmentPreview } from '../components/GarmentPreview';
import { ModelGarmentViewer } from '../components/ModelGarmentViewer';
import { ProductCard } from '../components/ProductCard';
import { GARMENT_SIZES } from '../shared/types';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    loading,
    settings,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    setCustomizeSeedProduct,
  } = useStore();

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const colors = useMemo(() => (product ? getUniqueColors(product.variants) : []), [product]);

  const [selectedColor, setSelectedColor] = useState(colors[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState('L');
  const [quantity, setQuantity] = useState(1);
  const [viewMode, setViewMode] = useState<'model' | 'front' | 'back' | 'detail' | 'video'>('model');
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    if (!product) return;
    const cols = getUniqueColors(product.variants);
    const defaultCol = cols[0]?.name || '';
    setSelectedColor(defaultCol);
    const firstInStock = product.variants.find((v) => v.color_name === defaultCol && v.stock > 0 && v.available);
    setSelectedSize(firstInStock?.size || 'L');
    setQuantity(1);
    setViewMode('model');
  }, [product?.id]);

  if (!product) {
    if (loading) {
      return (
        <div className="min-h-[70vh] flex items-center justify-center bg-[#03040A] px-6">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#8EC5FF]">Loading garment preview…</p>
        </div>
      );
    }
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-2xl text-white mb-2">Product not found</p>
        <p className="text-sm text-[#AAB4C3] mb-6">This design may have been moved or unpublished.</p>
        <button
          type="button"
          onClick={() => navigate('/collections')}
          className="bg-white text-[#03040A] text-xs font-semibold tracking-[0.14em] uppercase px-6 py-3"
        >
          Back to Collections
        </button>
      </div>
    );
  }

  const activeColor = colors.find((c) => c.name === selectedColor) || colors[0] || { name: 'Black', hex: '#0D0F14' };
  const colorVariants = product.variants.filter((v) => v.color_name === activeColor.name);
  const selectedVariant = colorVariants.find((v) => v.size === selectedSize) || null;
  const availableSizes = GARMENT_SIZES.filter((sz) => colorVariants.some((v) => v.size === sz));
  const displaySizes = availableSizes.length > 0 ? availableSizes : colorVariants.map((v) => v.size);

  const unitPrice = getEffectiveProductPrice(product, selectedVariant);
  const isOutOfStock = !selectedVariant || !selectedVariant.available || selectedVariant.stock <= 0;
  const isLowStock = !!selectedVariant && selectedVariant.stock > 0 && selectedVariant.stock <= selectedVariant.low_stock_threshold;
  const saved = wishlist.includes(product.id);
  const related = products
    .filter(
      (p) =>
        p.id !== product.id &&
        (p.collection_id === product.collection_id ||
          (p.collection_ids && product.collection_ids?.some((cid) => p.collection_ids?.includes(cid)))),
    )
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#03040A]">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-10">
        <button
          type="button"
          onClick={() => navigate(`/collections/${product.collection_slug || ''}`)}
          className="inline-flex items-center gap-2 text-xs tracking-[0.12em] uppercase text-[#AAB4C3] hover:text-white mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {product.collection_name || 'Collections'}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* LEFT: Live Multi-View Gallery (Model, Front Flat, Back Model, Close-Up Print) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[4/5] w-full bg-[#080D1C] border border-white/[0.08] overflow-hidden">
              {viewMode === 'video' && product.video_url ? (
                <video
                  src={product.video_url}
                  poster={product.main_image}
                  autoPlay
                  muted
                  loop
                  controls
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : viewMode === 'front' ? (
                <GarmentPreview
                  colorHex={activeColor.hex}
                  motif={product.motif_key}
                  side="front"
                  fit={product.fit}
                  photoUrl={selectedVariant?.color_image_front || undefined}
                  alt={`${product.name} front in ${activeColor.name}`}
                />
              ) : (
                <ModelGarmentViewer
                  gender={product.gender}
                  colorHex={activeColor.hex}
                  colorName={activeColor.name}
                  motif={product.motif_key}
                  view={viewMode === 'video' ? 'model' : viewMode}
                  fit={product.fit}
                  alt={`${product.name} ${viewMode} view in ${activeColor.name}`}
                />
              )}
            </div>

            <div className={`grid gap-2.5 ${product.video_url ? 'grid-cols-5' : 'grid-cols-4'}`}>
              {([
                { id: 'model', label: 'On Model' },
                { id: 'front', label: 'Front' },
                { id: 'back', label: 'Back' },
                { id: 'detail', label: 'Print Close-Up' },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewMode(item.id)}
                  className={`aspect-[4/5] overflow-hidden border transition-colors relative ${
                    viewMode === item.id ? 'border-[#1677FF]' : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  {item.id === 'front' ? (
                    <GarmentPreview
                      colorHex={activeColor.hex}
                      motif={product.motif_key}
                      side="front"
                      fit={product.fit}
                      alt={`${item.label} view`}
                    />
                  ) : (
                    <ModelGarmentViewer
                      gender={product.gender}
                      colorHex={activeColor.hex}
                      colorName={activeColor.name}
                      motif={product.motif_key}
                      view={item.id}
                      fit={product.fit}
                      alt={`${item.label} view`}
                      compact
                    />
                  )}
                  <span className="absolute bottom-1 left-1 right-1 text-center text-[9px] font-mono uppercase tracking-[0.08em] text-white bg-black/75 px-1 py-0.5 truncate">
                    {item.label}
                  </span>
                </button>
              ))}
              {product.video_url && (
                <button
                  type="button"
                  onClick={() => setViewMode('video')}
                  className={`aspect-[4/5] overflow-hidden border transition-colors relative bg-[#080D1C] flex flex-col items-center justify-center gap-1.5 ${
                    viewMode === 'video' ? 'border-[#1677FF] text-[#8EC5FF]' : 'border-white/10 hover:border-white/30 text-[#E8EDF7]'
                  }`}
                >
                  <Film className="w-6 h-6" />
                  <span className="absolute bottom-1 left-1 right-1 text-center text-[9px] font-mono uppercase tracking-[0.08em] text-white bg-black/75 px-1 py-0.5 truncate">
                    Video
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: Sticky Purchase Module */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-7">
            <div>
              <p className="text-xs tracking-[0.12em] uppercase text-[#8EC5FF]">
                {product.collection_name} <span aria-hidden="true">·</span> {product.gender} <span aria-hidden="true">·</span> {product.fit}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight mt-2">
                {product.name}
              </h1>
              <div className="flex items-baseline gap-3 mt-4 font-mono tabular-nums">
                <span className="text-2xl text-white font-semibold">
                  {formatMoney(unitPrice, settings.currency)}
                </span>
                {unitPrice < product.base_price && (
                  <span className="text-sm text-[#AAB4C3] line-through">
                    {formatMoney(product.base_price, settings.currency)}
                  </span>
                )}
              </div>
              {selectedVariant && (
                <p className="text-xs font-mono text-[#AAB4C3] mt-1">SKU: {selectedVariant.sku}</p>
              )}
            </div>

            <p className="text-sm text-[#AAB4C3] leading-relaxed">{product.description}</p>

            {/* Colour Selector */}
            <div className="space-y-3 pt-4 border-t border-white/[0.08]">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.12em] text-[#AAB4C3]">
                  Colour: <strong className="text-white font-medium">{activeColor.name}</strong>
                </span>
                <span className="font-mono text-[#AAB4C3]">{colors.length} shades</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {colors.map((c) => {
                  const active = c.name === activeColor.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c.name);
                        // Stay on current view so customer watches the EXACT garment recolour live on model!
                        const nextVar = product.variants.find(
                          (v) => v.color_name === c.name && v.size === selectedSize,
                        );
                        if (!nextVar || nextVar.stock <= 0) {
                          const avail = product.variants.find((v) => v.color_name === c.name && v.stock > 0);
                          if (avail) setSelectedSize(avail.size);
                        }
                      }}
                      aria-label={`Select colour ${c.name}`}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-2 px-3 py-2 border text-xs transition-colors ${
                        active
                          ? 'border-[#1677FF] bg-[#123B8C]/25 text-white'
                          : 'border-white/15 text-[#AAB4C3] hover:border-white/35 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: c.hex }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-[0.12em] text-[#AAB4C3]">
                  Size: <strong className="text-white font-medium">{selectedSize}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[#8EC5FF] hover:text-white"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size Guide
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                {displaySizes.map((sz) => {
                  const v = colorVariants.find((cv) => cv.size === sz);
                  const disabled = !v || !v.available || v.stock <= 0;
                  const active = sz === selectedSize;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSize(sz);
                        setQuantity(1);
                      }}
                      className={`h-11 border text-xs font-mono transition-colors ${
                        disabled
                          ? 'border-white/[0.06] text-[#AAB4C3]/30 line-through cursor-not-allowed'
                          : active
                            ? 'bg-white text-[#03040A] border-white font-semibold'
                            : 'border-white/20 text-white hover:border-[#1677FF]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              {isOutOfStock ? (
                <p className="text-xs text-red-400">Out of stock in this colour & size combination.</p>
              ) : isLowStock ? (
                <p className="text-xs text-amber-300 font-mono">
                  Low stock — only {selectedVariant?.stock} left.
                </p>
              ) : (
                <p className="text-xs text-[#8EC5FF] inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  In stock ({selectedVariant?.stock} ready to dispatch)
                </p>
              )}

              {showSizeGuide && (
                <div className="p-4 bg-[#080D1C] border border-white/10 text-xs font-mono text-[#AAB4C3] overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-white border-b border-white/10">
                        <th className="py-1.5 pr-4">Size</th>
                        <th className="py-1.5 pr-4">Chest (in)</th>
                        <th className="py-1.5 pr-4">Length (in)</th>
                        <th className="py-1.5">Shoulder (in)</th>
                      </tr>
                    </thead>
                    <tbody className="tabular-nums">
                      {[
                        ['XS', '38', '26.5', '18.5'],
                        ['S', '40', '27.5', '19.5'],
                        ['M', '42', '28.5', '20.5'],
                        ['L', '44', '29.5', '21.5'],
                        ['XL', '46', '30.5', '22.5'],
                        ['XXL', '48', '31.5', '23.5'],
                        ['XXXL', '50', '32.5', '24.5'],
                      ].map(([s, c, l, sh]) => (
                        <tr key={s} className="border-b border-white/[0.05]">
                          <td className="py-1.5 text-white">{s}</td>
                          <td className="py-1.5">{c}</td>
                          <td className="py-1.5">{l}</td>
                          <td className="py-1.5">{sh}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quantity & Actions */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-3">
                <div className="inline-flex items-center border border-white/20 h-12">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-full flex items-center justify-center text-white hover:bg-white/5"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-mono tabular-nums text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(selectedVariant?.stock || 1, q + 1))}
                    className="w-11 h-full flex items-center justify-center text-white hover:bg-white/5"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    if (!selectedVariant) return;
                    addToCart({
                      productId: product.id,
                      variantId: selectedVariant.id,
                      slug: product.slug,
                      name: product.name,
                      colorName: activeColor.name,
                      colorHex: activeColor.hex,
                      size: selectedSize,
                      sku: selectedVariant.sku,
                      unitPrice,
                      quantity,
                      maxStock: selectedVariant.stock,
                      motifKey: product.motif_key,
                      image: product.main_image,
                    });
                  }}
                  className="flex-1 h-12 bg-white hover:bg-[#E8EDF7] disabled:bg-white/15 disabled:text-[#AAB4C3] text-[#03040A] text-xs font-bold tracking-[0.16em] uppercase transition-colors"
                >
                  {isOutOfStock ? 'Unavailable' : 'Add to Bag'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                  className={`w-12 h-12 border flex items-center justify-center transition-colors ${
                    saved ? 'border-[#1677FF] text-[#8EC5FF]' : 'border-white/20 text-white hover:border-white/50'
                  }`}
                >
                  <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                </button>
              </div>

              {product.customizer_enabled && settings.customizerEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomizeSeedProduct(product);
                    navigate('/customize');
                  }}
                  className="w-full h-12 border border-[#1677FF]/60 hover:bg-[#1677FF] text-[#8EC5FF] hover:text-white text-xs font-semibold tracking-[0.14em] uppercase transition-colors inline-flex items-center justify-center gap-2"
                >
                  <Box className="w-4 h-4" />
                  Customize This Garment in 3D
                </button>
              )}
            </div>

            <div className="pt-6 border-t border-white/[0.08] space-y-2 text-xs text-[#AAB4C3]">
              <p><strong className="text-white">Fabric:</strong> {product.fabric_spec}</p>
              <p><strong className="text-white">Checkout:</strong> Manual WhatsApp confirmation ({settings.whatsappNumber})</p>
              <p><strong className="text-white">Delivery:</strong> Free over {formatMoney(settings.freeShippingThreshold, settings.currency)}</p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-24 pt-12 border-t border-white/[0.08]">
            <h2 className="font-display text-2xl font-semibold text-white mb-8">
              More From {product.collection_name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
