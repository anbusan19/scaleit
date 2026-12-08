import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreRound,
  percentError,
  totalScore,
  MAX_TOTAL_SCORE,
} from './scoring.ts';

test('exact match scores 100', () => {
  assert.equal(scoreRound(3.056, 3.056), 100);
});

test('within 2% tolerance scores 100', () => {
  assert.equal(scoreRound(1.02, 1), 100);
  assert.equal(scoreRound(1 / 1.02, 1), 100);
});

test('reciprocal errors score equally', () => {
  for (const f of [1.1, 1.5, 1.9, 2]) {
    assert.equal(scoreRound(3 * f, 3), scoreRound(3 / f, 3));
  }
});

test('score decreases as error grows', () => {
  assert.ok(scoreRound(1.2, 1) > scoreRound(1.5, 1));
});

test('factor-of-two beyond tolerance clamps to zero', () => {
  assert.equal(scoreRound(2.1, 1), 0);
  assert.equal(scoreRound(100, 1), 0);
  assert.equal(scoreRound(0.001, 1), 0);
});

test('invalid input throws', () => {
  for (const [g, a] of [
    [0, 1],
    [-1, 1],
    [1, 0],
    [NaN, 1],
    [1, Infinity],
  ] as const) {
    assert.throws(() => scoreRound(g, a), /Invalid ratio/);
  }
});

test('percentError is signed', () => {
  assert.equal(percentError(1.5, 1), 50);
  assert.equal(percentError(0.5, 1), -50);
});

test('five perfect rounds total the maximum', () => {
  assert.equal(totalScore([100, 100, 100, 100, 100]), MAX_TOTAL_SCORE);
  assert.equal(MAX_TOTAL_SCORE, 500);
});
