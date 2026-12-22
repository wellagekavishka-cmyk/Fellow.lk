import { useStore } from '../lib/store';
import { FellowLogo } from './FellowLogo';

export function Footer() {
  const { navigate, settings } = useStore();

  const link = (label: string, path: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        navigate(path);
      }}
      className="text-sm text-[#AAB4C3] hover:text-white transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="bg-[#05070B] border-t border-white/[0.08] pt-16 pb-10 px-6 lg:px-10 mt-auto">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 pb-14 border-b border-white/[0.08]">
          <div className="space-y-4">
            <FellowLogo variant="stacked" compact className="items-start text-left" />
            <p className="text-sm leading-relaxed text-[#AAB4C3] max-w-xs">
              {settings.tagline} Crafted in heavyweight combed cotton for everyday structure and global street culture.
            </p>
            <p className="text-xs font-mono text-[#8EC5FF]">
              WhatsApp: {settings.whatsappNumber}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-xs tracking-[0.16em] uppercase font-semibold text-white mb-1">
              Collections
            </h3>
            {link('All Products', '/collections')}
            {link("Men's Collection", '/collections/men')}
            {link("Women's Collection", '/collections/women')}
            {link('Unisex Collection', '/collections/unisex')}
            {link('Japanese Collection', '/collections/japanese')}
            {link('Korean Collection', '/collections/korean')}
            {link('Chinese Collection', '/collections/chinese')}
            {link('Anime Collection', '/collections/anime')}
            {link('Sri Lankan Collection', '/collections/srilankan')}
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-xs tracking-[0.16em] uppercase font-semibold text-white mb-1">
              Experience
            </h3>
            {link('3D Garment Customizer', '/customize')}
            {link('Track Your Order', '/track')}
            {link('Customer Account', '/account')}
            {link('About FELLOW', '/about')}
            {link('Contact Studio', '/contact')}
            {link('FAQ', '/faq')}
            {link('Admin Dashboard', '/admin')}
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-xs tracking-[0.16em] uppercase font-semibold text-white mb-1">
              Policies & Support
            </h3>
            {link('Shipping Policy', '/shipping')}
            {link('Returns Policy', '/returns')}
            {link('Custom Printing Policy', '/custom-printing')}
            {link('Privacy Policy', '/privacy')}
            {link('Terms & Conditions', '/terms')}
            <a
              href={settings.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center justify-center border border-[#1677FF]/60 text-[#8EC5FF] hover:bg-[#1677FF] hover:text-white text-xs tracking-[0.14em] uppercase px-4 py-2.5 transition-colors w-fit"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#AAB4C3]/80">
          <span>© {new Date().getFullYear()} {settings.storeName}. All rights reserved.</span>
          <div className="flex items-center gap-6">
            <a href={settings.socialInstagram} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
              Instagram
            </a>
            <a href={settings.socialTikTok} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
              TikTok
            </a>
            <a href={settings.socialYoutube} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">
              YouTube
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
