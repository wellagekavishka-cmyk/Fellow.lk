import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluatePrintQuality } from './printQuality.ts';

test('evaluatePrintQuality reports vector layers as 300 DPI print ready', () => {
  const result = evaluatePrintQuality({
    widthPx: 0,
    heightPx: 0,
    side: 'front',
    isVector: true,
  });
  assert.equal(result.level, 'excellent');
  assert.equal(result.estimatedDpi, 300);
  assert.equal(result.label, 'Vector Print Ready');
});

test('evaluatePrintQuality warns honestly on low resolution artwork', () => {
  const result = evaluatePrintQuality({
    widthPx: 400,
    heightPx: 400,
    side: 'front',
    scale: 1,
    hasTransparency: false,
  });
  assert.equal(result.level, 'low');
  assert.ok(result.estimatedDpi < 120);
  assert.match(result.label, /Low Resolution/);
});

test('evaluatePrintQuality classifies medium DPI as acceptable soft edge', () => {
  const result = evaluatePrintQuality({
    widthPx: 1800,
    heightPx: 1800,
    side: 'back',
    scale: 1,
    hasTransparency: true,
  });
  assert.equal(result.level, 'warning');
  assert.equal(result.estimatedDpi, 144);
  assert.equal(result.hasTransparency, true);
});

test('evaluatePrintQuality upgrades sleeve prints and high-res uploads to good/excellent', () => {
  const sleeveResult = evaluatePrintQuality({
    widthPx: 1200,
    heightPx: 1200,
    side: 'left_sleeve',
    scale: 0.9,
  });
  assert.equal(sleeveResult.level, 'excellent');
  assert.ok(sleeveResult.estimatedDpi >= 260);

  const frontResult = evaluatePrintQuality({
    widthPx: 2400,
    heightPx: 2400,
    side: 'front',
    scale: 1,
  });
  assert.equal(frontResult.level, 'good');
});
