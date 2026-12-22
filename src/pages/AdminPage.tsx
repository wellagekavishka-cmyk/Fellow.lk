import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Box,
  Download,
  ExternalLink,
  FolderKanban,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Percent,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { apiRequest, getAuthToken } from '../lib/api';
import { formatMoney } from '../shared/utils';
import {
  ORDER_STATUSES,
  type AdminOverviewStats,
  type Collection,
  type DiscountCode,
  type Order,
  type OrderStatus,
  type Product,
  type SavedDesign,
  type StoreSettings,
  type User,
} from '../shared/types';
import { FellowLogo } from '../components/FellowLogo';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminPricingTab } from '../components/admin/AdminPricingTab';
import { AdminCustomOrdersTab } from '../components/admin/AdminCustomOrdersTab';

type AdminTab =
  | 'overview'
  | 'products'
  | 'collections'
  | 'customizer'
  | 'pricing'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'homepage'
  | 'discounts'
  | 'reports'
  | 'settings';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'collections', label: 'Collections', icon: FolderKanban },
  { id: 'inventory', label: 'Inventory', icon: Warehouse },
  { id: 'customizer', label: 'Custom Orders', icon: Box },
  { id: 'pricing', label: 'Pricing', icon: SlidersHorizontal },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'homepage', label: 'Homepage', icon: Home },
  { id: 'discounts', label: 'Discounts', icon: Percent },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminPage() {
  const { user, setSession, logout, adminExists, refreshStore, navigate, notify } = useStore();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);

  // Auth Setup / Login
  const [setupName, setSetupName] = useState('Studio Admin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [hasAdmin, setHasAdmin] = useState(adminExists);

  // Admin datasets
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [customers, setCustomers] = useState<Array<Record<string, unknown>>>([]);
  const [inventoryData, setInventoryData] = useState<{
    variants: Array<Record<string, unknown>>;
    movements: Array<Record<string, unknown>>;
  }>({ variants: [], movements: [] });
  const [customDesigns, setCustomDesigns] = useState<SavedDesign[]>([]);
  const [discounts, setDiscounts] = useState<DiscountCode[]>([]);
  const [adminSettings, setAdminSettings] = useState<StoreSettings | null>(null);
  const [reports, setReports] = useState<{
    summary: Record<string, number>;
    bestSellers: Array<{ name: string; units: number; revenue: number }>;
    collectionPerformance: Array<Record<string, unknown>>;
  } | null>(null);

  // New Collection form
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  // New Discount form
  const [discCode, setDiscCode] = useState('');
  const [discType, setDiscType] = useState<'percentage' | 'fixed'>('percentage');
  const [discVal, setDiscVal] = useState('10');
  const [discMin, setDiscMin] = useState('0');

  // Password Change
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // Read-only AI status from backend (no secrets exposed)
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    enabled: boolean;
    model: string;
    defaultStyle: string;
    message?: string;
  } | null>(null);

  useEffect(() => {
    apiRequest<{ adminExists: boolean }>('/api/auth/setup-status')
      .then((r) => setHasAdmin(r.adminExists))
      .catch(() => {});
    apiRequest<{
      configured: boolean;
      enabled: boolean;
      model: string;
      defaultStyle: string;
      message?: string;
    }>('/api/ai/status')
      .then((r) => setAiStatus(r))
      .catch(() => {});
  }, []);

  const isAdminUser = user && (user.role === 'admin' || user.role === 'staff');

  const loadAllAdmin = useCallback(async () => {
    if (!isAdminUser) return;
    try {
      const [ov, pr, co, or, cu, inv, cd, ds, st, rp] = await Promise.all([
        apiRequest<{ stats: AdminOverviewStats }>('/api/admin/overview'),
        apiRequest<{ products: Product[] }>('/api/admin/products'),
        apiRequest<{ collections: Collection[] }>('/api/admin/collections'),
        apiRequest<{ orders: Order[] }>('/api/admin/orders'),
        apiRequest<{ customers: Array<Record<string, unknown>> }>('/api/admin/customers'),
        apiRequest<{ variants: Array<Record<string, unknown>>; movements: Array<Record<string, unknown>> }>(
          '/api/admin/inventory',
        ),
        apiRequest<{ designs: SavedDesign[] }>('/api/admin/custom-designs'),
        apiRequest<{ discounts: DiscountCode[] }>('/api/admin/discounts'),
        apiRequest<{ settings: StoreSettings }>('/api/admin/settings'),
        apiRequest<{
          summary: Record<string, number>;
          bestSellers: Array<{ name: string; units: number; revenue: number }>;
          collectionPerformance: Array<Record<string, unknown>>;
        }>('/api/admin/reports'),
      ]);
      setStats(ov.stats);
      setProducts(pr.products);
      setCollections(co.collections);
      setOrders(or.orders);
      setCustomers(cu.customers);
      setInventoryData(inv);
      setCustomDesigns(cd.designs);
      setDiscounts(ds.discounts);
      setAdminSettings(st.settings);
      setReports(rp);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    }
  }, [isAdminUser, notify]);

  useEffect(() => {
    if (isAdminUser) void loadAllAdmin();
  }, [isAdminUser, loadAllAdmin]);

  const handleFirstAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest<{ user: User; token: string }>('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({ name: setupName, email: authEmail, password: authPassword }),
      });
      await setSession(res.user, res.token);
      setHasAdmin(true);
      await refreshStore();
      notify('Admin account initialized.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest<{ user: User; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });
      if (res.user.role !== 'admin' && res.user.role !== 'staff') {
        setAuthError('This account does not have administrator permissions.');
        return;
      }
      await setSession(res.user, res.token);
      notify('Signed in to FELLOW Admin.', 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await loadAllAdmin();
      await refreshStore();
      notify(`Order updated to ${status}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminSettings) return;
    try {
      const res = await apiRequest<{ settings: StoreSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(adminSettings),
      });
      setAdminSettings(res.settings);
      await refreshStore();
      notify('Store settings published live.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const handleDownloadCsv = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/reports/csv', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      notify('Could not export CSV.', 'error');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fellow-streetwear-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('CSV exported.', 'success');
  };

  // Auth Gate Screen (First-run claim OR Admin Sign-In)
  if (!isAdminUser) {
    return (
      <div className="min-h-screen bg-[#03040A] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-[#080D1C] border border-white/15 p-8 space-y-6">
          <div className="flex justify-center pb-2">
            <FellowLogo variant="stacked" compact />
          </div>
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF]">
              {hasAdmin ? 'Admin Portal' : 'One-Time First Admin Setup'}
            </p>
            <h1 className="font-display text-2xl font-semibold text-white mt-1">
              {hasAdmin ? 'Sign In to Dashboard' : 'Claim Administrator Access'}
            </h1>
            <p className="text-xs text-[#AAB4C3] mt-2 leading-relaxed">
              {hasAdmin
                ? 'Authorized FELLOW staff only. Sessions are verified on the server.'
                : 'No administrator account exists yet. Create your secured first admin login now; this setup locks automatically once claimed.'}
            </p>
          </div>

          <form onSubmit={hasAdmin ? handleAdminLogin : handleFirstAdminSetup} className="space-y-4">
            {!hasAdmin && (
              <div>
                <label htmlFor="adm-name" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1">
                  Admin Name
                </label>
                <input
                  id="adm-name"
                  required
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
                />
              </div>
            )}
            <div>
              <label htmlFor="adm-email" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1">
                Email Address
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1">
                Password (8+ characters)
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={8}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full py-3.5 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold uppercase tracking-[0.16em]"
            >
              {hasAdmin ? 'Sign In' : 'Create Admin Account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-[#AAB4C3] hover:text-white"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const currency = adminSettings?.currency || 'LKR';
  const filteredOrders = orders.filter((o) => {
    const matchStatus = orderFilter === 'all' || o.status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      o.order_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  return (
    <div className="min-h-screen bg-[#03040A] text-[#E8EDF7] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 bg-[#05070B] border-r border-white/[0.08] p-5 sticky top-0 h-screen">
        <div className="pb-6 mb-4 border-b border-white/[0.08]">
          <FellowLogo compact />
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8EC5FF] mt-2">
            Business Admin
          </p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Admin navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${
                tab === id
                  ? 'bg-[#123B8C]/40 text-white border border-[#1677FF]/40'
                  : 'text-[#AAB4C3] hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
        </nav>
        <div className="pt-4 mt-4 border-t border-white/[0.08] space-y-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-2 text-xs text-[#AAB4C3] hover:text-white text-left"
          >
            View Live Storefront
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 py-2 text-xs text-red-300 hover:text-red-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar (iPhone Safari Friendly) */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#05070B] border-b border-white/10 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle admin menu"
            onClick={() => setMobileMenu((v) => !v)}
            className="p-2 text-white"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
            {NAV_ITEMS.find((n) => n.id === tab)?.label}
          </span>
        </div>
        <button type="button" onClick={() => navigate('/')} className="text-xs text-[#8EC5FF]">
          Store
        </button>
      </div>

      {mobileMenu && (
        <div className="lg:hidden bg-[#05070B] border-b border-white/15 px-4 py-3 grid grid-cols-2 gap-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setMobileMenu(false);
              }}
              className={`flex items-center gap-2 px-3 py-2.5 text-xs ${
                tab === id ? 'bg-[#1677FF] text-white' : 'text-[#AAB4C3] bg-[#080D1C]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Main Admin Workspace */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 min-w-0">
        <div className="max-w-[1280px] mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                {NAV_ITEMS.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-xs text-[#AAB4C3] mt-1">Signed in as {user.email}</p>
            </div>
            <button
              type="button"
              onClick={loadAllAdmin}
              className="px-4 py-2 border border-white/15 hover:border-[#1677FF] text-xs uppercase tracking-[0.12em] text-white w-fit"
            >
              Refresh Data
            </button>
          </div>

          {/* 1. OVERVIEW */}
          {tab === 'overview' && stats && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {[
                  { label: 'Confirmed Sales', value: formatMoney(stats.confirmedSales, currency), accent: true },
                  { label: 'Pending Enquiries', value: formatMoney(stats.pendingEnquiryValue, currency) },
                  { label: 'Total Orders', value: stats.totalOrders },
                  { label: "Today's Orders", value: stats.todayOrders },
                  { label: 'Pending Orders', value: stats.pendingOrders },
                  { label: 'Confirmed Orders', value: stats.confirmedOrders },
                  { label: 'In Processing', value: stats.processingOrders },
                  { label: 'Delivered Orders', value: stats.deliveredOrders },
                  { label: 'Low Stock Variants', value: stats.lowStockVariants },
                  { label: 'Total Customers', value: stats.totalCustomers },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className={`p-5 border bg-[#05070B] ${
                      kpi.accent ? 'border-[#1677FF]/60' : 'border-white/[0.08]'
                    }`}
                  >
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#AAB4C3]">{kpi.label}</p>
                    <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums mt-2">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <h2 className="font-display text-lg font-semibold text-white mb-4">Recent Orders</h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#AAB4C3] py-8 border border-white/[0.06] bg-[#05070B] text-center">
                    No customer orders recorded yet. Complete a test checkout on the storefront to see live persistence.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-white/10 bg-[#05070B]">
                    <table className="w-full text-left text-sm min-w-[640px]">
                      <thead className="bg-[#080D1C] border-b border-white/10 text-[11px] uppercase tracking-[0.1em] text-[#AAB4C3]">
                        <tr>
                          <th className="py-3 px-4">Order ID</th>
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Total</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {orders.slice(0, 6).map((o) => (
                          <tr key={o.id}>
                            <td className="py-3 px-4 font-mono text-white">{o.order_code}</td>
                            <td className="py-3 px-4 text-[#E8EDF7]">{o.customer_name}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-white">{formatMoney(o.total, o.currency)}</td>
                            <td className="py-3 px-4 text-xs text-[#8EC5FF]">{o.status}</td>
                            <td className="py-3 px-4 text-xs text-[#AAB4C3]">{new Date(o.created_at).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. PRODUCTS */}
          {tab === 'products' && (
            <AdminProductsTab
              products={products}
              collections={collections}
              currency={currency}
              onRefresh={async () => {
                await loadAllAdmin();
                await refreshStore();
              }}
              notify={notify}
            />
          )}

          {/* 3. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order ID, name, or phone..."
                  className="flex-1 max-w-sm bg-[#080D1C] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="bg-[#080D1C] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="all">All Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="text-sm text-[#AAB4C3] py-10 border border-white/[0.06] bg-[#05070B] text-center">
                  No orders match this filter.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((o) => (
                    <div key={o.id} className="bg-[#05070B] border border-white/10 p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <p className="font-mono text-base text-white font-semibold">{o.order_code}</p>
                            <span className={`text-[10px] font-mono uppercase tracking-[0.1em] px-2 py-0.5 border ${
                              o.payment_status === 'Confirmed'
                                ? 'border-[#1677FF]/50 text-[#8EC5FF] bg-[#123B8C]/25'
                                : 'border-white/15 text-[#AAB4C3]'
                            }`}>
                              {o.payment_status}
                            </span>
                          </div>
                          <p className="text-xs text-[#AAB4C3] mt-0.5">
                            {o.customer_name} · {o.customer_phone} · {o.customer_email}
                          </p>
                          <p className="text-xs text-[#AAB4C3]/80 mt-0.5">
                            {o.address_line}, {o.city}{o.postal_code ? ` ${o.postal_code}` : ''}, {o.country}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            value={o.status}
                            aria-label={`Update status for ${o.order_code}`}
                            onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                            className="bg-[#080D1C] border border-[#1677FF]/50 px-3 py-2 text-xs text-white"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                          <span className="font-mono text-sm font-semibold text-white">
                            {formatMoney(o.total, o.currency)}
                          </span>
                        </div>
                      </div>
                      <div className="text-xs text-[#AAB4C3] space-y-1 border-t border-white/[0.06] pt-3">
                        {o.items.map((item) => (
                          <p key={item.id}>
                            <strong className="text-white">{item.quantity}×</strong> {item.product_name} ({item.color_name} / {item.size}) · {formatMoney(item.line_total, o.currency)}
                            {item.customization ? ` — Custom: ${item.customization.summary}` : ''}
                          </p>
                        ))}
                        {o.notes && (
                          <p className="pt-1 text-[#8EC5FF]/90">
                            Note: {o.notes}
                          </p>
                        )}
                      </div>
                      {o.whatsapp_url && (
                        <a
                          href={o.whatsapp_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-[#8EC5FF] hover:text-white"
                        >
                          Open WhatsApp Thread <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. COLLECTIONS */}
          {tab === 'collections' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/collections', {
                    method: 'POST',
                    body: JSON.stringify({ name: colName, description: colDesc }),
                  });
                  setColName('');
                  setColDesc('');
                  await loadAllAdmin();
                  await refreshStore();
                  notify('Collection created.', 'success');
                }}
                className="bg-[#080D1C] border border-white/10 p-5 flex flex-col sm:flex-row gap-3"
              >
                <input required placeholder="Collection name" value={colName} onChange={(e) => setColName(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
                <input placeholder="Description" value={colDesc} onChange={(e) => setColDesc(e.target.value)} className="flex-1 bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
                <button type="submit" className="bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.12em] px-5 py-2.5">
                  Add Collection
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {collections.map((c) => (
                  <div key={c.id} className="p-5 bg-[#05070B] border border-white/10 flex justify-between gap-4">
                    <div>
                      <p className="text-white font-medium">{c.name}</p>
                      <p className="text-xs text-[#AAB4C3] mt-1">{c.description}</p>
                      <p className="text-[11px] font-mono text-[#8EC5FF] mt-2">{c.product_count ?? 0} product(s)</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/collections/${c.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ published: !c.published }),
                        });
                        await loadAllAdmin();
                        await refreshStore();
                      }}
                      className="text-xs text-[#8EC5FF] hover:text-white h-fit border border-white/15 px-3 py-1.5"
                    >
                      {c.published ? 'Published' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. INVENTORY */}
          {tab === 'inventory' && (
            <div className="space-y-8">
              <div className="overflow-x-auto border border-white/10 bg-[#05070B]">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-[#080D1C] border-b border-white/10 uppercase tracking-[0.1em] text-[#AAB4C3]">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Colour / Size</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4">Alert</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {inventoryData.variants.slice(0, 60).map((v) => {
                      const stock = Number(v.stock);
                      return (
                        <tr key={String(v.id)}>
                          <td className="py-2.5 px-4 text-white">{String(v.product_name)}</td>
                          <td className="py-2.5 px-4 text-[#AAB4C3]">{String(v.color_name)} / {String(v.size)}</td>
                          <td className="py-2.5 px-4 font-mono text-[#AAB4C3]">{String(v.sku)}</td>
                          <td className="py-2.5 px-4">
                            <input
                              type="number"
                              min={0}
                              defaultValue={stock}
                              onBlur={async (e) => {
                                const next = Number(e.target.value);
                                if (next !== stock) {
                                  await apiRequest(`/api/admin/variants/${v.id}`, {
                                    method: 'PUT',
                                    body: JSON.stringify({ stock: next, reason: 'Inventory console adjustment' }),
                                  });
                                  await loadAllAdmin();
                                  notify('Inventory updated.', 'success');
                                }
                              }}
                              className="w-20 bg-[#03040A] border border-white/15 px-2 py-1 font-mono text-white"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            {stock <= 0 ? (
                              <span className="text-red-400">Out of stock</span>
                            ) : stock <= Number(v.low_stock_threshold ?? 5) ? (
                              <span className="text-amber-300">Low stock</span>
                            ) : (
                              <span className="text-[#8EC5FF]">Healthy</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <h2 className="font-display text-base font-semibold text-white mb-3">Stock Movement Audit Log</h2>
                <div className="space-y-1.5 text-xs font-mono text-[#AAB4C3]">
                  {inventoryData.movements.length === 0 ? (
                    <p>No stock adjustments recorded yet.</p>
                  ) : (
                    inventoryData.movements.slice(0, 20).map((m) => (
                      <div key={String(m.id)} className="flex flex-wrap justify-between gap-2 p-2.5 bg-[#05070B] border border-white/[0.06]">
                        <span>{String(m.sku)} · {String(m.reason)}</span>
                        <span className={Number(m.delta) < 0 ? 'text-red-300' : 'text-[#8EC5FF]'}>
                          {Number(m.delta) > 0 ? `+${Number(m.delta)}` : Number(m.delta)} ({Number(m.previous_stock)} → {Number(m.new_stock)})
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. CUSTOMIZER / CUSTOM ORDERS */}
          {tab === 'customizer' && (
            <AdminCustomOrdersTab designs={customDesigns} onRefresh={loadAllAdmin} />
          )}

          {/* 6B. PRICING & DELIVERY RULES */}
          {tab === 'pricing' && adminSettings && (
            <AdminPricingTab
              settings={adminSettings}
              onSaved={async () => {
                await loadAllAdmin();
                await refreshStore();
              }}
            />
          )}

          {/* 7. CUSTOMERS */}
          {tab === 'customers' && (
            <div className="overflow-x-auto border border-white/10 bg-[#05070B]">
              <table className="w-full text-left text-sm min-w-[640px]">
                <thead className="bg-[#080D1C] border-b border-white/10 text-[11px] uppercase tracking-[0.1em] text-[#AAB4C3]">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4">Spend</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {customers.map((c) => (
                    <tr key={String(c.id)}>
                      <td className="py-3 px-4 text-white">{String(c.name)}</td>
                      <td className="py-3 px-4 text-[#AAB4C3]">{String(c.email)}</td>
                      <td className="py-3 px-4 font-mono text-xs uppercase text-[#8EC5FF]">{String(c.role)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white">{String(c.order_count)}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white">{formatMoney(Number(c.total_spend || 0), currency)}</td>
                      <td className="py-3 px-4 text-xs text-[#AAB4C3]">{String(c.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 8. HOMEPAGE CMS */}
          {tab === 'homepage' && adminSettings && (
            <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl bg-[#05070B] border border-white/10 p-6">
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Hero Headline</label>
                <input value={adminSettings.heroTitle} onChange={(e) => setAdminSettings({ ...adminSettings, heroTitle: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Hero Subtitle / Brand Mark</label>
                <input value={adminSettings.heroSubtitle} onChange={(e) => setAdminSettings({ ...adminSettings, heroSubtitle: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Hero Description</label>
                <input value={adminSettings.heroDescription} onChange={(e) => setAdminSettings({ ...adminSettings, heroDescription: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Hero Video URL (MP4 / WebM)</label>
                <input placeholder="https://.../campaign.mp4" value={adminSettings.heroVideoUrl} onChange={(e) => setAdminSettings({ ...adminSettings, heroVideoUrl: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Campaign Video URL (MP4 / WebM)</label>
                <input placeholder="https://.../lookbook.mp4" value={adminSettings.campaignVideoUrl} onChange={(e) => setAdminSettings({ ...adminSettings, campaignVideoUrl: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Announcement Promo Banner</label>
                <input value={adminSettings.promoBanner} onChange={(e) => setAdminSettings({ ...adminSettings, promoBanner: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#AAB4C3] mb-1">Brand Story</label>
                <textarea rows={4} value={adminSettings.brandStory} onChange={(e) => setAdminSettings({ ...adminSettings, brandStory: e.target.value })} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <button type="submit" className="px-6 py-3 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.14em]">
                Publish Homepage Changes
              </button>
            </form>
          )}

          {/* 9. DISCOUNTS */}
          {tab === 'discounts' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiRequest('/api/admin/discounts', {
                    method: 'POST',
                    body: JSON.stringify({
                      code: discCode,
                      type: discType,
                      value: Number(discVal),
                      min_order: Number(discMin) || 0,
                    }),
                  });
                  setDiscCode('');
                  await loadAllAdmin();
                  notify('Promo code created.', 'success');
                }}
                className="bg-[#080D1C] border border-white/10 p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <input required placeholder="CODE" value={discCode} onChange={(e) => setDiscCode(e.target.value.toUpperCase())} className="bg-[#03040A] border border-white/15 px-3 py-2 text-sm font-mono text-white" />
                <select value={discType} onChange={(e) => setDiscType(e.target.value as typeof discType)} className="bg-[#03040A] border border-white/15 px-3 py-2 text-sm text-white">
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed ({currency})</option>
                </select>
                <input required type="number" placeholder="Value" value={discVal} onChange={(e) => setDiscVal(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2 text-sm font-mono text-white" />
                <input type="number" placeholder="Min order" value={discMin} onChange={(e) => setDiscMin(e.target.value)} className="bg-[#03040A] border border-white/15 px-3 py-2 text-sm font-mono text-white" />
                <button type="submit" className="bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.12em]">Create Code</button>
              </form>

              <div className="space-y-2">
                {discounts.map((d) => (
                  <div key={d.id} className="p-4 bg-[#05070B] border border-white/10 flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <p className="font-mono text-base text-white font-semibold">{d.code}</p>
                      <p className="text-xs text-[#AAB4C3]">
                        {d.type === 'percentage' ? `${d.value}% off` : `${formatMoney(d.value, currency)} off`} · Min {formatMoney(d.min_order, currency)} · Used {d.usage_count}×
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/discounts/${d.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ active: !d.active }),
                          });
                          await loadAllAdmin();
                        }}
                        className="px-3 py-1.5 text-xs border border-white/15 text-[#8EC5FF]"
                      >
                        {d.active ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/discounts/${d.id}`, { method: 'DELETE' });
                          await loadAllAdmin();
                        }}
                        className="px-3 py-1.5 text-xs border border-red-500/30 text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. REPORTS */}
          {tab === 'reports' && reports && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-2 bg-white text-[#03040A] text-xs font-bold uppercase tracking-[0.12em] px-5 py-3"
                >
                  <Download className="w-4 h-4" />
                  Export Orders CSV
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 bg-[#05070B] border border-[#1677FF]/50">
                  <p className="text-xs uppercase text-[#AAB4C3]">Confirmed Actual Sales</p>
                  <p className="font-mono text-2xl text-white mt-2">{formatMoney(reports.summary.confirmedSales, currency)}</p>
                </div>
                <div className="p-5 bg-[#05070B] border border-white/10">
                  <p className="text-xs uppercase text-[#AAB4C3]">Unconfirmed Enquiries</p>
                  <p className="font-mono text-2xl text-white mt-2">{formatMoney(reports.summary.pendingValue, currency)}</p>
                </div>
                <div className="p-5 bg-[#05070B] border border-white/10">
                  <p className="text-xs uppercase text-[#AAB4C3]">Inventory Retail Value</p>
                  <p className="font-mono text-2xl text-white mt-2">{formatMoney(reports.summary.inventoryValue, currency)}</p>
                </div>
              </div>
            </div>
          )}

          {/* 11. SETTINGS */}
          {tab === 'settings' && adminSettings && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <form onSubmit={handleSaveSettings} className="bg-[#05070B] border border-white/10 p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-white">Store & WhatsApp Settings</h2>
                <input value={adminSettings.storeName} onChange={(e) => setAdminSettings({ ...adminSettings, storeName: e.target.value })} placeholder="Store Name" className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input value={adminSettings.currency} onChange={(e) => setAdminSettings({ ...adminSettings, currency: e.target.value.toUpperCase() })} placeholder="Currency (LKR)" className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
                  <input value={adminSettings.whatsappNumber} onChange={(e) => setAdminSettings({ ...adminSettings, whatsappNumber: e.target.value })} placeholder="+94704104377" className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" value={adminSettings.shippingFee} onChange={(e) => setAdminSettings({ ...adminSettings, shippingFee: Number(e.target.value) })} placeholder="Shipping Fee" className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
                  <input type="number" value={adminSettings.freeShippingThreshold} onChange={(e) => setAdminSettings({ ...adminSettings, freeShippingThreshold: Number(e.target.value) })} placeholder="Free Shipping Over" className="bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
                </div>
                <input type="number" value={adminSettings.customizerPrice} onChange={(e) => setAdminSettings({ ...adminSettings, customizerPrice: Number(e.target.value) })} placeholder="3D Customizer Base Price" className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm font-mono text-white" />
                <label className="flex items-center gap-2 text-sm text-[#E8EDF7]">
                  <input type="checkbox" checked={adminSettings.storeAvailable} onChange={(e) => setAdminSettings({ ...adminSettings, storeAvailable: e.target.checked })} />
                  Store open for new orders
                </label>
                <button type="submit" className="px-6 py-3 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.14em]">
                  Save Settings
                </button>
              </form>

              <div className="space-y-6">
                <div className="bg-[#05070B] border border-white/10 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-white">Free Mode &amp; Photo Studio</h2>
                    <span className="px-2 py-0.5 text-[10px] font-mono uppercase border border-emerald-500/40 bg-emerald-950/30 text-emerald-300">
                      100% Free Mode
                    </span>
                  </div>
                  <p className="text-xs text-[#AAB4C3] leading-relaxed">
                    All paid Gemini AI API dependencies have been removed. Customers have access to the free browser-based Canvas Photo Editor (crop, resize, rotate, flip, brightness, contrast, saturation, filters, text overlay, PNG/JPEG export) and local Sinhala/Singlish/English placement rules with zero API billing.
                  </p>
                  <div className="border-t border-white/10 pt-3 space-y-1.5 text-[11px] font-mono text-[#AAB4C3]">
                    <p>
                      Generative AI API: <span className="text-white">Disabled (No Paid Calls)</span>
                    </p>
                    <p>
                      Photo Editor: <span className="text-emerald-300">Active (Browser Canvas API)</span>
                    </p>
                    <p>
                      Checkout Channel: <span className="text-[#8EC5FF]">WhatsApp Direct (Free)</span>
                    </p>
                    <p>
                      Database &amp; Uploads: <span className="text-white">Local SQLite + Disk Storage</span>
                    </p>
                    {aiStatus?.message && <p className="text-[#AAB4C3]/80 pt-1">{aiStatus.message}</p>}
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await apiRequest('/api/auth/change-password', {
                        method: 'POST',
                        body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
                      });
                      setCurPass('');
                      setNewPass('');
                      notify('Password changed.', 'success');
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Password change failed.', 'error');
                    }
                  }}
                  className="bg-[#05070B] border border-white/10 p-6 space-y-4 h-fit"
                >
                  <h2 className="font-display text-lg font-semibold text-white">Change Admin Password</h2>
                  <input type="password" required placeholder="Current Password" value={curPass} onChange={(e) => setCurPass(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
                  <input type="password" required minLength={8} placeholder="New Password (8+ chars)" value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
                  <button type="submit" className="px-6 py-3 border border-white/25 text-white text-xs font-bold uppercase tracking-[0.14em] hover:border-[#1677FF]">
                    Update Password
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
