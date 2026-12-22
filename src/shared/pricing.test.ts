import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRICING_CONFIG,
  calculateCustomGarmentPrice,
  calculateDeliveryMethodFee,
  clampToPrintBounds,
  getPrintAreaSpec,
} from './pricing';
import type { CustomLayer } from './types';

function makeLayer(partial: Partial<CustomLayer>): CustomLayer {
  return {
    id: partial.id || 'l1',
    type: partial.type || 'text',
    area: partial.area || 'full_front',
    side: partial.side || 'front',
    x: 0.5,
    y: 0.5,
    scale: 1,
    rotation: 0,
    opacity: 1,
    visible: true,
    ...partial,
  };
}

test('calculateCustomGarmentPrice computes base + front + back + sleeve + qty tier cleanly', () => {
  const breakdown = calculateCustomGarmentPrice({
    config: DEFAULT_PRICING_CONFIG,
    size: 'XXL',
    colorName: 'Black',
    fabricId: 'heavy-320',
    printMethod: 'DTG',
    layers: [
      makeLayer({ id: 'f1', side: 'front', area: 'full_front' }),
      makeLayer({ id: 'b1', side: 'back', area: 'full_back' }),
      makeLayer({ id: 'ls1', side: 'left_sleeve', area: 'left_sleeve' }),
    ],
    quantity: 3,
  });

  // Base 2950 + XXL 300 + Heavy 320gsm 750 = 4000
  assert.equal(breakdown.unitBaseTotal, 4000);
  // Front 450 + Back 550 + Left sleeve 300 = 1300
  assert.equal(breakdown.unitPrintingTotal, 1300);
  assert.equal(breakdown.unitTotal, 5300);
  assert.equal(breakdown.productSubtotal, 12000);
  assert.equal(breakdown.printingSubtotal, 3900);
  assert.equal(breakdown.grossSubtotal, 15900);
  // 3+ tier => 5% off
  assert.equal(breakdown.quantityDiscountPct, 5);
  assert.equal(breakdown.quantityDiscount, 795);
  assert.equal(breakdown.netSubtotal, 15105);
});

test('hidden layers do not incur printing charges', () => {
  const breakdown = calculateCustomGarmentPrice({
    config: DEFAULT_PRICING_CONFIG,
    size: 'M',
    colorName: 'White',
    layers: [
      makeLayer({ id: 'f1', side: 'front', area: 'center_chest', visible: true }),
      makeLayer({ id: 'b1', side: 'back', area: 'full_back', visible: false }),
    ],
    quantity: 1,
  });

  assert.equal(breakdown.frontPrintFee, 450);
  assert.equal(breakdown.backPrintFee, 0);
  assert.equal(breakdown.unitPrintingTotal, 450);
  assert.equal(breakdown.activeSides.length, 1);
});

test('additional print zones on same side add additionalAreaFee', () => {
  const breakdown = calculateCustomGarmentPrice({
    config: DEFAULT_PRICING_CONFIG,
    size: 'L',
    colorName: 'Navy',
    layers: [
      makeLayer({ id: 'f1', side: 'front', area: 'left_chest' }),
      makeLayer({ id: 'f2', side: 'front', area: 'lower_front' }),
    ],
    quantity: 1,
  });

  assert.equal(breakdown.activeAreaCount, 2);
  assert.equal(breakdown.additionalAreaFee, 150);
  assert.equal(breakdown.unitPrintingTotal, 450 + 150);
});

test('calculateDeliveryMethodFee handles freeOver and pickup methods', () => {
  const std = DEFAULT_PRICING_CONFIG.deliveryMethods.find((m) => m.id === 'standard-lk')!;
  const pickup = DEFAULT_PRICING_CONFIG.deliveryMethods.find((m) => m.id === 'studio-pickup')!;
  const intl = DEFAULT_PRICING_CONFIG.deliveryMethods.find((m) => m.id === 'international-dhl')!;

  assert.equal(calculateDeliveryMethodFee(5000, std), 450);
  assert.equal(calculateDeliveryMethodFee(12000, std), 0);
  assert.equal(calculateDeliveryMethodFee(5000, pickup), 0);
  assert.equal(calculateDeliveryMethodFee(50000, intl), 4500);
});

test('clampToPrintBounds constrains coordinates inside zone', () => {
  const spec = getPrintAreaSpec('left_chest');
  const clamped = clampToPrintBounds(0.99, 0.01, spec.bounds);
  assert.ok(clamped.x <= spec.bounds.x + spec.bounds.w);
  assert.ok(clamped.y >= spec.bounds.y);
});

test('back_neck placement resolves to back side and calculates pricing accurately', () => {
  const spec = getPrintAreaSpec('back_neck');
  assert.equal(spec.id, 'back_neck');
  assert.equal(spec.side, 'back');
  assert.equal(spec.label, 'Back Neck Logo');

  const breakdown = calculateCustomGarmentPrice({
    config: DEFAULT_PRICING_CONFIG,
    size: 'L',
    colorName: 'Black',
    layers: [makeLayer({ id: 'bn1', side: 'back', area: 'back_neck' })],
    quantity: 1,
  });

  assert.equal(breakdown.backPrintFee, 550);
  assert.equal(breakdown.unitPrintingTotal, 550);
  assert.deepEqual(breakdown.activeSides, ['back']);
});
