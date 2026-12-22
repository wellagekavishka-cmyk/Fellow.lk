import { useState } from 'react';
import { Eye, Heart } from 'lucide-react';
import type { Product } from '../shared/types';
import { formatMoney, getEffectiveProductPrice, getUniqueColors } from '../shared/utils';
import { useStore } from '../lib/store';
import { ModelGarmentViewer } from './ModelGarmentViewer';
import { ProductQuickViewModal } from './ProductQuickViewModal';

interface ProductCardProps {
  product: Product;
  displayGender?: 'men' | 'women' | 'unisex';
}

export function ProductCard({ product, displayGender }: ProductCardProps) {
  const { navigate, settings, wishlist, toggleWishlist } = useStore();
  const colors = getUniqueColors(product.variants);
  const [selectedColor, setSelectedColor] = useState(colors[0]?.name || 'Black');
  const [hovered, setHovered] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const activeColor = colors.find((c) => c.name === selectedColor) || colors[0] || { name: 'Black', hex: '#0D0F14' };
  const saved = wishlist.includes(product.id);
  const effectivePrice = getEffectiveProductPrice(product);
  const hasDiscount = effectivePrice < product.base_price;
  const resolvedGender = displayGender || product.gender;

  return (
    <article
      className="group flex flex-col"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#080D1C]">
        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="block w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
          aria-label={`View ${product.name}`}
        >
          <ModelGarmentViewer
            gender={resolvedGender}
            colorHex={activeColor.hex}
            colorName={activeColor.name}
            motif={product.motif_key}
            view={hovered ? 'back' : 'model'}
            fit={product.fit}
            alt={`${product.name} in ${activeColor.name}`}
          />
        </a>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-[#03040A]/70 border border-white/10 transition-colors ${
            saved ? 'text-[#8EC5FF] border-[#1677FF]/60' : 'text-[#E8EDF7] hover:text-white'
          }`}
        >
          <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
        </button>

        {hasDiscount && (
          <span className="absolute top-3 left-3 text-[11px] font-mono tracking-[0.08em] uppercase bg-[#1677FF] text-white px-2 py-0.5 pointer-events-none">
            Offer
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setQuickViewOpen(true);
          }}
          aria-label={`Quick view ${product.name}`}
          className="absolute inset-x-3 bottom-3 h-10 bg-[#03040A]/85 hover:bg-[#1677FF] border border-white/20 text-white text-[10px] font-mono uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 focus:translate-y-0 transition-all duration-300 motion-reduce:transition-none"
        >
          <Eye className="w-3.5 h-3.5" />
          Quick View
        </button>
      </div>

      <div className="pt-4 flex flex-col gap-1.5 flex-1">
        <p className="text-[11px] tracking-[0.08em] uppercase text-[#AAB4C3]">
          {product.collection_name || product.gender} <span aria-hidden="true">·</span> {product.fit}
        </p>

        <a
          href={`/product/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/product/${product.slug}`);
          }}
          className="text-[15px] font-medium text-white hover:text-[#8EC5FF] transition-colors leading-snug line-clamp-1"
        >
          {product.name}
        </a>

        <div className="flex items-center justify-between gap-2 mt-1">
          <div className="flex items-baseline gap-2 font-mono tabular-nums text-[14px]">
            <span className="text-white">{formatMoney(effectivePrice, settings.currency)}</span>
            {hasDiscount && (
              <span className="text-xs text-[#AAB4C3] line-through">
                {formatMoney(product.base_price, settings.currency)}
              </span>
            )}
          </div>

          {/* Interactive color variant swatches */}
          <div className="flex items-center gap-1.5" role="group" aria-label={`Colours for ${product.name}`}>
            {colors.slice(0, 5).map((c) => (
              <button
                key={c.name}
                type="button"
                aria-label={`Select ${c.name} colour for ${product.name}`}
                aria-pressed={c.name === activeColor.name}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedColor(c.name);
                }}
                className={`w-3.5 h-3.5 rounded-full transition-transform ${
                  c.name === activeColor.name
                    ? 'ring-1 ring-offset-2 ring-offset-[#03040A] ring-[#1677FF] scale-110'
                    : 'opacity-75 hover:opacity-100 border border-white/25'
                }`}
                style={{ backgroundColor: c.hex }}
                title={c.name}
              />
            ))}
            {colors.length > 5 && (
              <span className="text-[10px] font-mono text-[#AAB4C3]">+{colors.length - 5}</span>
            )}
          </div>
        </div>
      </div>
      {quickViewOpen && (
        <ProductQuickViewModal
          product={product}
          displayGender={resolvedGender}
          initialColorName={activeColor.name}
          onClose={() => setQuickViewOpen(false)}
        />
      )}
    </article>
  );
}
