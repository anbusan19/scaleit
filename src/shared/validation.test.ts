import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isChallengeId,
  isRoundIndex,
  isRatio,
  isRequestId,
} from './validation.ts';

test('challengeId', () => {
  assert.ok(isChallengeId('2026-12-08'));
  for (const bad of ['2026-13-01', '2026-02-30', '26-12-08', '', 5, null])
    assert.ok(!isChallengeId(bad));
});

test('roundIndex', () => {
  for (const ok of [0, 4]) assert.ok(isRoundIndex(ok));
  for (const bad of [-1, 5, 1.5, '1', NaN]) assert.ok(!isRoundIndex(bad));
});

test('ratio', () => {
  assert.ok(isRatio(3.1));
  for (const bad of [0, -1, NaN, Infinity, '2', 1e9]) assert.ok(!isRatio(bad));
});

test('requestId', () => {
  assert.ok(isRequestId('abcd1234-xyz'));
  for (const bad of ['short', 'has space!!!', 7, 'a'.repeat(65)])
    assert.ok(!isRequestId(bad));
});
