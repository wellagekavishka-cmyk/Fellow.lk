import { ArrowDown, ArrowRight, Box } from 'lucide-react';
import { useStore } from '../lib/store';
import { GalaxyCanvas } from '../components/GalaxyCanvas';
import { MotionReveal } from '../components/MotionReveal';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const { settings, collections, products, navigate } = useStore();

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);
  const displayFeatured = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 4);

  return (
    <div className="bg-[#03040A] text-[#E8EDF7]">
      {/* 1. CINEMATIC GALAXY BLUE HERO */}
      <section className="relative min-h-[86vh] w-full flex items-center overflow-hidden bg-[#03040A]">
        {/* Background Media (Real Video when configured, else Editorial Campaign Photography) */}
        {settings.heroVideoUrl ? (
          <video
            src={settings.heroVideoUrl}
            poster={settings.heroVideoPoster || settings.heroImage}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
        ) : (
          <img
            src={settings.heroImage}
            alt="FELLOW Streetwear models wearing heavyweight tees in deep space galaxy studio"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-[72%_20%] sm:object-right-top animate-ken-burns"
          />
        )}

        {/* Measured cinematic contrast scrims */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#03040A] via-[#03040A]/82 sm:via-[#03040A]/76 to-[#03040A]/35 sm:to-[#03040A]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#03040A] via-[#03040A]/35 sm:via-transparent to-[#03040A]/50"
        />

        {/* Animated Galaxy Blue particle field & orbital arc */}
        <GalaxyCanvas className="absolute inset-0 w-full h-full opacity-80" density={70} />

        {/* Hero Copy */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-24 lg:py-32">
          <div className="max-w-2xl">
            <p className="animate-fellow-logo font-display text-xs sm:text-sm font-semibold uppercase text-[#8EC5FF] mb-6">
              {settings.heroSubtitle}
            </p>
            <h1 className="animate-fellow-up font-display font-bold text-white leading-[0.98] tracking-[-0.03em] text-[clamp(2.45rem,6.5vw,5.4rem)]">
              {settings.heroTitle}
            </h1>
            <p
              className="animate-fellow-up mt-6 text-base sm:text-lg text-[#E8EDF7]/85 max-w-lg leading-relaxed"
              style={{ animationDelay: '0.12s' }}
            >
              {settings.heroDescription}
            </p>
            <div
              className="animate-fellow-up mt-10 flex flex-wrap items-center gap-4"
              style={{ animationDelay: '0.22s' }}
            >
              <button
                type="button"
                onClick={() => navigate('/collections')}
                className="bg-white text-[#03040A] hover:bg-[#E8EDF7] text-xs font-bold tracking-[0.16em] uppercase px-8 py-4 transition-colors whitespace-nowrap shrink-0"
              >
                Shop Now
              </button>
              <button
                type="button"
                onClick={() => navigate('/customize')}
                className="border border-white/30 bg-[#05070B]/40 hover:border-[#1677FF] hover:text-[#8EC5FF] text-white text-xs font-semibold tracking-[0.16em] uppercase px-8 py-4 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2"
              >
                <Box className="w-4 h-4" />
                Explore 3D Studio
              </button>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <a
          href="#collections"
          aria-label="Scroll to collections"
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#AAB4C3] hover:text-white transition-colors"
        >
          <span>Scroll</span>
          <ArrowDown className="w-4 h-4 animate-scroll-hint" />
        </a>
      </section>

      {/* 2. FEATURED DROPS */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-24">
        <MotionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-white/[0.08] mb-12">
            <div>
              <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">
                Current Release
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                Featured Silhouettes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/collections')}
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase text-[#E8EDF7] hover:text-[#8EC5FF] transition-colors whitespace-nowrap shrink-0"
            >
              View All Products
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </MotionReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {displayFeatured.map((product, idx) => (
            <MotionReveal key={product.id} delayMs={idx * 70}>
              <ProductCard product={product} />
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 3. INTERNATIONAL COLLECTIONS */}
      <section id="collections" className="bg-[#05070B] border-y border-white/[0.07] py-24">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
          <MotionReveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">
                  Global Street Culture
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  Curated Collections
                </h2>
              </div>
              <p className="text-sm text-[#AAB4C3] max-w-md">
                From Tokyo ink brushwork and Seoul minimalism to luxury Colombo heritage crests.
              </p>
            </div>
          </MotionReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {collections.slice(0, 8).map((col, idx) => (
              <MotionReveal key={col.id} delayMs={(idx % 4) * 65}>
                <a
                  href={`/collections/${col.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/collections/${col.slug}`);
                  }}
                  className="group relative aspect-[4/5] overflow-hidden bg-[#080D1C] border border-white/[0.06] flex items-end"
                >
                  <img
                    src={col.banner_image}
                    alt={col.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#03040A]/92 via-[#03040A]/35 to-transparent"
                  />
                  <div className="relative z-10 p-6 w-full">
                    <p className="text-[11px] font-mono text-[#8EC5FF] mb-1">
                      {col.product_count ?? 0} piece(s)
                    </p>
                    <h3 className="font-display text-xl font-semibold text-white group-hover:text-[#8EC5FF] transition-colors">
                      {col.name}
                    </h3>
                    <p className="text-xs text-[#AAB4C3] mt-1.5 line-clamp-2">
                      {col.description}
                    </p>
                  </div>
                </a>
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. 3D CUSTOMIZER & CRAFTSMANSHIP SPLIT */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-stretch">
          <MotionReveal className="flex flex-col justify-center space-y-6">
            <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF]">
              Dual Front &amp; Back 3D Studio
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-tight leading-[1.06]">
              Design Your Own Heavyweight Piece.
            </h2>
            <p className="text-base text-[#AAB4C3] leading-relaxed max-w-xl">
              Inspect realistic front and back 3D garments side by side or orbit freely in 360 degrees. Switch between Men&apos;s and Women&apos;s silhouettes, preview twelve signature jersey shades, upload your own artwork across front, back, back neck, and sleeves, and send production-ready print files straight with your order.
            </p>
            <div className="grid grid-cols-3 gap-6 py-6 border-y border-white/[0.08] max-w-md">
              <div>
                <p className="font-mono text-lg text-white tabular-nums">280 GSM</p>
                <p className="text-xs text-[#AAB4C3] mt-0.5">Combed Cotton</p>
              </div>
              <div>
                <p className="font-mono text-lg text-white tabular-nums">13 Zones</p>
                <p className="text-xs text-[#AAB4C3] mt-0.5">Printable Areas</p>
              </div>
              <div>
                <p className="font-mono text-lg text-white tabular-nums">12 Shades</p>
                <p className="text-xs text-[#AAB4C3] mt-0.5">Dual 3D Studio</p>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/customize')}
                className="bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-semibold tracking-[0.16em] uppercase px-8 py-4 transition-colors"
              >
                Launch 3D Customizer
              </button>
            </div>
          </MotionReveal>

          <MotionReveal delayMs={110} className="relative min-h-[380px] overflow-hidden bg-[#080D1C] border border-white/[0.08]">
            {settings.campaignVideoUrl ? (
              <video
                src={settings.campaignVideoUrl}
                poster={settings.campaignVideoPoster}
                autoPlay
                muted
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={settings.campaignVideoPoster || '/src/assets/images/fabric_craft_macro_dark_1797842943979.jpg'}
                alt="FELLOW heavyweight 280 GSM cotton tees on dark basalt slate"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-1000 ease-out hover:scale-105"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#03040A]/65 via-transparent to-transparent"
            />
          </MotionReveal>
        </div>
      </section>
    </div>
  );
}
