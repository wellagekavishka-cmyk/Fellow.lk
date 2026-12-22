import { useEffect, useState } from 'react';
import { ArrowRight, Check, Heart, X } from 'lucide-react';
import { GARMENT_SIZES, type Product } from '../shared/types';
import { formatMoney, getEffectiveProductPrice, getUniqueColors } from '../shared/utils';
import { useStore } from '../lib/store';
import { ModelGarmentViewer } from './ModelGarmentViewer';

interface ProductQuickViewModalProps {
  product: Product;
  displayGender?: 'men' | 'women' | 'unisex';
  initialColorName?: string;
  onClose: () => void;
}

export function ProductQuickViewModal({
  product,
  displayGender,
  initialColorName,
  onClose,
}: ProductQuickViewModalProps) {
  const { settings, navigate, addToCart, wishlist, toggleWishlist } = useStore();
  const colors = getUniqueColors(product.variants);
  const [selectedColor, setSelectedColor] = useState(initialColorName || colors[0]?.name || 'Black');
  const [view, setView] = useState<'model' | 'back'>('model');

  const activeColor = colors.find((c) => c.name === selectedColor) || colors[0] || { name: 'Black', hex: '#0D0F14' };
  const colorVariants = product.variants.filter((v) => v.color_name === activeColor.name);
  const displaySizes = GARMENT_SIZES.filter((sz) => colorVariants.some((v) => v.size === sz));
  const resolvedSizes = displaySizes.length > 0 ? displaySizes : colorVariants.map((v) => v.size);

  const [selectedSize, setSelectedSize] = useState(() => {
    const firstAvail = colorVariants.find((v) => v.available && v.stock > 0);
    return firstAvail?.size || resolvedSizes[0] || 'L';
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedVariant = colorVariants.find((v) => v.size === selectedSize) || null;
  const effectivePrice = getEffectiveProductPrice(product, selectedVariant);
  const isOutOfStock = !selectedVariant || !selectedVariant.available || selectedVariant.stock <= 0;
  const saved = wishlist.includes(product.id);
  const resolvedGender = displayGender || product.gender;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${product.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#05070B] border border-white/15 grid grid-cols-1 md:grid-cols-12 overflow-hidden max-h-[90vh] animate-fellow-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Live Garment Studio Preview */}
        <div className="md:col-span-6 relative bg-[#080D1C] aspect-[3/4] md:aspect-auto md:min-h-[520px]">
          <ModelGarmentViewer
            gender={resolvedGender}
            colorHex={activeColor.hex}
            colorName={activeColor.name}
            motif={product.motif_key}
            view={view}
            fit={product.fit}
            alt={`${product.name} ${view} in ${activeColor.name}`}
            compact
          />
          <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-[#03040A]/80 border border-white/15 p-0.5">
            <button
              type="button"
              onClick={() => setView('model')}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.1em] transition-colors ${
                view === 'model' ? 'bg-white text-[#03040A] font-semibold' : 'text-[#AAB4C3] hover:text-white'
              }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setView('back')}
              className={`px-3 py-1 text-[10px] font-mono uppercase tracking-[0.1em] transition-colors ${
                view === 'back' ? 'bg-white text-[#03040A] font-semibold' : 'text-[#AAB4C3] hover:text-white'
              }`}
            >
              Back
            </button>
          </div>
        </div>

        {/* Right: Quick Purchase Details */}
        <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#8EC5FF]">
                  {product.collection_name || resolvedGender} <span aria-hidden="true">·</span> {product.fit}
                </p>
                <h2 className="font-display text-2xl font-semibold text-white mt-1 leading-tight">
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick view"
                className="p-1.5 text-[#AAB4C3] hover:text-white border border-white/10 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-baseline gap-3 font-mono tabular-nums">
              <span className="text-xl text-white font-semibold">
                {formatMoney(effectivePrice, settings.currency)}
              </span>
              {effectivePrice < product.base_price && (
                <span className="text-sm text-[#AAB4C3] line-through">
                  {formatMoney(product.base_price, settings.currency)}
                </span>
              )}
            </div>

            <p className="text-xs text-[#AAB4C3] leading-relaxed line-clamp-3">{product.description}</p>

            {/* Colour Swatches */}
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#AAB4C3]">
                Colour: <span className="text-white">{activeColor.name}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => {
                  const active = c.name === activeColor.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      aria-label={`Select ${c.name}`}
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedColor(c.name);
                        const nextMatch = product.variants.find(
                          (v) => v.color_name === c.name && v.size === selectedSize && v.stock > 0 && v.available,
                        );
                        if (!nextMatch) {
                          const first = product.variants.find((v) => v.color_name === c.name && v.stock > 0 && v.available);
                          if (first) setSelectedSize(first.size);
                        }
                      }}
                      className={`w-6 h-6 rounded-full border transition-transform ${
                        active
                          ? 'ring-2 ring-offset-2 ring-offset-[#05070B] ring-[#1677FF] scale-110 border-white'
                          : 'border-white/25 opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  );
                })}
              </div>
            </div>

            {/* Sizes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-[0.12em] text-[#AAB4C3]">
                  Size: <span className="text-white font-mono">{selectedSize}</span>
                </span>
                {isOutOfStock ? (
                  <span className="text-red-400">Out of stock</span>
                ) : (
                  <span className="text-[#8EC5FF] inline-flex items-center gap-1">
                    <Check className="w-3 h-3" /> {selectedVariant?.stock} in stock
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resolvedSizes.map((sz) => {
                  const v = colorVariants.find((cv) => cv.size === sz);
                  const disabled = !v || !v.available || v.stock <= 0;
                  const active = sz === selectedSize;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[44px] h-9 px-2.5 border text-xs font-mono transition-colors ${
                        disabled
                          ? 'border-white/[0.06] text-[#AAB4C3]/30 line-through cursor-not-allowed'
                          : active
                            ? 'bg-white text-[#03040A] border-white font-semibold'
                            : 'border-white/15 text-white hover:border-[#1677FF]'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
            <div className="flex gap-2">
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
                    unitPrice: effectivePrice,
                    quantity: 1,
                    maxStock: selectedVariant.stock,
                    motifKey: product.motif_key,
                    image: product.main_image,
                  });
                  onClose();
                }}
                className="flex-1 h-11 bg-[#1677FF] hover:bg-[#246BFF] disabled:bg-white/15 disabled:text-[#AAB4C3] text-white text-xs font-bold uppercase tracking-[0.14em] transition-colors"
              >
                {isOutOfStock ? 'Unavailable' : 'Add to Bag'}
              </button>
              <button
                type="button"
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                onClick={() => toggleWishlist(product.id)}
                className={`w-11 h-11 border flex items-center justify-center transition-colors ${
                  saved ? 'border-[#1677FF] text-[#8EC5FF]' : 'border-white/20 text-white hover:border-white/50'
                }`}
              >
                <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/product/${product.slug}`);
              }}
              className="w-full h-10 border border-white/15 hover:border-white/40 text-xs uppercase tracking-[0.12em] text-[#E8EDF7] hover:text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              View Full Product Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
