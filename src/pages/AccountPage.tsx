import { useEffect, useState } from 'react';
import { ExternalLink, LogOut, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { apiRequest } from '../lib/api';
import { formatMoney } from '../shared/utils';
import type { Address, Order, User } from '../shared/types';
import { ProductCard } from '../components/ProductCard';

export function AccountPage({ trackMode = false }: { trackMode?: boolean }) {
  const { user, setSession, logout, products, wishlist, settings, route, navigate, notify } = useStore();
  const params = new URLSearchParams(route.split('?')[1] || '');
  const initialTab = trackMode ? 'track' : (params.get('tab') as string) || 'orders';

  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile' | 'track'>(
    (['orders', 'wishlist', 'addresses', 'profile', 'track'].includes(initialTab) ? initialTab : 'orders') as 'orders',
  );
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');

  // Auth forms
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authError, setAuthError] = useState('');

  // Account Data
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');

  // New Address
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrRecipient, setAddrRecipient] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  // Guest Order Tracking
  const [trackCode, setTrackCode] = useState(params.get('code') || '');
  const [trackContact, setTrackContact] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState('');

  const loadAccountData = async () => {
    if (!user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone);
    try {
      const [ordRes, addrRes] = await Promise.all([
        apiRequest<{ orders: Order[] }>('/api/account/orders'),
        apiRequest<{ addresses: Address[] }>('/api/account/addresses'),
      ]);
      setOrders(ordRes.orders);
      setAddresses(addrRes.addresses);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadAccountData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthMsg('');
    try {
      if (authMode === 'login') {
        const res = await apiRequest<{ user: User; token: string }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: authEmail, password: authPassword }),
        });
        await setSession(res.user, res.token);
        notify(`Welcome back, ${res.user.name}.`, 'success');
      } else if (authMode === 'register') {
        const res = await apiRequest<{ user: User; token: string }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: authName,
            email: authEmail,
            phone: authPhone,
            password: authPassword,
          }),
        });
        await setSession(res.user, res.token);
        notify('Account created.', 'success');
      } else {
        const res = await apiRequest<{ message: string; devResetNotice?: string }>('/api/auth/request-reset', {
          method: 'POST',
          body: JSON.stringify({ email: authEmail }),
        });
        setAuthMsg(res.devResetNotice ? `${res.message} ${res.devResetNotice}` : res.message);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderCode: trackCode, contact: trackContact }),
      });
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order not found.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: User }>('/api/account/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      await setSession(res.user);
      notify('Profile updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          recipient_name: addrRecipient,
          phone: addrPhone,
          address_line: addrLine,
          city: addrCity,
          postal_code: addrPostal,
          country: 'Sri Lanka',
        }),
      });
      setAddrRecipient('');
      setAddrPhone('');
      setAddrLine('');
      setAddrCity('');
      setAddrPostal('');
      await loadAccountData();
      notify('Address saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save address.', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiRequest(`/api/account/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    notify('Address removed.', 'info');
  };

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  // Public Order Tracking View (available without signing in)
  if (trackMode || (!user && tab === 'track')) {
    return (
      <div className="min-h-[75vh] bg-[#03040A] px-6 py-16">
        <div className="max-w-xl mx-auto space-y-8">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">Live Order Status</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">Track Your Order</h1>
            <p className="text-sm text-[#AAB4C3] mt-2">
              Enter your FELLOW Order ID and the email address or phone number used at checkout.
            </p>
          </div>

          <form onSubmit={handleTrackOrder} className="bg-[#080D1C] border border-white/10 p-6 space-y-4">
            <div>
              <label htmlFor="trk-code" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                Order ID
              </label>
              <input
                id="trk-code"
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
                placeholder="FLW-2026-XXXXX"
                className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm font-mono text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>
            <div>
              <label htmlFor="trk-contact" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                Email or Phone Number
              </label>
              <input
                id="trk-contact"
                required
                value={trackContact}
                onChange={(e) => setTrackContact(e.target.value)}
                placeholder="you@example.com or +9477..."
                className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>
            {trackError && <p className="text-xs text-red-400">{trackError}</p>}
            <button
              type="submit"
              className="w-full py-3.5 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold tracking-[0.14em] uppercase"
            >
              Find Order
            </button>
          </form>

          {trackedOrder && (
            <div className="bg-[#05070B] border border-[#1677FF]/40 p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-lg text-white">{trackedOrder.order_code}</p>
                  <p className="text-xs text-[#AAB4C3]">{new Date(trackedOrder.created_at).toLocaleString()}</p>
                </div>
                <span className="text-xs font-mono uppercase tracking-[0.08em] text-[#8EC5FF]">
                  {trackedOrder.status}
                </span>
              </div>
              <div className="divide-y divide-white/[0.06] text-sm">
                {trackedOrder.items.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between">
                    <span className="text-[#E8EDF7]">{item.quantity}× {item.product_name} ({item.color_name}/{item.size})</span>
                    <span className="font-mono text-white">{formatMoney(item.line_total, trackedOrder.currency)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-white/10">
                <span className="text-xs text-[#AAB4C3]">Payment: {trackedOrder.payment_status}</span>
                <span className="font-mono font-semibold text-white">{formatMoney(trackedOrder.total, trackedOrder.currency)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Signed-out Login / Register / Reset Screen
  if (!user) {
    return (
      <div className="min-h-[75vh] bg-[#03040A] px-6 py-16">
        <div className="max-w-md mx-auto">
          <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-2">Customer Account</p>
          <h1 className="font-display text-3xl font-semibold text-white mb-6">
            {authMode === 'login' ? 'Sign In' : authMode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>

          <form onSubmit={handleAuthSubmit} className="bg-[#080D1C] border border-white/10 p-6 space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label htmlFor="au-name" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">Full Name</label>
                  <input
                    id="au-name"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
                  />
                </div>
                <div>
                  <label htmlFor="au-phone" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">Phone Number</label>
                  <input
                    id="au-phone"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="au-email" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">Email Address</label>
              <input
                id="au-email"
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
              />
            </div>

            {authMode !== 'reset' && (
              <div>
                <label htmlFor="au-pass" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">Password</label>
                <input
                  id="au-pass"
                  type="password"
                  required
                  minLength={authMode === 'register' ? 8 : 1}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full bg-[#03040A] border border-white/15 px-3.5 py-3 text-sm text-white focus:outline-none focus:border-[#1677FF]"
                />
              </div>
            )}

            {authError && <p className="text-xs text-red-400">{authError}</p>}
            {authMsg && <p className="text-xs text-[#8EC5FF]">{authMsg}</p>}

            <button
              type="submit"
              className="w-full py-3.5 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold tracking-[0.14em] uppercase"
            >
              {authMode === 'login' ? 'Sign In' : authMode === 'register' ? 'Create Account' : 'Request Reset Link'}
            </button>

            <div className="pt-3 border-t border-white/10 flex flex-wrap justify-between gap-2 text-xs text-[#AAB4C3]">
              {authMode === 'login' ? (
                <>
                  <button type="button" onClick={() => setAuthMode('register')} className="hover:text-white">
                    Create an account
                  </button>
                  <button type="button" onClick={() => setAuthMode('reset')} className="hover:text-white">
                    Forgot password?
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setAuthMode('login')} className="hover:text-white">
                  Back to sign in
                </button>
              )}
              <button type="button" onClick={() => navigate('/track')} className="text-[#8EC5FF] hover:text-white">
                Track guest order
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#03040A] px-6 lg:px-10 py-12">
      <div className="max-w-[1280px] mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#8EC5FF] mb-1">
              {user.role === 'admin' ? 'Administrator Account' : 'Member Account'}
            </p>
            <h1 className="font-display text-3xl font-semibold text-white">{user.name}</h1>
            <p className="text-sm text-[#AAB4C3]">{user.email}</p>
          </div>
          <div className="flex items-center gap-3">
            {(user.role === 'admin' || user.role === 'staff') && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="px-4 py-2.5 bg-[#1677FF] text-white text-xs font-semibold uppercase tracking-[0.12em]"
              >
                Open Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 border border-white/20 text-xs uppercase tracking-[0.12em] text-white hover:border-white inline-flex items-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Account Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-4">
          {(
            [
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'wishlist', label: `Wishlist (${savedProducts.length})` },
              { id: 'addresses', label: `Addresses (${addresses.length})` },
              { id: 'profile', label: 'Profile Settings' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs uppercase tracking-[0.1em] border ${
                tab === t.id
                  ? 'bg-white text-[#03040A] border-white font-semibold'
                  : 'border-white/15 text-[#AAB4C3] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <p className="text-sm text-[#AAB4C3] py-12">You have not placed any orders yet.</p>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="bg-[#05070B] border border-white/10 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-base text-white font-semibold">{o.order_code}</p>
                      <p className="text-xs text-[#AAB4C3]">{new Date(o.created_at).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono uppercase text-[#8EC5FF]">{o.status}</p>
                      <p className="font-mono text-base text-white">{formatMoney(o.total, o.currency)}</p>
                    </div>
                  </div>
                  <div className="divide-y divide-white/[0.06] text-sm">
                    {o.items.map((item) => (
                      <div key={item.id} className="py-2 flex justify-between">
                        <span className="text-[#E8EDF7]">
                          {item.quantity}× {item.product_name} · {item.color_name} / {item.size}
                        </span>
                        <span className="font-mono tabular-nums text-[#AAB4C3]">
                          {formatMoney(item.line_total, o.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  {o.whatsapp_url && (
                    <a
                      href={o.whatsapp_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#8EC5FF] hover:text-white"
                    >
                      Open WhatsApp Thread <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'wishlist' && (
          savedProducts.length === 0 ? (
            <p className="text-sm text-[#AAB4C3] py-12">Your wishlist is empty.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {savedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )
        )}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-3">
              {addresses.length === 0 ? (
                <p className="text-sm text-[#AAB4C3]">No saved addresses yet.</p>
              ) : (
                addresses.map((a) => (
                  <div key={a.id} className="p-4 bg-[#080D1C] border border-white/10 flex justify-between gap-4">
                    <div className="text-sm">
                      <p className="font-medium text-white">{a.label} · {a.recipient_name}</p>
                      <p className="text-[#AAB4C3] mt-0.5">{a.address_line}, {a.city} {a.postal_code}</p>
                      <p className="text-xs font-mono text-[#8EC5FF] mt-1">{a.phone}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete address ${a.label}`}
                      onClick={() => handleDeleteAddress(a.id)}
                      className="p-2 text-[#AAB4C3] hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddAddress} className="bg-[#080D1C] border border-white/10 p-6 space-y-3.5">
              <h2 className="font-display text-base font-semibold text-white">Add Saved Address</h2>
              <input placeholder="Label (Home, Studio)" value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              <input required placeholder="Recipient full name" value={addrRecipient} onChange={(e) => setAddrRecipient(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              <input required placeholder="Phone number" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              <input required placeholder="Street address" value={addrLine} onChange={(e) => setAddrLine(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="City" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
                <input placeholder="Postal code" value={addrPostal} onChange={(e) => setAddrPostal(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
              </div>
              <button type="submit" className="w-full py-3 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.14em]">
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="max-w-md bg-[#080D1C] border border-white/10 p-6 space-y-4">
            <div>
              <label htmlFor="pf-name" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">Full Name</label>
              <input id="pf-name" required value={profileName} onChange={(e) => setProfileName(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="pf-phone" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">Phone</label>
              <input id="pf-phone" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} className="w-full bg-[#03040A] border border-white/15 px-3 py-2.5 text-sm text-white" />
            </div>
            <button type="submit" className="px-6 py-3 bg-white text-[#03040A] text-xs font-bold uppercase tracking-[0.14em]">
              Save Profile
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
