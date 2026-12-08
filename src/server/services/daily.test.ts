import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  selectPuzzleIds,
  challengeNumber,
  utcDate,
  dayIndex,
} from './daily.ts';

test('challenge numbering starts at 1 on launch date', () => {
  assert.equal(challengeNumber('2026-12-08'), 1);
  assert.equal(challengeNumber('2026-12-09'), 2);
  assert.equal(dayIndex('2027-01-01'), 24);
});

test('utcDate formats UTC date', () => {
  assert.equal(utcDate(new Date('2026-12-08T23:59:59Z')), '2026-12-08');
});

test('same date gives same five distinct puzzles', () => {
  const a = selectPuzzleIds('2026-12-10');
  assert.deepEqual(a, selectPuzzleIds('2026-12-10'));
  assert.equal(a.length, 5);
  assert.equal(new Set(a).size, 5);
});

test('consecutive days differ and do not repeat within an epoch', () => {
  const d1 = selectPuzzleIds('2026-12-08');
  const d2 = selectPuzzleIds('2026-12-09');
  const d3 = selectPuzzleIds('2026-12-10');
  assert.notDeepEqual(d1, d2);
  assert.equal(new Set([...d1, ...d2, ...d3]).size, 15);
});

test('invalid date rejected', () => {
  assert.throws(() => selectPuzzleIds('nope'));
});
