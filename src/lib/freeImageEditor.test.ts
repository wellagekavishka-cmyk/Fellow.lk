import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildCanvasFilter,
  computeCropSourceRect,
  computeOutputDimensions,
} from './freeImageEditor.ts';

test('buildCanvasFilter combines brightness, contrast, saturation, and preset cleanly', () => {
  const f = buildCanvasFilter({ brightness: 120, contrast: 130, saturation: 90, filter: 'bw' });
  assert.equal(f, 'brightness(120%) contrast(130%) saturate(90%) grayscale(100%)');

  const clamped = buildCanvasFilter({ brightness: 999, contrast: 10, saturation: -5, filter: 'none' });
  assert.equal(clamped, 'brightness(180%) contrast(50%) saturate(0%)');
});

test('computeOutputDimensions handles crop aspects and maxOutputPx resizing', () => {
  const sq = computeOutputDimensions(2000, 1000, '1:1', 0);
  assert.deepEqual(sq, { width: 1000, height: 1000 });

  const resized = computeOutputDimensions(1200, 1500, '4:5', 1600);
  assert.deepEqual(resized, { width: 1280, height: 1600 });

  const capped = computeOutputDimensions(4000, 3000, 'original', 0);
  assert.deepEqual(capped, { width: 2400, height: 1800 });
});

test('computeCropSourceRect clamps zoom and pan inside source image bounds', () => {
  const centered = computeCropSourceRect(1000, 1000, 1, 2, 0, 0);
  assert.deepEqual(centered, { sx: 250, sy: 250, sw: 500, sh: 500 });

  const panned = computeCropSourceRect(1000, 1000, 1, 2, 200, -200);
  assert.deepEqual(panned, { sx: 0, sy: 500, sw: 500, sh: 500 });
});
