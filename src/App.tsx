import { StoreProvider, useStore } from './lib/store';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { SearchOverlay } from './components/SearchOverlay';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CustomizePage } from './pages/CustomizePage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { AboutPage, ContactPage, FaqPage, PolicyPage } from './pages/InfoPages';
import { AdminPage } from './pages/AdminPage';

function AppRouter() {
  const { route } = useStore();
  const cleanPath = route.split('?')[0].replace(/\/+$/, '') || '/';

  if (cleanPath === '/admin') {
    return <AdminPage />;
  }

  if (cleanPath === '/customize') {
    return (
      <div className="min-h-[100dvh] bg-[#03040A] text-[#E8EDF7]">
        <CustomizePage />
        <CartDrawer />
        <SearchOverlay />
      </div>
    );
  }

  let page = <HomePage />;
  if (cleanPath === '/collections' || cleanPath === '/shop' || cleanPath === '/search') {
    page = <CatalogPage />;
  } else if (cleanPath.startsWith('/collections/')) {
    page = <CatalogPage collectionSlug={cleanPath.replace('/collections/', '')} />;
  } else if (cleanPath.startsWith('/product/')) {
    page = <ProductDetailPage slug={cleanPath.replace('/product/', '')} />;
  } else if (cleanPath === '/checkout' || cleanPath === '/cart') {
    page = <CheckoutPage />;
  } else if (cleanPath === '/account' || cleanPath === '/wishlist') {
    page = <AccountPage />;
  } else if (cleanPath === '/track') {
    page = <AccountPage trackMode />;
  } else if (cleanPath === '/about') {
    page = <AboutPage />;
  } else if (cleanPath === '/contact') {
    page = <ContactPage />;
  } else if (cleanPath === '/faq') {
    page = <FaqPage />;
  } else if (
    ['/privacy', '/terms', '/shipping', '/returns', '/custom-printing'].includes(cleanPath)
  ) {
    page = <PolicyPage type={cleanPath.slice(1)} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#03040A] text-[#E8EDF7]">
      <Header />
      <main className="flex-1">{page}</main>
      <Footer />
      <CartDrawer />
      <SearchOverlay />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
