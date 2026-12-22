import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppOrderUrl,
  calculateDiscountAmount,
  calculateShippingFee,
  escapeCsvCell,
  formatMoney,
  generateSku,
  getEffectiveProductPrice,
  isSafeMediaUrl,
  OFFICIAL_WHATSAPP_NUMBER,
  sanitizeSlug,
  shouldDeductInventoryOnStatusChange,
  shouldRestoreInventoryOnStatusChange,
} from './utils';

test('formatMoney renders LKR cleanly with tabular formatting', () => {
  assert.equal(formatMoney(5900, 'LKR'), 'LKR 5,900');
  assert.equal(formatMoney(0, 'LKR'), 'LKR 0');
});

test('effective price respects variant override then discount then base', () => {
  assert.equal(getEffectiveProductPrice({ base_price: 6000, discount_price: 4900 }, null), 4900);
  assert.equal(
    getEffectiveProductPrice({ base_price: 6000, discount_price: 4900 }, { price_override: 6500 }),
    6500,
  );
  assert.equal(getEffectiveProductPrice({ base_price: 6000, discount_price: null }, null), 6000);
});

test('discount and shipping calculations handle min order and free threshold', () => {
  assert.equal(
    calculateDiscountAmount(10000, { type: 'percentage', value: 10, min_order: 5000, active: true }),
    1000,
  );
  assert.equal(
    calculateDiscountAmount(3000, { type: 'percentage', value: 10, min_order: 5000, active: true }),
    0,
  );
  assert.equal(
    calculateDiscountAmount(2000, { type: 'fixed', value: 5000, min_order: 0, active: true }),
    2000,
  );
  assert.equal(calculateShippingFee(9000, 450, 12000), 450);
  assert.equal(calculateShippingFee(15000, 450, 12000), 0);
});

test('WhatsApp order URL uses official +94704104377 and includes all order details', () => {
  const url = buildWhatsAppOrderUrl(
    {
      orderCode: 'FLW-2026-1001',
      customerName: 'Nimal Perera',
      customerPhone: '+94771234567',
      addressLine: '42 Galle Road',
      city: 'Colombo',
      country: 'Sri Lanka',
      currency: 'LKR',
      subtotal: 11800,
      discountCode: 'FELLOW10',
      discountAmount: 1180,
      shippingFee: 0,
      total: 10620,
      items: [
        {
          productName: 'FELLOW Original Logo Tee',
          colorName: 'Midnight Navy',
          size: 'L',
          quantity: 2,
          unitPrice: 5900,
          customSummary: 'Back text: COLOMBO',
        },
      ],
    },
    OFFICIAL_WHATSAPP_NUMBER,
  );

  assert.ok(url.startsWith('https://wa.me/94704104377?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.match(decoded, /FLW-2026-1001/);
  assert.match(decoded, /Midnight Navy/);
  assert.match(decoded, /LKR 10,620/);
  assert.match(decoded, /Pending Confirmation \(Unpaid\)/);
  assert.match(decoded, /Back text: COLOMBO/);
});

test('inventory restoration logic only restores once on cancel and re-deducts on reinstate', () => {
  assert.equal(shouldRestoreInventoryOnStatusChange('Confirmed', 'Cancelled', false), true);
  assert.equal(shouldRestoreInventoryOnStatusChange('Confirmed', 'Cancelled', true), false);
  assert.equal(shouldRestoreInventoryOnStatusChange('Cancelled', 'Cancelled', false), false);
  assert.equal(shouldDeductInventoryOnStatusChange('Cancelled', 'Confirmed', true), true);
  assert.equal(shouldDeductInventoryOnStatusChange('Confirmed', 'Shipped', false), false);
});

test('URL sanitizer, slugger, SKU builder, and CSV escaping', () => {
  assert.equal(isSafeMediaUrl('/api/media/abc.png'), true);
  assert.equal(isSafeMediaUrl('https://cdn.example.com/v.mp4'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('//evil.example.com/x'), false);
  assert.equal(sanitizeSlug('Tokyo Midnight Wave Tee!'), 'tokyo-midnight-wave-tee');
  assert.equal(generateSku('FLW-ORIG', 'Navy Blue', 'XXL'), 'FLWORIG-NAV-XXL');
  assert.equal(escapeCsvCell('Colombo, "LK"'), '"Colombo, ""LK"""');
});
