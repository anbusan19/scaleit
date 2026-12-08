import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeLayout, type ShapeSpec } from './layout.ts';

const person: ShapeSpec = { w: 40, h: 100, axis: 'height' };
const giraffe: ShapeSpec = { w: 70, h: 100, axis: 'height' };
const whale: ShapeSpec = { w: 100, h: 25, axis: 'width' };
const base = { width: 360, height: 300, padding: 16, gap: 24 };
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);

test('common scale preserves the guessed ratio between heights', () => {
  const l = computeLayout({
    ...base,
    reference: person,
    targetShape: giraffe,
    ratios: [3],
  });
  close(l.targets[0]!.h / l.reference.h, 3);
});

test('shapes keep their aspect ratio', () => {
  const l = computeLayout({
    ...base,
    reference: person,
    targetShape: giraffe,
    ratios: [2],
  });
  close(l.reference.w / l.reference.h, 0.4);
  close(l.targets[0]!.w / l.targets[0]!.h, 0.7);
});

test('width-axis target length scales by ratio and keeps aspect', () => {
  const l = computeLayout({
    ...base,
    reference: person,
    targetShape: whale,
    ratios: [14],
  });
  close(l.targets[0]!.w / l.reference.h, 14);
  close(l.targets[0]!.h / l.targets[0]!.w, 0.25);
});

test('no clipping at slider limits (0.1 and 10 and 1000)', () => {
  for (const ratio of [0.1, 1, 10, 1000]) {
    const l = computeLayout({
      ...base,
      reference: person,
      targetShape: giraffe,
      ratios: [ratio],
    });
    for (const b of [l.reference, ...l.targets]) {
      assert.ok(
        b.x >= -1e-6 && b.x + b.w <= base.width + 1e-6,
        `x clip at ${ratio}`
      );
      assert.ok(
        b.y >= -1e-6 && b.y + b.h <= base.height + 1e-6,
        `y clip at ${ratio}`
      );
    }
    close(l.reference.y + l.reference.h, l.baselineY);
    close(l.targets[0]!.y + l.targets[0]!.h, l.baselineY);
  }
});

test('reveal overlay: guess and actual share scale and baseline', () => {
  const l = computeLayout({
    ...base,
    reference: person,
    targetShape: giraffe,
    ratios: [2, 3.056],
  });
  close(l.targets[1]!.h / l.targets[0]!.h, 3.056 / 2);
  close(l.targets[0]!.y + l.targets[0]!.h, l.targets[1]!.y + l.targets[1]!.h);
});

test('target does not overlap reference', () => {
  const l = computeLayout({
    ...base,
    reference: person,
    targetShape: giraffe,
    ratios: [10],
  });
  assert.ok(l.targets[0]!.x >= l.reference.x + l.reference.w);
});
