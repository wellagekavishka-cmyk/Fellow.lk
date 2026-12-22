import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CartItem,
  Collection,
  Product,
  StoreSettings,
  User,
} from '../shared/types';
import { apiRequest, setAuthToken } from './api';
import { OFFICIAL_WHATSAPP_NUMBER, OFFICIAL_WHATSAPP_URL } from '../shared/utils';
import { DEFAULT_PRICING_CONFIG, PRINT_AREA_SPECS } from '../shared/pricing';

const CART_STORAGE_KEY = 'fellow_streetwear_cart_v1';
const WISHLIST_STORAGE_KEY = 'fellow_streetwear_wishlist_v1';

const FALLBACK_SETTINGS: StoreSettings = {
  storeName: 'FELLOW STREETWEAR',
  tagline: 'Premium Streetwear. Modern Designs. Global Style.',
  currency: 'LKR',
  whatsappNumber: OFFICIAL_WHATSAPP_NUMBER,
  whatsappUrl: OFFICIAL_WHATSAPP_URL,
  contactEmail: 'hello@fellowstreetwear.com',
  contactLocation: 'Colombo 07, Sri Lanka · Worldwide Dispatch',
  shippingFee: 450,
  freeShippingThreshold: 12000,
  storeAvailable: true,
  promoBanner: 'Complimentary islandwide delivery on orders over LKR 12,000 · Use code FELLOW10',
  heroTitle: 'WEAR YOUR ATTITUDE.',
  heroSubtitle: 'FELLOW STREETWEAR',
  heroDescription: 'Premium Streetwear. Modern Designs. Global Style.',
  heroImage: '/src/assets/images/hero_fellow_galaxy_1797778301294.jpg',
  heroVideoUrl: '',
  heroVideoPoster: '/src/assets/images/hero_fellow_galaxy_1797778301294.jpg',
  campaignVideoUrl: '',
  campaignVideoPoster: '/src/assets/images/product_flatlay_studio_1797778301934.jpg',
  brandStory:
    'Engineered in Colombo with an international eye, FELLOW pairs 280 GSM combed organic cotton, thick ribbed collars, and deep galaxy blue visual restraint with cultural artwork rooted in Tokyo, Seoul, Beijing, and Sri Lanka.',
  socialInstagram: 'https://instagram.com/fellowstreetwear',
  socialTikTok: 'https://tiktok.com/@fellowstreetwear',
  socialYoutube: 'https://youtube.com/@fellowstreetwear',
  customizerPrice: 6800,
  customizerEnabled: true,
  customizerColors: [
    { name: 'Black', hex: '#0D0F14' },
    { name: 'White', hex: '#F3F5F8' },
    { name: 'Navy Blue', hex: '#10203F' },
    { name: 'Galaxy Blue', hex: '#123B8C' },
    { name: 'Grey', hex: '#4B5563' },
    { name: 'Beige', hex: '#CBBBA0' },
    { name: 'Red', hex: '#8B1E2D' },
  ],
  printAreas: PRINT_AREA_SPECS.map(({ id, label, side }) => ({ id, label, side })),
  pricingConfig: DEFAULT_PRICING_CONFIG,
  aiEditingEnabled: false,
  aiDefaultStyle: 'natural',
};

interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  route: string;
  navigate: (path: string) => void;
  loading: boolean;
  settings: StoreSettings;
  collections: Collection[];
  products: Product[];
  adminExists: boolean;
  refreshStore: () => Promise<void>;
  user: User | null;
  setSession: (user: User | null, token?: string | null) => void;
  logout: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'key'>) => void;
  updateCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  customizeSeedProduct: Product | null;
  setCustomizeSeedProduct: (product: Product | null) => void;
  toasts: Toast[];
  notify: (message: string, tone?: Toast['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<StoreSettings>(FALLBACK_SETTINGS);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [adminExists, setAdminExists] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [customizeSeedProduct, setCustomizeSeedProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const notify = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextPath);
    setCartOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors on huge dataURL custom previews
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const refreshStore = useCallback(async () => {
    try {
      const data = await apiRequest<{
        settings: StoreSettings;
        collections: Collection[];
        products: Product[];
        adminExists: boolean;
      }>('/api/store/bootstrap');
      setSettings(data.settings);
      setCollections(data.collections);
      setProducts(data.products);
      setAdminExists(data.adminExists);
    } catch (err) {
      console.error('Failed to load store data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  const setSession = useCallback(async (nextUser: User | null, token?: string | null) => {
    if (token !== undefined) setAuthToken(token);
    setUser(nextUser);
    if (nextUser) {
      try {
        const res = await apiRequest<{ productIds: string[] }>('/api/account/wishlist');
        setWishlist(res.productIds);
      } catch {
        // ignore
      }
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    notify('Signed out.', 'info');
  }, [notify]);

  const addToCart = useCallback(
    (item: Omit<CartItem, 'key'>) => {
      const key = item.customization
        ? `${item.productId}-${item.colorName}-${item.size}-custom-${Date.now()}`
        : `${item.productId}-${item.variantId || item.colorName}-${item.size}`;
      setCart((prev) => {
        const existingIdx = prev.findIndex((x) => x.key === key && !x.customization);
        if (existingIdx >= 0) {
          const next = [...prev];
          const existing = next[existingIdx];
          const nextQty = Math.min(existing.maxStock || 50, existing.quantity + item.quantity);
          next[existingIdx] = { ...existing, quantity: nextQty };
          return next;
        }
        return [...prev, { ...item, key }];
      });
      setCartOpen(true);
      notify(`Added ${item.name} (${item.colorName} / ${item.size}) to bag.`, 'success');
    },
    [notify],
  );

  const updateCartQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.key === key
          ? { ...item, quantity: Math.min(item.maxStock || 50, Math.max(1, quantity)) }
          : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      setWishlist((prev) =>
        prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
      );
      if (user) {
        try {
          await apiRequest('/api/account/wishlist/toggle', {
            method: 'POST',
            body: JSON.stringify({ productId }),
          });
        } catch {
          // revert silently handled by refresh later
        }
      }
      notify('Wishlist updated.', 'info');
    },
    [user, notify],
  );

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        loading,
        settings,
        collections,
        products,
        adminExists,
        refreshStore,
        user,
        setSession,
        logout,
        cart,
        cartCount,
        cartSubtotal,
        cartOpen,
        setCartOpen,
        searchOpen,
        setSearchOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        customizeSeedProduct,
        setCustomizeSeedProduct,
        toasts,
        notify,
      }}
    >
      {children}
      {/* Subtle Toast Stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto px-4 py-3 text-sm font-medium rounded-sm border shadow-2xl transition-all ${
              toast.tone === 'error'
                ? 'bg-[#1D0D12] border-red-500/40 text-red-200'
                : toast.tone === 'success'
                  ? 'bg-[#0B1220] border-[#1677FF]/50 text-[#E8EDF7]'
                  : 'bg-[#0B1220] border-white/15 text-[#E8EDF7]'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
