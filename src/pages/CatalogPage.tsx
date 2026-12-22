import { useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useStore } from '../lib/store';
import { ProductCard } from '../components/ProductCard';
import { getEffectiveProductPrice, getUniqueColors } from '../shared/utils';

export function CatalogPage({ collectionSlug = '' }: { collectionSlug?: string }) {
  const { products, collections, route, navigate, loading } = useStore();
  const params = new URLSearchParams(route.split('?')[1] || '');
  const initialQuery = params.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc' | 'newest'>('featured');
  const [fitFilter, setFitFilter] = useState('all');
  const [colorFilter, setColorFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const activeCollection = collections.find((c) => c.slug === collectionSlug);

  const allFits = useMemo(() => Array.from(new Set(products.map((p) => p.fit))), [products]);
  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => getUniqueColors(p.variants).forEach((c) => map.set(c.name, c.hex)));
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [products]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (collectionSlug && collectionSlug !== 'all') {
      list = list.filter(
        (p) =>
          p.collection_slug === collectionSlug ||
          (p.collection_slugs && p.collection_slugs.includes(collectionSlug)) ||
          (collectionSlug === 'men' && p.gender === 'men') ||
          (collectionSlug === 'women' && p.gender === 'women') ||
          (collectionSlug === 'unisex' && p.gender === 'unisex'),
      );
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.collection_name || '').toLowerCase().includes(q) ||
          p.fit.toLowerCase().includes(q),
      );
    }
    if (fitFilter !== 'all') list = list.filter((p) => p.fit === fitFilter);
    if (colorFilter !== 'all') {
      list = list.filter((p) => p.variants.some((v) => v.color_name === colorFilter && v.available));
    }
    if (sort === 'price_asc') list.sort((a, b) => getEffectiveProductPrice(a) - getEffectiveProductPrice(b));
    else if (sort === 'price_desc') list.sort((a, b) => getEffectiveProductPrice(b) - getEffectiveProductPrice(a));
    else if (sort === 'newest') list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    else list.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.best_seller) - Number(a.best_seller));
    return list;
  }, [products, collectionSlug, query, fitFilter, colorFilter, sort]);

  return (
    <div className="min-h-screen bg-[#03040A]">
      {/* Collection Banner */}
      <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#080D1C]">
        {activeCollection?.banner_image && (
          <>
            <img
              src={activeCollection.banner_image}
              alt={activeCollection.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[50%_20%] opacity-35"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#03040A] via-[#03040A]/80 to-[#03040A]/40"
            />
          </>
        )}
        <div className="relative z-10 max-w-[1440px] mx-auto px-6 lg:px-10 py-16 lg:py-20">
          <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">
            FELLOW Streetwear Catalog
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight">
            {activeCollection ? activeCollection.name : 'All Products'}
          </h1>
          <p className="text-sm sm:text-base text-[#AAB4C3] max-w-2xl mt-3 leading-relaxed">
            {activeCollection
              ? activeCollection.description
              : 'Every design ships as a unified multi-colour, multi-size garment with independent stock tracking across XS–XXXL.'}
          </p>
        </div>
      </section>

      {/* Collection Tabs & Toolbar */}
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-8">
        <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => navigate('/collections')}
            className={`px-3.5 py-2 text-xs tracking-[0.08em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
              !collectionSlug
                ? 'bg-white text-[#03040A] border-white font-semibold'
                : 'border-white/15 text-[#AAB4C3] hover:text-white hover:border-white/30'
            }`}
          >
            All
          </button>
          {collections.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/collections/${c.slug}`)}
              className={`px-3.5 py-2 text-xs tracking-[0.08em] uppercase border transition-colors whitespace-nowrap shrink-0 ${
                collectionSlug === c.slug
                  ? 'bg-white text-[#03040A] border-white font-semibold'
                  : 'border-white/15 text-[#AAB4C3] hover:text-white hover:border-white/30'
              }`}
            >
              {c.name.replace(' Collection', '')}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6">
          <div className="flex items-center gap-3 flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title or fit..."
              aria-label="Filter products"
              className="w-full max-w-xs bg-[#080D1C] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#AAB4C3]/60 focus:outline-none focus:border-[#1677FF]"
            />
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-2 border border-white/15 px-3.5 py-2.5 text-xs uppercase tracking-[0.1em] text-[#E8EDF7] hover:border-[#1677FF]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-mono tabular-nums text-[#AAB4C3]">
              {filtered.length} product(s)
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              aria-label="Sort products"
              className="bg-[#080D1C] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#1677FF]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {showFilters && (
          <div className="mb-8 p-5 bg-[#080D1C] border border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#AAB4C3] mb-3">Fit</p>
              <div className="flex flex-wrap gap-2">
                {['all', ...allFits].map((fit) => (
                  <button
                    key={fit}
                    type="button"
                    onClick={() => setFitFilter(fit)}
                    className={`px-3 py-1.5 text-xs border transition-colors ${
                      fitFilter === fit
                        ? 'bg-[#1677FF] border-[#1677FF] text-white'
                        : 'border-white/15 text-[#AAB4C3] hover:text-white'
                    }`}
                  >
                    {fit === 'all' ? 'All Fits' : fit}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] text-[#AAB4C3] mb-3">Colour</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setColorFilter('all')}
                  className={`px-3 py-1.5 text-xs border transition-colors ${
                    colorFilter === 'all'
                      ? 'bg-[#1677FF] border-[#1677FF] text-white'
                      : 'border-white/15 text-[#AAB4C3] hover:text-white'
                  }`}
                >
                  All
                </button>
                {allColors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setColorFilter(c.name)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs border transition-colors ${
                      colorFilter === c.name
                        ? 'border-[#1677FF] text-white bg-[#123B8C]/30'
                        : 'border-white/15 text-[#AAB4C3] hover:text-white'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/25"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading && products.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12 pb-20">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-3 animate-pulse">
                <div className="aspect-[3/4] bg-[#080D1C] border border-white/[0.06]" />
                <div className="h-3 w-1/3 bg-[#080D1C]" />
                <div className="h-4 w-3/4 bg-[#080D1C]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-24 text-center border border-white/[0.06] bg-[#05070B]">
            <p className="text-lg text-white font-medium mb-2">No products match your filters</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFitFilter('all');
                setColorFilter('all');
              }}
              className="mt-4 text-xs uppercase tracking-[0.14em] text-[#8EC5FF] hover:text-white border border-[#1677FF]/50 px-5 py-2.5"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12 pb-20">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                displayGender={collectionSlug === 'women' ? 'women' : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
