import type { OrderStatus, Product, ProductVariant } from './types';

export const OFFICIAL_WHATSAPP_NUMBER = '+94704104377';
export const OFFICIAL_WHATSAPP_DIGITS = '94704104377';
export const OFFICIAL_WHATSAPP_URL = 'https://wa.me/94704104377';

export function formatMoney(amount: number, currency = 'LKR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    if (currency.toUpperCase() === 'LKR') {
      return `LKR ${Math.round(safeAmount).toLocaleString('en-US')}`;
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: currency.toUpperCase() === 'LKR' ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export function getEffectiveProductPrice(
  product: Pick<Product, 'base_price' | 'discount_price'>,
  variant?: Pick<ProductVariant, 'price_override'> | null,
): number {
  if (variant && typeof variant.price_override === 'number' && variant.price_override > 0) {
    return variant.price_override;
  }
  if (
    typeof product.discount_price === 'number' &&
    product.discount_price > 0 &&
    product.discount_price < product.base_price
  ) {
    return product.discount_price;
  }
  return product.base_price;
}

export function getUniqueColors(variants: ProductVariant[]): Array<{ name: string; hex: string }> {
  const seen = new Set<string>();
  const out: Array<{ name: string; hex: string }> = [];
  for (const v of variants) {
    const key = v.color_name.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push({ name: v.color_name, hex: v.color_hex });
    }
  }
  return out;
}

export function calculateDiscountAmount(
  subtotal: number,
  discount: { type: 'percentage' | 'fixed'; value: number; min_order: number; active: boolean } | null,
): number {
  if (!discount || !discount.active) return 0;
  if (subtotal < discount.min_order) return 0;
  if (discount.type === 'percentage') {
    const pct = Math.max(0, Math.min(100, discount.value));
    return Math.round(((subtotal * pct) / 100) * 100) / 100;
  }
  return Math.min(subtotal, Math.max(0, discount.value));
}

export function calculateShippingFee(
  subtotalAfterDiscount: number,
  shippingFee: number,
  freeThreshold: number,
): number {
  if (subtotalAfterDiscount <= 0) return 0;
  if (freeThreshold > 0 && subtotalAfterDiscount >= freeThreshold) return 0;
  return Math.max(0, shippingFee);
}

export interface WhatsAppOrderPayload {
  orderCode: string;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  country: string;
  stateProvince?: string;
  area?: string;
  building?: string;
  apartment?: string;
  deliveryMethodLabel?: string;
  notes?: string;
  currency: string;
  subtotal: number;
  printingTotal?: number;
  discountCode?: string;
  discountAmount: number;
  shippingFee: number;
  total: number;
  items: Array<{
    productName: string;
    designName?: string;
    colorName: string;
    size: string;
    quantity: number;
    unitPrice: number;
    printingCharge?: number;
    customSummary?: string;
    hasFrontArtwork?: boolean;
    hasBackArtwork?: boolean;
    hasSleeveArtwork?: boolean;
  }>;
}

export function buildWhatsAppOrderUrl(
  payload: WhatsAppOrderPayload,
  whatsappNumber = OFFICIAL_WHATSAPP_NUMBER,
): string {
  const digits = whatsappNumber.replace(/\D/g, '') || OFFICIAL_WHATSAPP_DIGITS;
  const fullAddress = [
    payload.addressLine,
    payload.building ? `Bldg: ${payload.building}` : '',
    payload.apartment ? `Apt/Villa: ${payload.apartment}` : '',
    payload.area || '',
    payload.city,
    payload.stateProvince || '',
    payload.country,
  ]
    .filter(Boolean)
    .join(', ');

  const itemLines = payload.items.map((item, idx) => {
    const printingLine =
      item.printingCharge && item.printingCharge > 0
        ? `\n   Printing Charges: ${formatMoney(item.printingCharge * item.quantity, payload.currency)}`
        : '';
    const designLine = item.designName ? `\n   Design: ${item.designName}` : '';
    const customLine = item.customSummary ? `\n   Placement: ${item.customSummary}` : '';
    return `${idx + 1}. Product Name: ${item.productName}${designLine}\n   Colour: ${item.colorName}\n   Size: ${item.size}\n   Quantity: ${item.quantity}\n   Unit Price: ${formatMoney(item.unitPrice, payload.currency)}${printingLine}${customLine}`;
  });

  const hasAnyCustom = payload.items.some(
    (i) => i.hasFrontArtwork || i.hasBackArtwork || i.hasSleeveArtwork || i.customSummary,
  );
  const customSection = hasAnyCustom
    ? [
        ``,
        `CUSTOM DESIGN:`,
        `Front Artwork: ${payload.items.some((i) => i.hasFrontArtwork) ? 'Attached securely with order' : 'None'}`,
        `Back Artwork: ${payload.items.some((i) => i.hasBackArtwork) ? 'Attached securely with order' : 'None'}`,
        `Sleeve Artwork: ${payload.items.some((i) => i.hasSleeveArtwork) ? 'Attached securely with order' : 'None'}`,
      ]
    : [];

  const lines = [
    `FELLOW STREETWEAR ORDER`,
    ``,
    `Order ID: ${payload.orderCode}`,
    `Customer Name: ${payload.customerName}`,
    `Mobile Number: ${payload.customerPhone}`,
    `Delivery Address: ${fullAddress}`,
    payload.deliveryMethodLabel ? `Delivery Method: ${payload.deliveryMethodLabel}` : null,
    payload.notes ? `Instructions: ${payload.notes}` : null,
    ``,
    `PRODUCT DETAILS:`,
    ...itemLines,
    ``,
    `ORDER SUMMARY:`,
    `Subtotal: ${formatMoney(payload.subtotal, payload.currency)}`,
    payload.printingTotal && payload.printingTotal > 0
      ? `Printing Subtotal: ${formatMoney(payload.printingTotal, payload.currency)}`
      : null,
    payload.discountAmount > 0
      ? `Discount${payload.discountCode ? ` (${payload.discountCode})` : ''}: -${formatMoney(payload.discountAmount, payload.currency)}`
      : null,
    `Delivery: ${payload.shippingFee === 0 ? 'Free' : formatMoney(payload.shippingFee, payload.currency)}`,
    `FINAL TOTAL: ${formatMoney(payload.total, payload.currency)}`,
    ...customSection,
    ``,
    `Status: Pending Confirmation (Unpaid). Secure design & print files reference: ${payload.orderCode}. Please confirm availability and payment details.`,
  ].filter((line): line is string => line !== null);

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function shouldRestoreInventoryOnStatusChange(
  previousStatus: OrderStatus,
  nextStatus: OrderStatus,
  alreadyRestored: boolean,
): boolean {
  return previousStatus !== 'Cancelled' && nextStatus === 'Cancelled' && !alreadyRestored;
}

export function shouldDeductInventoryOnStatusChange(
  previousStatus: OrderStatus,
  nextStatus: OrderStatus,
  alreadyRestored: boolean,
): boolean {
  return previousStatus === 'Cancelled' && nextStatus !== 'Cancelled' && alreadyRestored;
}

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateSku(prefix: string, colorName: string, size: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8) || 'FLW';
  const cleanColor = colorName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'BLK';
  const cleanSize = size.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'M';
  return `${cleanPrefix}-${cleanColor}-${cleanSize}`;
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}
