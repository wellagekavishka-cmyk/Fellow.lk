import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { calculateShippingFee, formatMoney } from '../shared/utils';
import { GarmentPreview } from './GarmentPreview';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    settings,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const shipping = calculateShippingFee(
    cartSubtotal,
    settings.shippingFee,
    settings.freeShippingThreshold,
  );
  const remainingForFree = Math.max(0, settings.freeShippingThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <button
        type="button"
        aria-label="Close shopping bag backdrop"
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
      />
      <aside className="relative z-10 w-full max-w-md bg-[#05070B] border-l border-white/10 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-white">
              Your Bag
            </h2>
            <p className="text-xs text-[#AAB4C3] tabular-nums">
              {cart.reduce((sum, i) => sum + i.quantity, 0)} item(s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="w-9 h-9 flex items-center justify-center text-[#AAB4C3] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && settings.freeShippingThreshold > 0 && (
          <div className="px-6 py-3 bg-[#080D1C] border-b border-white/[0.06]">
            <p className="text-xs text-[#E8EDF7]/85 mb-2">
              {remainingForFree === 0
                ? 'Complimentary shipping unlocked.'
                : `Add ${formatMoney(remainingForFree, settings.currency)} more for complimentary shipping.`}
            </p>
            <div className="h-1 bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#1677FF] transition-all duration-300"
                style={{
                  width: `${Math.min(100, (cartSubtotal / settings.freeShippingThreshold) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-white/[0.07]">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="text-base text-white font-medium mb-2">Your bag is empty</p>
              <p className="text-sm text-[#AAB4C3] max-w-xs mb-6">
                Explore our heavyweight silhouettes or design your own garment in the 3D customizer.
              </p>
              <div className="flex flex-col gap-3 w-full max-w-[220px]">
                <button
                  type="button"
                  onClick={() => navigate('/collections')}
                  className="bg-white text-[#03040A] text-xs font-semibold tracking-[0.14em] uppercase py-3 hover:bg-[#E8EDF7] transition-colors"
                >
                  Explore Collections
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/customize')}
                  className="border border-white/20 text-white text-xs font-semibold tracking-[0.14em] uppercase py-3 hover:border-[#1677FF] hover:text-[#8EC5FF] transition-colors"
                >
                  Open 3D Customizer
                </button>
              </div>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.key} className="py-5 flex gap-4">
                <div className="w-20 h-24 shrink-0 bg-[#080D1C] overflow-hidden border border-white/[0.06]">
                  <GarmentPreview
                    colorHex={item.colorHex}
                    motif={item.motifKey}
                    side="front"
                    photoUrl={
                      item.customization?.frontPrintUrl &&
                      !item.customization.frontPrintUrl.startsWith('/api/media/private/')
                        ? item.customization.frontPrintUrl
                        : undefined
                    }
                    alt={item.name}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-white leading-snug line-clamp-2">
                        {item.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-[#AAB4C3] hover:text-red-400 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#AAB4C3] mt-1">
                      {item.colorName} <span aria-hidden="true">·</span> Size {item.size}
                    </p>
                    {item.customization && (
                      <p className="text-[11px] text-[#8EC5FF] mt-1 line-clamp-2">
                        Custom 3D: {item.customization.summary}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-white/15">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#E8EDF7] hover:bg-white/5"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono tabular-nums text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-[#E8EDF7] hover:bg-white/5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-mono tabular-nums text-white">
                      {formatMoney(item.unitPrice * item.quantity, settings.currency)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 bg-[#080D1C] border-t border-white/10 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#AAB4C3]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-white">
                  {formatMoney(cartSubtotal, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#AAB4C3]">
                <span>Estimated Shipping</span>
                <span className="font-mono tabular-nums text-white">
                  {shipping === 0 ? 'Free' : formatMoney(shipping, settings.currency)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10 font-semibold text-white">
                <span>Total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(cartSubtotal + shipping, settings.currency)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full bg-[#1677FF] hover:bg-[#246BFF] text-white text-xs font-semibold tracking-[0.16em] uppercase py-4 transition-colors"
            >
              Proceed to WhatsApp Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
