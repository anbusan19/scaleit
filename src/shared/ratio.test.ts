import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sliderToRatio, ratioToSlider } from './ratio.ts';

test('endpoints map to min and max', () => {
  assert.ok(Math.abs(sliderToRatio(0, 0.1, 10) - 0.1) < 1e-12);
  assert.ok(Math.abs(sliderToRatio(1000, 0.1, 10) - 10) < 1e-9);
});

test('midpoint is geometric mean (ratio 1 for 0.1-10)', () => {
  assert.ok(Math.abs(sliderToRatio(500, 0.1, 10) - 1) < 1e-9);
});

test('round trip', () => {
  for (const r of [0.2, 1, 3.056, 7]) {
    assert.ok(
      Math.abs(sliderToRatio(ratioToSlider(r, 0.1, 10), 0.1, 10) - r) < 1e-9
    );
  }
});
