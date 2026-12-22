import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useStore } from '../../lib/store';
import { GARMENT_SIZES, type DeliveryMethod, type PrintMethod, type StoreSettings } from '../../shared/types';
import { normalizePricingConfig } from '../../shared/pricing';

interface AdminPricingTabProps {
  settings: StoreSettings;
  onSaved: () => Promise<void>;
}

export function AdminPricingTab({ settings, onSaved }: AdminPricingTabProps) {
  const { notify } = useStore();
  const [currency, setCurrency] = useState(settings.currency || 'LKR');
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber || '+94704104377');
  const [config, setConfig] = useState(() => normalizePricingConfig(settings.pricingConfig, settings.customizerPrice));
  const [saving, setSaving] = useState(false);

  const toggleSize = (size: string) => {
    setConfig((prev) => {
      const has = prev.enabledSizes.includes(size);
      const next = has ? prev.enabledSizes.filter((s) => s !== size) : [...prev.enabledSizes, size];
      if (next.length === 0) return prev;
      return { ...prev, enabledSizes: next };
    });
  };

  const updateDeliveryMethod = (idx: number, patch: Partial<DeliveryMethod>) => {
    setConfig((prev) => ({
      ...prev,
      deliveryMethods: prev.deliveryMethods.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const addDeliveryMethod = () => {
    setConfig((prev) => ({
      ...prev,
      deliveryMethods: [
        ...prev.deliveryMethods,
        {
          id: `delivery-${Date.now()}`,
          label: 'New Courier Option',
          description: 'Tracked doorstep delivery',
          fee: 500,
          freeOver: 0,
          eta: '3–5 business days',
          active: true,
        },
      ],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          currency: currency.trim().toUpperCase() || 'LKR',
          whatsappNumber: whatsappNumber.trim(),
          customizerPrice: Number(config.baseCustomPrice) || 2950,
          pricingConfig: config,
        }),
      });
      await onSaved();
      notify('Smart pricing & delivery settings saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save pricing settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">Smart Pricing & Delivery Rules</h2>
          <p className="text-xs text-[#AAB4C3] mt-1">
            All custom garment quotes and checkout totals use these values authoritatively on the server.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="px-5 py-2.5 bg-[#1677FF] hover:bg-[#246BFF] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Pricing Rules'}
        </button>
      </div>

      {/* Store Currency & WhatsApp */}
      <section className="bg-[#05070B] border border-white/10 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[11px] font-mono uppercase text-[#8EC5FF] mb-1.5">Currency Code</label>
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            className="w-full bg-[#080D1C] border border-white/15 px-3 py-2 text-sm text-white font-mono"
          />
        </div>
        <div>
          <label className="block text-[11px] font-mono uppercase text-[#8EC5FF] mb-1.5">Official WhatsApp Number</label>
          <input
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            className="w-full bg-[#080D1C] border border-white/15 px-3 py-2 text-sm text-white font-mono"
          />
        </div>
      </section>

      {/* Base & Print Area Fees */}
      <section className="bg-[#05070B] border border-white/10 p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Custom T-Shirt & Print Fees</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { key: 'baseCustomPrice', label: 'Base Custom Tee Price' },
            { key: 'frontPrintFee', label: 'Front Print Fee' },
            { key: 'backPrintFee', label: 'Back Print Fee' },
            { key: 'leftSleevePrintFee', label: 'Left Sleeve Fee' },
            { key: 'rightSleevePrintFee', label: 'Right Sleeve Fee' },
            { key: 'additionalAreaFee', label: 'Extra Zone Fee (same side)' },
          ].map((field) => (
            <label key={field.key} className="block text-[11px] text-[#AAB4C3]">
              {field.label}
              <input
                type="number"
                min={0}
                value={Number(config[field.key as keyof typeof config] || 0)}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    [field.key]: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="mt-1 w-full bg-[#080D1C] border border-white/15 px-3 py-2 text-sm text-white font-mono"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Print Method Surcharges */}
      <section className="bg-[#05070B] border border-white/10 p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Print Method Surcharges</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(['DTG', 'Screen Print', 'Embroidery'] as PrintMethod[]).map((pm) => (
            <label key={pm} className="block text-[11px] text-[#AAB4C3]">
              {pm}
              <input
                type="number"
                min={0}
                value={config.printMethodSurcharges?.[pm] ?? 0}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    printMethodSurcharges: {
                      ...prev.printMethodSurcharges,
                      [pm]: Math.max(0, Number(e.target.value) || 0),
                    },
                  }))
                }
                className="mt-1 w-full bg-[#080D1C] border border-white/15 px-3 py-2 text-sm text-white font-mono"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Sizes Enabled & Size Surcharges */}
      <section className="bg-[#05070B] border border-white/10 p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Enabled Sizes & Surcharges</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
          {GARMENT_SIZES.map((s) => {
            const enabled = config.enabledSizes.includes(s);
            return (
              <div key={s} className={`border p-2.5 space-y-2 ${enabled ? 'border-[#1677FF]/50 bg-[#080D1C]' : 'border-white/10 opacity-50'}`}>
                <label className="flex items-center gap-2 text-xs font-mono text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => toggleSize(s)}
                    className="accent-[#1677FF]"
                  />
                  {s}
                </label>
                <input
                  type="number"
                  min={0}
                  value={config.sizeSurcharges?.[s] ?? 0}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      sizeSurcharges: {
                        ...prev.sizeSurcharges,
                        [s]: Math.max(0, Number(e.target.value) || 0),
                      },
                    }))
                  }
                  placeholder="+0"
                  className="w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs font-mono text-white"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Fabric Options */}
      <section className="bg-[#05070B] border border-white/10 p-5 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Fabric Tiers</h3>
        <div className="space-y-3">
          {config.fabricOptions.map((fab, idx) => (
            <div key={fab.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#080D1C] border border-white/10 p-3">
              <input
                value={fab.label}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fabricOptions: prev.fabricOptions.map((f, i) => (i === idx ? { ...f, label: e.target.value } : f)),
                  }))
                }
                className="sm:col-span-5 bg-[#03040A] border border-white/15 px-2.5 py-1.5 text-xs text-white"
              />
              <input
                value={fab.description}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fabricOptions: prev.fabricOptions.map((f, i) => (i === idx ? { ...f, description: e.target.value } : f)),
                  }))
                }
                className="sm:col-span-5 bg-[#03040A] border border-white/15 px-2.5 py-1.5 text-xs text-[#AAB4C3]"
              />
              <input
                type="number"
                min={0}
                value={fab.surcharge}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    fabricOptions: prev.fabricOptions.map((f, i) =>
                      i === idx ? { ...f, surcharge: Math.max(0, Number(e.target.value) || 0) } : f,
                    ),
                  }))
                }
                className="sm:col-span-2 bg-[#03040A] border border-white/15 px-2.5 py-1.5 text-xs font-mono text-white"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Quantity Discount Tiers */}
      <section className="bg-[#05070B] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Quantity Discount Tiers</h3>
          <button
            type="button"
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                quantityTiers: [...prev.quantityTiers, { minQty: 20, percentOff: 18, label: '20+ pieces (18% off)' }],
              }))
            }
            className="text-xs text-[#8EC5FF] hover:text-white inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Tier
          </button>
        </div>
        <div className="space-y-2">
          {config.quantityTiers.map((tier, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#080D1C] border border-white/10 p-2.5">
              <label className="col-span-3 text-[10px] text-[#AAB4C3]">
                Min Qty
                <input
                  type="number"
                  min={2}
                  value={tier.minQty}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      quantityTiers: prev.quantityTiers.map((t, i) =>
                        i === idx ? { ...t, minQty: Math.max(2, Number(e.target.value) || 2) } : t,
                      ),
                    }))
                  }
                  className="mt-0.5 w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs font-mono text-white"
                />
              </label>
              <label className="col-span-3 text-[10px] text-[#AAB4C3]">
                % Off
                <input
                  type="number"
                  min={1}
                  max={70}
                  value={tier.percentOff}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      quantityTiers: prev.quantityTiers.map((t, i) =>
                        i === idx ? { ...t, percentOff: Math.max(0, Math.min(70, Number(e.target.value) || 0)) } : t,
                      ),
                    }))
                  }
                  className="mt-0.5 w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs font-mono text-white"
                />
              </label>
              <label className="col-span-5 text-[10px] text-[#AAB4C3]">
                Label
                <input
                  value={tier.label}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      quantityTiers: prev.quantityTiers.map((t, i) =>
                        i === idx ? { ...t, label: e.target.value } : t,
                      ),
                    }))
                  }
                  className="mt-0.5 w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs text-white"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    quantityTiers: prev.quantityTiers.filter((_, i) => i !== idx),
                  }))
                }
                className="col-span-1 text-[#AAB4C3] hover:text-red-400 flex justify-center pt-3"
                aria-label="Remove tier"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Delivery Methods */}
      <section className="bg-[#05070B] border border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-[0.14em] text-[#8EC5FF]">Delivery Methods</h3>
          <button
            type="button"
            onClick={addDeliveryMethod}
            className="text-xs text-[#8EC5FF] hover:text-white inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Method
          </button>
        </div>
        <div className="space-y-3">
          {config.deliveryMethods.map((m, idx) => (
            <div key={m.id} className="bg-[#080D1C] border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <input
                  value={m.label}
                  onChange={(e) => updateDeliveryMethod(idx, { label: e.target.value })}
                  className="flex-1 bg-[#03040A] border border-white/15 px-2.5 py-1.5 text-sm font-medium text-white"
                />
                <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#AAB4C3]">
                  <input
                    type="checkbox"
                    checked={m.active !== false}
                    onChange={(e) => updateDeliveryMethod(idx, { active: e.target.checked })}
                    className="accent-[#1677FF]"
                  />
                  Active
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      deliveryMethods: prev.deliveryMethods.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-[#AAB4C3] hover:text-red-400 p-1"
                  aria-label="Delete delivery method"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <input
                value={m.description}
                onChange={(e) => updateDeliveryMethod(idx, { description: e.target.value })}
                placeholder="Description"
                className="w-full bg-[#03040A] border border-white/15 px-2.5 py-1.5 text-xs text-[#AAB4C3]"
              />
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[10px] text-[#AAB4C3]">
                  Fee ({currency})
                  <input
                    type="number"
                    min={0}
                    value={m.fee}
                    onChange={(e) => updateDeliveryMethod(idx, { fee: Math.max(0, Number(e.target.value) || 0) })}
                    className="mt-0.5 w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs font-mono text-white"
                  />
                </label>
                <label className="text-[10px] text-[#AAB4C3]">
                  Free Over (0 = off)
                  <input
                    type="number"
                    min={0}
                    value={m.freeOver}
                    onChange={(e) => updateDeliveryMethod(idx, { freeOver: Math.max(0, Number(e.target.value) || 0) })}
                    className="mt-0.5 w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs font-mono text-white"
                  />
                </label>
                <label className="text-[10px] text-[#AAB4C3]">
                  ETA
                  <input
                    value={m.eta}
                    onChange={(e) => updateDeliveryMethod(idx, { eta: e.target.value })}
                    className="mt-0.5 w-full bg-[#03040A] border border-white/15 px-2 py-1 text-xs text-white"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
