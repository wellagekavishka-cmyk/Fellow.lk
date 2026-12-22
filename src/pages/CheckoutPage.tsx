import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ExternalLink,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { apiRequest } from '../lib/api';
import { calculateDeliveryMethodFee } from '../shared/pricing';
import { formatMoney } from '../shared/utils';
import type { Address, Order } from '../shared/types';
import { GarmentPreview } from '../components/GarmentPreview';
import { FellowLogo } from '../components/FellowLogo';

const STEPS = [
  { id: 1, label: 'Order Review' },
  { id: 2, label: 'Customer' },
  { id: 3, label: 'Delivery' },
  { id: 4, label: 'Method' },
  { id: 5, label: 'Summary' },
  { id: 6, label: 'Confirm' },
] as const;

const COUNTRIES = [
  'Sri Lanka',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Canada',
  'Australia',
  'Singapore',
  'Malaysia',
  'India',
  'Germany',
  'France',
  'Japan',
  'South Korea',
  'Other',
];

function getRegionLabel(country: string) {
  if (country === 'United Arab Emirates') return 'Emirate';
  if (country === 'Sri Lanka' || country === 'Canada') return 'Province';
  if (country === 'United States' || country === 'Australia' || country === 'India') return 'State';
  if (country === 'United Kingdom') return 'County';
  return 'State / Province';
}

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    settings,
    user,
    clearCart,
    updateCartQuantity,
    removeFromCart,
    navigate,
    notify,
  } = useStore();

  const [step, setStep] = useState<number>(1);

  // Customer Details
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');

  // Country-adaptive Delivery Details
  const [country, setCountry] = useState('Sri Lanka');
  const [stateProvince, setStateProvince] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [building, setBuilding] = useState('');
  const [apartment, setApartment] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');

  // Admin-configured Delivery Methods
  const deliveryMethods = useMemo(
    () => (settings.pricingConfig.deliveryMethods || []).filter((m) => m.active !== false),
    [settings.pricingConfig.deliveryMethods],
  );
  const [selectedMethodId, setSelectedMethodId] = useState<string>(deliveryMethods[0]?.id || '');

  useEffect(() => {
    if (!deliveryMethods.some((m) => m.id === selectedMethodId) && deliveryMethods[0]) {
      setSelectedMethodId(deliveryMethods[0].id);
    }
  }, [deliveryMethods, selectedMethodId]);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountAmount: number } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Stable idempotency key prevents duplicate orders on double-tap or network retry
  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `flw-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  );

  useEffect(() => {
    if (!user) return;
    setCustomerName((v) => v || user.name);
    setCustomerEmail((v) => v || user.email);
    setCustomerPhone((v) => v || user.phone);
    apiRequest<{ addresses: Address[] }>('/api/account/addresses')
      .then((res) => setAddresses(res.addresses))
      .catch(() => {});
  }, [user]);

  const applySavedAddress = (addr: Address) => {
    setCustomerName(addr.recipient_name);
    setCustomerPhone(addr.phone);
    setAddressLine(addr.address_line);
    setCity(addr.city);
    setPostalCode(addr.postal_code);
    setCountry(addr.country || 'Sri Lanka');
    notify(`Applied saved address "${addr.label}".`, 'info');
  };

  const printingSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + (item.printingCharge || 0) * item.quantity, 0),
    [cart],
  );
  const productOnlySubtotal = Math.max(0, cartSubtotal - printingSubtotal);

  const discountAmount = appliedPromo?.discountAmount || 0;
  const activeMethod = deliveryMethods.find((m) => m.id === selectedMethodId) || deliveryMethods[0] || null;
  const shippingFee = calculateDeliveryMethodFee(
    Math.max(0, cartSubtotal - discountAmount),
    activeMethod,
    settings.shippingFee,
    settings.freeShippingThreshold,
  );
  const total = Math.max(0, cartSubtotal - discountAmount) + shippingFee;

  const handleApplyPromo = async () => {
    setPromoError('');
    if (!promoInput.trim()) return;
    try {
      const res = await apiRequest<{ valid: boolean; code: string; discountAmount: number }>(
        '/api/discounts/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: promoInput.trim(), subtotal: cartSubtotal }),
        },
      );
      setAppliedPromo({ code: res.code, discountAmount: res.discountAmount });
      notify(`Promo code ${res.code} applied.`, 'success');
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof Error ? err.message : 'Invalid promo code.');
    }
  };

  const validateStep = (targetStep: number): string | null => {
    if (cart.length === 0) return 'Your bag is empty.';
    if (targetStep >= 3) {
      if (!customerName.trim()) return 'Please enter your full name.';
      if (!customerPhone.trim()) return 'Please enter your mobile / WhatsApp number.';
      if (!customerEmail.trim() || !customerEmail.includes('@')) return 'Please enter a valid email address.';
    }
    if (targetStep >= 4) {
      if (!country.trim()) return 'Please choose a delivery country.';
      if (!city.trim()) return 'Please enter your city.';
      if (!addressLine.trim()) return 'Please enter your street address.';
    }
    return null;
  };

  const goNext = () => {
    const err = validateStep(step + 1);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setError('');
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmOrder = async () => {
    if (submitting) return;
    const err = validateStep(6);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          addressLine: addressLine.trim(),
          stateProvince: stateProvince.trim(),
          area: area.trim(),
          building: building.trim(),
          apartment: apartment.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
          notes: notes.trim(),
          deliveryMethodId: activeMethod?.id || '',
          discountCode: appliedPromo?.code || '',
          items: cart.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            colorName: item.colorName,
            colorHex: item.colorHex,
            size: item.size,
            quantity: item.quantity,
            customization: item.customization
              ? {
                  designId: item.customization.designId,
                  designName: item.customization.designName,
                  gender: item.customization.gender,
                  fit: item.customization.fit,
                  fabricId: item.customization.fabricId,
                  fabricLabel: item.customization.fabricLabel,
                  printMethod: item.customization.printMethod,
                  layers: item.customization.layers,
                  frontPrintUrl: item.customization.frontPrintUrl,
                  backPrintUrl: item.customization.backPrintUrl,
                  leftSleeveUrl: item.customization.leftSleeveUrl,
                  rightSleeveUrl: item.customization.rightSleeveUrl,
                  originalUploads: item.customization.originalUploads,
                  summary: item.customization.summary,
                }
              : undefined,
          })),
        }),
      });
      setConfirmedOrder(res.order);
      clearCart();
      notify(`Order ${res.order.order_code} saved! Opening WhatsApp (+94704104377)…`, 'success');
      // Non-blocking auto-launch via anchor element so the saved order is never lost if blocked
      if (res.order.whatsapp_url) {
        try {
          const link = document.createElement('a');
          link.href = res.order.whatsapp_url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          link.remove();
        } catch {
          // Safe fallback: the prominent manual WhatsApp button remains visible on the confirmation card
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  };

  // PREMIUM ORDER CONFIRMATION PAGE WITH OFFICIAL STACKED FELLOW LOGO
  if (confirmedOrder) {
    const fullAddr = [
      confirmedOrder.address_line,
      confirmedOrder.building,
      confirmedOrder.apartment,
      confirmedOrder.area,
      confirmedOrder.city,
      confirmedOrder.state_province,
      confirmedOrder.country,
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <div className="min-h-[82vh] bg-[#03040A] px-4 sm:px-6 py-12 sm:py-16 flex items-center justify-center">
        <div className="max-w-2xl w-full bg-[#050812] border border-[#1677FF]/45 p-6 sm:p-10 space-y-8 shadow-2xl">
          <div className="flex flex-col items-center text-center space-y-4 pb-6 border-b border-white/10">
            <FellowLogo variant="stacked" />
            <div className="inline-flex items-center gap-2 text-[#8EC5FF] text-xs font-mono uppercase tracking-[0.16em] pt-2">
              <CheckCircle2 className="w-4 h-4" />
              Order Placed · Pending Confirmation
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              {confirmedOrder.order_code}
            </h1>
            <p className="text-sm text-[#AAB4C3] max-w-md leading-relaxed">
              Your order is securely saved with status{' '}
              <strong className="text-white">Pending Confirmation (Unpaid)</strong>. Send the pre-filled
              WhatsApp message below to verify availability and payment details with our studio.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#080D1C] border border-white/10 p-4">
            <div>
              <p className="font-mono uppercase tracking-[0.12em] text-[#8EC5FF] mb-1">Recipient</p>
              <p className="text-white font-medium">{confirmedOrder.customer_name}</p>
              <p className="text-[#AAB4C3]">{confirmedOrder.customer_phone}</p>
              <p className="text-[#AAB4C3]">{confirmedOrder.customer_email}</p>
            </div>
            <div>
              <p className="font-mono uppercase tracking-[0.12em] text-[#8EC5FF] mb-1">Delivery</p>
              <p className="text-white">{fullAddr}</p>
              {confirmedOrder.delivery_method_label && (
                <p className="text-[#AAB4C3] mt-1">{confirmedOrder.delivery_method_label}</p>
              )}
            </div>
          </div>

          <div className="border-y border-white/10 py-4 space-y-2.5 text-sm">
            {confirmedOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[#E8EDF7] font-medium truncate">
                    {item.quantity}× {item.product_name}
                  </p>
                  <p className="text-xs text-[#AAB4C3]">
                    {item.color_name} · {item.size}
                    {item.customization?.summary ? ` · ${item.customization.summary}` : ''}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-white shrink-0">
                  {formatMoney(item.line_total, confirmedOrder.currency)}
                </span>
              </div>
            ))}
            <div className="pt-3 border-t border-white/10 space-y-1 text-xs text-[#AAB4C3]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono text-white">
                  {formatMoney(confirmedOrder.subtotal, confirmedOrder.currency)}
                </span>
              </div>
              {confirmedOrder.printing_total && confirmedOrder.printing_total > 0 ? (
                <div className="flex justify-between">
                  <span>Included Custom Printing</span>
                  <span className="font-mono text-[#8EC5FF]">
                    {formatMoney(confirmedOrder.printing_total, confirmedOrder.currency)}
                  </span>
                </div>
              ) : null}
              {confirmedOrder.discount_amount > 0 && (
                <div className="flex justify-between text-[#8EC5FF]">
                  <span>Discount {confirmedOrder.discount_code ? `(${confirmedOrder.discount_code})` : ''}</span>
                  <span className="font-mono">
                    -{formatMoney(confirmedOrder.discount_amount, confirmedOrder.currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery</span>
                <span className="font-mono text-white">
                  {confirmedOrder.shipping_fee === 0
                    ? 'Free'
                    : formatMoney(confirmedOrder.shipping_fee, confirmedOrder.currency)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10 text-base font-semibold text-white">
                <span>Final Total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(confirmedOrder.total, confirmedOrder.currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <a
              href={confirmedOrder.whatsapp_url}
              target="_blank"
              rel="noreferrer"
              data-testid="whatsapp-confirm-link"
              className="w-full py-4 px-6 bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-bold tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Confirm Order on WhatsApp ({settings.whatsappNumber})
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate(`/track?code=${encodeURIComponent(confirmedOrder.order_code)}`)}
                className="py-3 px-4 border border-white/20 hover:border-white text-white text-xs font-semibold tracking-[0.12em] uppercase"
              >
                Track Order
              </button>
              <button
                type="button"
                onClick={() => navigate('/collections')}
                className="py-3 px-4 border border-white/15 hover:border-[#1677FF] text-[#AAB4C3] hover:text-white text-xs font-semibold tracking-[0.12em] uppercase"
              >
                Continue Shopping
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#AAB4C3]/80 text-center">
            Opening WhatsApp does not automatically mark your order as paid. Every order is verified personally by the FELLOW studio team.
          </p>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center px-6 text-center bg-[#03040A]">
        <ShoppingBag className="w-10 h-10 text-[#8EC5FF]/70 mb-4" />
        <h1 className="font-display text-2xl font-semibold text-white mb-2">Your bag is empty</h1>
        <p className="text-sm text-[#AAB4C3] mb-6">Browse collections or create your own custom tee in the 3D Studio.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/collections')}
            className="bg-white text-[#03040A] text-xs font-bold tracking-[0.14em] uppercase px-6 py-3.5"
          >
            Shop Collections
          </button>
          <button
            type="button"
            onClick={() => navigate('/customize')}
            className="border border-[#1677FF] text-[#8EC5FF] hover:bg-[#1677FF]/15 text-xs font-bold tracking-[0.14em] uppercase px-6 py-3.5"
          >
            Open 3D Studio
          </button>
        </div>
      </div>
    );
  }

  const regionLabel = getRegionLabel(country);

  return (
    <div className="min-h-screen bg-[#03040A] pt-8 pb-28 lg:pb-16 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1280px] mx-auto">
        <div className="mb-8">
          <p className="text-xs font-mono tracking-[0.16em] uppercase text-[#8EC5FF] mb-1.5">
            FELLOW Smart Checkout
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white">
            Guided Order Checkout
          </h1>
        </div>

        {/* 6-Step Progress Stepper */}
        <ol className="mb-8 grid grid-cols-3 sm:grid-cols-6 gap-2" aria-label="Checkout steps">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.id < step) {
                      setError('');
                      setStep(s.id);
                    }
                  }}
                  disabled={s.id > step}
                  className={`w-full text-left px-2.5 py-2 border transition-colors ${
                    active
                      ? 'border-[#1677FF] bg-[#123B8C]/30 text-white'
                      : done
                        ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300 cursor-pointer'
                        : 'border-white/10 bg-[#05070B] text-[#AAB4C3]/60'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.1em]">
                    {done ? <Check className="w-3 h-3" /> : `${s.id}.`} {s.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Active Step Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#05070B] border border-white/12 p-5 sm:p-7 space-y-5">
              {/* STEP 1: Order Review */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-semibold text-white">1. Review Your Bag</h2>
                    <button
                      type="button"
                      onClick={() => navigate('/customize')}
                      className="text-xs text-[#8EC5FF] hover:text-white"
                    >
                      + Custom Tee
                    </button>
                  </div>
                  <div className="divide-y divide-white/10">
                    {cart.map((item) => (
                      <div key={item.key} className="py-4 flex gap-4">
                        <div className="w-16 h-20 bg-[#080D1C] border border-white/10 shrink-0 overflow-hidden">
                          <GarmentPreview
                            colorHex={item.colorHex}
                            motif={item.motifKey}
                            side="front"
                            photoUrl={
                              item.customization?.frontPrintUrl?.startsWith('/api/media/private/')
                                ? undefined
                                : item.customization?.frontPrintUrl
                            }
                            alt={item.name}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between gap-2">
                            <p className="text-sm font-medium text-white truncate">{item.name}</p>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => removeFromCart(item.key)}
                              className="text-[#AAB4C3] hover:text-red-400"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-[#AAB4C3] mt-0.5">
                            {item.colorName} · Size {item.size}
                          </p>
                          {item.customization && (
                            <p className="text-[11px] text-[#8EC5FF] mt-1">{item.customization.summary}</p>
                          )}
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="inline-flex items-center border border-white/15 bg-[#03040A]">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                                className="px-2.5 py-1 text-white hover:bg-white/10"
                              >
                                -
                              </button>
                              <span className="px-3 text-xs font-mono text-white">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                                className="px-2.5 py-1 text-white hover:bg-white/10"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-sm font-mono text-white">
                              {formatMoney(item.unitPrice * item.quantity, settings.currency)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 2: Customer Details */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-[#8EC5FF]" />
                    <h2 className="font-display text-xl font-semibold text-white">2. Customer Details</h2>
                  </div>
                  <p className="text-xs text-[#AAB4C3]">
                    We use these details to confirm your order on WhatsApp and send order updates.
                  </p>
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="co-name" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        Full Name *
                      </label>
                      <input
                        id="co-name"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="co-phone" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                          WhatsApp / Mobile Number *
                        </label>
                        <input
                          id="co-phone"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+94 7X XXX XXXX"
                          className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="co-email" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                          Email Address *
                        </label>
                        <input
                          id="co-email"
                          type="email"
                          required
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Country-Adaptive Delivery Details */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#8EC5FF]" />
                    <h2 className="font-display text-xl font-semibold text-white">3. Delivery Address</h2>
                  </div>

                  {addresses.length > 0 && (
                    <div className="flex flex-wrap gap-2 pb-2">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className="px-3 py-1.5 border border-white/15 hover:border-[#1677FF] text-xs text-white"
                        >
                          {addr.label} · {addr.city}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="co-country" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        Country *
                      </label>
                      <select
                        id="co-country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="co-region" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        {regionLabel}
                      </label>
                      <input
                        id="co-region"
                        value={stateProvince}
                        onChange={(e) => setStateProvince(e.target.value)}
                        placeholder={regionLabel}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="co-city" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        City *
                      </label>
                      <input
                        id="co-city"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-area" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        Area / Suburb
                      </label>
                      <input
                        id="co-area"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="co-address" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                      Street Address *
                    </label>
                    <input
                      id="co-address"
                      required
                      value={addressLine}
                      onChange={(e) => setAddressLine(e.target.value)}
                      placeholder="House number, street name"
                      className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="co-building" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        Building
                      </label>
                      <input
                        id="co-building"
                        value={building}
                        onChange={(e) => setBuilding(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-apt" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        Apt / Villa
                      </label>
                      <input
                        id="co-apt"
                        value={apartment}
                        onChange={(e) => setApartment(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="co-postal" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                        Postal Code
                      </label>
                      <input
                        id="co-postal"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="co-notes" className="block text-xs uppercase tracking-[0.1em] text-[#AAB4C3] mb-1.5">
                      Delivery or Print Instructions
                    </label>
                    <textarea
                      id="co-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Gate code, preferred delivery time, or artwork placement note..."
                      className="w-full bg-[#080D1C] border border-white/15 px-3.5 py-3 text-sm text-white focus:border-[#1677FF] outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: Delivery Method */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#8EC5FF]" />
                    <h2 className="font-display text-xl font-semibold text-white">4. Select Delivery Method</h2>
                  </div>
                  <div className="space-y-2.5">
                    {deliveryMethods.map((m) => {
                      const fee = calculateDeliveryMethodFee(
                        Math.max(0, cartSubtotal - discountAmount),
                        m,
                        settings.shippingFee,
                        settings.freeShippingThreshold,
                      );
                      const active = activeMethod?.id === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMethodId(m.id)}
                          className={`w-full text-left p-4 border transition-colors flex items-start justify-between gap-4 ${
                            active
                              ? 'border-[#1677FF] bg-[#123B8C]/25'
                              : 'border-white/12 bg-[#080D1C] hover:border-white/30'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold text-white">{m.label}</p>
                            <p className="text-xs text-[#AAB4C3] mt-0.5">{m.description}</p>
                            <p className="text-[11px] font-mono text-[#8EC5FF] mt-1">{m.eta}</p>
                          </div>
                          <span className="font-mono text-sm font-semibold text-white shrink-0">
                            {fee === 0 ? 'Free' : formatMoney(fee, settings.currency)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 5: Final Order Summary */}
              {step === 5 && (
                <div className="space-y-5">
                  <h2 className="font-display text-xl font-semibold text-white">5. Final Order Summary</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#080D1C] border border-white/10 p-4">
                    <div>
                      <p className="font-mono uppercase text-[#8EC5FF] mb-1">Contact</p>
                      <p className="text-white">{customerName}</p>
                      <p className="text-[#AAB4C3]">{customerPhone}</p>
                      <p className="text-[#AAB4C3]">{customerEmail}</p>
                    </div>
                    <div>
                      <p className="font-mono uppercase text-[#8EC5FF] mb-1">Ship To ({activeMethod?.label})</p>
                      <p className="text-white">
                        {[addressLine, building, apartment, area, city, stateProvince, country]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Promo Code */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Promo code (e.g. FELLOW10)"
                      className="flex-1 bg-[#080D1C] border border-white/15 px-3 py-2.5 text-xs font-mono text-white uppercase focus:border-[#1677FF] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleApplyPromo()}
                      className="px-4 py-2.5 border border-white/20 hover:border-[#1677FF] text-xs uppercase tracking-[0.1em] text-white"
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && <p className="text-xs text-red-400">{promoError}</p>}
                  {appliedPromo && (
                    <p className="text-xs text-[#8EC5FF]">
                      Applied {appliedPromo.code} (−{formatMoney(appliedPromo.discountAmount, settings.currency)})
                    </p>
                  )}

                  <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                    <div className="flex justify-between text-[#AAB4C3]">
                      <span>Product Subtotal</span>
                      <span className="font-mono text-white">{formatMoney(productOnlySubtotal, settings.currency)}</span>
                    </div>
                    {printingSubtotal > 0 && (
                      <div className="flex justify-between text-[#AAB4C3]">
                        <span>Custom Printing Subtotal</span>
                        <span className="font-mono text-[#8EC5FF]">{formatMoney(printingSubtotal, settings.currency)}</span>
                      </div>
                    )}
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-[#8EC5FF]">
                        <span>Discount ({appliedPromo?.code})</span>
                        <span className="font-mono">-{formatMoney(discountAmount, settings.currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#AAB4C3]">
                      <span>Delivery ({activeMethod?.label || 'Standard'})</span>
                      <span className="font-mono text-white">
                        {shippingFee === 0 ? 'Free' : formatMoney(shippingFee, settings.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-3 border-t border-white/10 text-lg font-semibold text-white">
                      <span>Final Total</span>
                      <span className="font-mono">{formatMoney(total, settings.currency)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: Confirm & Place Order */}
              {step === 6 && (
                <div className="space-y-5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#8EC5FF]" />
                    <h2 className="font-display text-xl font-semibold text-white">6. Confirm Order</h2>
                  </div>
                  <p className="text-sm text-[#AAB4C3] leading-relaxed">
                    Clicking <strong className="text-white">Place Order</strong> saves your order securely (with all
                    custom design specs and high-resolution print files attached) and generates your official
                    WhatsApp confirmation message for <span className="font-mono text-white">{settings.whatsappNumber}</span>.
                  </p>
                  <div className="bg-[#080D1C] border border-[#1677FF]/35 p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#AAB4C3]">Items</span>
                      <span className="text-white">{cart.reduce((s, i) => s + i.quantity, 0)} piece(s)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#AAB4C3]">Payment Status</span>
                      <span className="font-mono text-xs text-amber-300">Pending Confirmation (Unpaid)</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-white/10 font-bold text-white">
                      <span>Final Total</span>
                      <span className="font-mono">{formatMoney(total, settings.currency)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleConfirmOrder()}
                    disabled={submitting}
                    data-testid="confirm-place-order-btn"
                    className="w-full py-4 bg-[#1677FF] hover:bg-[#246BFF] disabled:opacity-60 text-white text-xs font-bold tracking-[0.16em] uppercase inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {submitting ? 'Saving Secure Order…' : 'Place Order & Get WhatsApp Link'}
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3.5 bg-red-950/60 border border-red-500/40 text-sm text-red-200">{error}</div>
              )}

              {/* Step Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={goBack}
                  disabled={step === 1}
                  className="px-4 py-2.5 border border-white/15 hover:border-white/40 disabled:opacity-30 text-xs uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                {step < 6 && (
                  <button
                    type="button"
                    onClick={goNext}
                    data-testid="checkout-next-btn"
                    className="px-6 py-2.5 bg-white text-[#03040A] hover:bg-[#E8EDF7] text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                  >
                    Continue <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Right Summary Sidebar */}
          <aside className="lg:col-span-5">
            <div className="bg-[#05070B] border border-white/10 p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
              <h2 className="font-display text-lg font-semibold text-white">Summary</h2>
              <div className="divide-y divide-white/[0.07] max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.key} className="py-3 flex gap-3">
                    <div className="w-12 h-16 bg-[#080D1C] border border-white/10 shrink-0 overflow-hidden">
                      <GarmentPreview
                        colorHex={item.colorHex}
                        motif={item.motifKey}
                        side="front"
                        photoUrl={
                          item.customization?.frontPrintUrl?.startsWith('/api/media/private/')
                            ? undefined
                            : item.customization?.frontPrintUrl
                        }
                        alt={item.name}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white truncate">{item.name}</p>
                      <p className="text-[11px] text-[#AAB4C3]">
                        {item.colorName} · {item.size} · ×{item.quantity}
                      </p>
                      <p className="text-xs font-mono text-white mt-1">
                        {formatMoney(item.unitPrice * item.quantity, settings.currency)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 pt-3 border-t border-white/10 text-xs">
                <div className="flex justify-between text-[#AAB4C3]">
                  <span>Products</span>
                  <span className="font-mono text-white">{formatMoney(productOnlySubtotal, settings.currency)}</span>
                </div>
                {printingSubtotal > 0 && (
                  <div className="flex justify-between text-[#AAB4C3]">
                    <span>Printing</span>
                    <span className="font-mono text-[#8EC5FF]">{formatMoney(printingSubtotal, settings.currency)}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#8EC5FF]">
                    <span>Discount</span>
                    <span className="font-mono">-{formatMoney(discountAmount, settings.currency)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#AAB4C3]">
                  <span>Delivery</span>
                  <span className="font-mono text-white">
                    {shippingFee === 0 ? 'Free' : formatMoney(shippingFee, settings.currency)}
                  </span>
                </div>
                <div className="flex justify-between pt-2.5 border-t border-white/10 text-base font-semibold text-white">
                  <span>Total</span>
                  <span className="font-mono">{formatMoney(total, settings.currency)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Total Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#05070B]/95 border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase text-[#AAB4C3]">Total</p>
          <p className="text-base font-mono font-bold text-white">{formatMoney(total, settings.currency)}</p>
        </div>
        {step < 6 ? (
          <button
            type="button"
            onClick={goNext}
            className="px-5 py-2.5 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.12em]"
          >
            Continue
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleConfirmOrder()}
            disabled={submitting}
            className="px-5 py-2.5 bg-[#1677FF] text-white text-xs font-bold uppercase tracking-[0.12em]"
          >
            {submitting ? 'Saving…' : 'Place Order'}
          </button>
        )}
      </div>
    </div>
  );
}
