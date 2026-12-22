import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatMoney, getEffectiveProductPrice } from '../shared/utils';

export function SearchOverlay() {
  const { searchOpen, setSearchOpen, products, settings, navigate } = useStore();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.collection_name || '').toLowerCase().includes(q) ||
          p.fit.toLowerCase().includes(q) ||
          p.gender.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [query, products]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-[#03040A]/92 backdrop-blur-md flex flex-col" role="dialog" aria-modal="true" aria-label="Search store">
      <div className="max-w-4xl w-full mx-auto px-6 pt-10 pb-6">
        <div className="flex items-center gap-4 border-b border-white/20 pb-4">
          <Search className="w-5 h-5 text-[#8EC5FF]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                navigate(`/collections?q=${encodeURIComponent(query.trim())}`);
              }
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            placeholder="Search tees, Tokyo, Kandyan, oversized, cropped..."
            aria-label="Search products"
            className="flex-1 bg-transparent text-xl sm:text-2xl text-white placeholder-[#AAB4C3]/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-2 text-[#AAB4C3] hover:text-white"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="mt-8">
          <p className="text-xs tracking-[0.14em] uppercase text-[#AAB4C3] mb-5">
            {query.trim() ? `Matches (${results.length})` : 'Popular Releases'}
          </p>
          {results.length === 0 ? (
            <p className="text-sm text-[#AAB4C3] py-8">
              No garments matched “{query}”. Try searching for oversized, Japanese, Sri Lankan, or blank.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {results.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => navigate(`/product/${product.slug}`)}
                  className="flex items-center gap-4 p-3 bg-[#080D1C] border border-white/[0.06] hover:border-[#1677FF]/60 text-left transition-colors"
                >
                  <img
                    src={product.main_image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-20 object-cover bg-[#05070B] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-[#8EC5FF] truncate">{product.collection_name}</p>
                    <p className="text-sm font-medium text-white truncate mt-0.5">{product.name}</p>
                    <p className="text-xs font-mono tabular-nums text-[#AAB4C3] mt-1">
                      {formatMoney(getEffectiveProductPrice(product), settings.currency)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
