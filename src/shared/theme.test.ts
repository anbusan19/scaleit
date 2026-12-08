import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  themeForDate,
  isThemeId,
  secondsUntilNextUtcDay,
  dayIndex,
  ditherIntensity,
  isDitherPref,
} from './theme.ts';

test('launch day uses Sunday Morning and themes rotate daily', () => {
  assert.equal(themeForDate('2026-12-08'), 'sunday-morning');
  assert.equal(themeForDate('2026-12-09'), 'botanical');
  assert.equal(themeForDate('2026-12-10'), 'soft-retro');
  assert.equal(themeForDate('2026-12-11'), 'daydream');
  assert.equal(themeForDate('2026-12-12'), 'sunday-morning');
});

test('dates before launch still map to a valid theme', () => {
  assert.ok(isThemeId(themeForDate('2026-12-01')));
  assert.equal(dayIndex('2026-12-07'), -1);
});

test('isThemeId', () => {
  assert.ok(isThemeId('daydream'));
  assert.ok(!isThemeId('neon'));
});

test('countdown to next UTC midnight', () => {
  assert.equal(secondsUntilNextUtcDay(new Date('2026-12-08T23:59:30Z')), 30);
  assert.equal(secondsUntilNextUtcDay(new Date('2026-12-08T00:00:00Z')), 86400);
});

test('dither intensity: off hides, dark is calmer than light on the home screen', () => {
  assert.equal(ditherIntensity('off', 'home', 'light'), null);
  assert.equal(ditherIntensity('auto', 'app', 'light'), 1);
  const light = ditherIntensity('auto', 'home', 'light')!;
  const dark = ditherIntensity('auto', 'home', 'dark')!;
  assert.ok(dark < light && dark > 1);
  assert.ok(
    ditherIntensity('vivid', 'app', 'dark')! >
      ditherIntensity('calm', 'app', 'dark')!
  );
  assert.ok(isDitherPref('vivid') && !isDitherPref('loud'));
});
