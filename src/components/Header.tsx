import { useState } from 'react';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { FellowLogo } from './FellowLogo';

const INTERNATIONAL_LINKS = [
  { label: 'All Products', path: '/collections' },
  { label: 'Japanese Collection', path: '/collections/japanese' },
  { label: 'Korean Collection', path: '/collections/korean' },
  { label: 'Chinese Collection', path: '/collections/chinese' },
  { label: 'Anime Collection', path: '/collections/anime' },
  { label: 'Sri Lankan Collection', path: '/collections/srilankan' },
];

export function Header() {
  const {
    route,
    navigate,
    settings,
    cartCount,
    setCartOpen,
    setSearchOpen,
    wishlist,
    user,
  } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [colDropdown, setColDropdown] = useState(false);
  const [promoHidden, setPromoHidden] = useState(false);

  const isActive = (target: string) => {
    const clean = route.split('?')[0];
    if (target === '/') return clean === '/';
    return clean === target || clean.startsWith(`${target}/`);
  };

  const navLinkClass = (target: string) =>
    `relative text-[12px] tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors py-1 ${
      isActive(target) ? 'text-white font-semibold' : 'text-[#AAB4C3] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 w-full">
      {!promoHidden && settings.promoBanner && !route.startsWith('/admin') && (
        <div className="bg-[#080D1C] border-b border-white/[0.06] h-8 px-9 flex items-center justify-center relative text-[11px] tracking-[0.06em] text-[#E8EDF7]/90">
          <span className="hidden sm:inline truncate max-w-[85vw]">{settings.promoBanner}</span>
          <span className="sm:hidden truncate max-w-[82vw]">Free LK delivery over LKR 12k · Code FELLOW10</span>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => setPromoHidden(true)}
            className="absolute right-3 p-1 text-[#AAB4C3] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-[#03040A]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1440px] mx-auto h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-6">
          {/* Brand */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#1677FF]"
            aria-label="FELLOW STREETWEAR Home"
          >
            <FellowLogo />
          </a>

          {/* Primary Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-6" aria-label="Main navigation">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className={navLinkClass('/')}
            >
              Home
            </a>

            <div
              className="relative"
              onMouseEnter={() => setColDropdown(true)}
              onMouseLeave={() => setColDropdown(false)}
            >
              <button
                type="button"
                aria-expanded={colDropdown}
                onClick={() => navigate('/collections')}
                className={`${navLinkClass('/collections')} inline-flex items-center gap-1`}
              >
                Collections
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {colDropdown && (
                <div className="absolute left-0 top-full pt-2 w-56 z-50">
                  <div className="bg-[#080D1C] border border-white/10 py-2 shadow-2xl">
                    {INTERNATIONAL_LINKS.map((item) => (
                      <a
                        key={item.path}
                        href={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          setColDropdown(false);
                          navigate(item.path);
                        }}
                        className="block px-4 py-2.5 text-[12px] tracking-[0.08em] text-[#E8EDF7]/85 hover:text-white hover:bg-[#123B8C]/30 transition-colors"
                      >
                        {item.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <a
              href="/collections/men"
              onClick={(e) => {
                e.preventDefault();
                navigate('/collections/men');
              }}
              className={navLinkClass('/collections/men')}
            >
              Men
            </a>
            <a
              href="/collections/women"
              onClick={(e) => {
                e.preventDefault();
                navigate('/collections/women');
              }}
              className={navLinkClass('/collections/women')}
            >
              Women
            </a>
            <a
              href="/collections/unisex"
              onClick={(e) => {
                e.preventDefault();
                navigate('/collections/unisex');
              }}
              className={navLinkClass('/collections/unisex')}
            >
              Unisex
            </a>
            <a
              href="/customize"
              onClick={(e) => {
                e.preventDefault();
                navigate('/customize');
              }}
              className={`${navLinkClass('/customize')} ${
                isActive('/customize') ? 'text-[#8EC5FF]' : 'text-[#8EC5FF]/90 hover:text-white'
              }`}
            >
              Customize
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate('/about');
              }}
              className={navLinkClass('/about')}
            >
              About
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className={navLinkClass('/contact')}
            >
              Contact
            </a>
            <a
              href="/faq"
              onClick={(e) => {
                e.preventDefault();
                navigate('/faq');
              }}
              className={navLinkClass('/faq')}
            >
              FAQ
            </a>
          </nav>

          {/* Compact Desktop / Utility Icons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="w-10 h-10 flex items-center justify-center text-[#E8EDF7] hover:text-[#8EC5FF] transition-colors"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label={user ? `Account (${user.name})` : 'Sign in or account'}
              className="w-10 h-10 flex items-center justify-center text-[#E8EDF7] hover:text-[#8EC5FF] transition-colors"
            >
              <User className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/account?tab=wishlist')}
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative hidden sm:flex w-10 h-10 items-center justify-center text-[#E8EDF7] hover:text-[#8EC5FF] transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 text-[10px] font-mono text-[#8EC5FF] font-semibold">
                  {wishlist.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative w-10 h-10 flex items-center justify-center text-[#E8EDF7] hover:text-[#8EC5FF] transition-colors"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1 text-[10px] font-mono font-semibold text-white bg-[#1677FF] min-w-[16px] h-4 px-1 flex items-center justify-center rounded-sm tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="xl:hidden w-10 h-10 flex items-center justify-center text-[#E8EDF7] hover:text-white"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden fixed inset-x-0 top-16 bottom-0 z-50 bg-[#03040A]/98 overflow-y-auto border-t border-white/10">
          <nav className="max-w-lg mx-auto px-6 py-8 flex flex-col gap-1" aria-label="Mobile navigation">
            {[
              { label: 'Home', path: '/' },
              { label: 'All Products', path: '/collections' },
              { label: "Men's Collection", path: '/collections/men' },
              { label: "Women's Collection", path: '/collections/women' },
              { label: 'Unisex Collection', path: '/collections/unisex' },
              { label: '3D Garment Customizer', path: '/customize' },
              { label: 'Japanese Collection', path: '/collections/japanese' },
              { label: 'Korean Collection', path: '/collections/korean' },
              { label: 'Chinese Collection', path: '/collections/chinese' },
              { label: 'Anime Collection', path: '/collections/anime' },
              { label: 'Sri Lankan Collection', path: '/collections/srilankan' },
              { label: 'Track Order', path: '/track' },
              { label: 'Wishlist', path: '/account?tab=wishlist' },
              { label: 'About Us', path: '/about' },
              { label: 'Contact', path: '/contact' },
              { label: 'FAQ', path: '/faq' },
              { label: 'Admin Dashboard', path: '/admin' },
            ].map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  setMobileOpen(false);
                  navigate(item.path);
                }}
                className="py-3.5 border-b border-white/[0.06] text-[15px] tracking-[0.06em] text-[#E8EDF7] hover:text-[#8EC5FF] flex items-center justify-between"
              >
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
