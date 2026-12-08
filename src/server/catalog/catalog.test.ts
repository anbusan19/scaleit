import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OBJECTS, getObject } from './objects.ts';
import { PUZZLES, actualRatio } from './puzzles.ts';

test('objects have positive dimensions, sources and unique ids', () => {
  const ids = new Set<string>();
  for (const obj of OBJECTS) {
    assert.ok(!ids.has(obj.id), `dup ${obj.id}`);
    ids.add(obj.id);
    assert.ok(obj.dimensionM > 0);
    assert.match(obj.sourceUrl, /^https:\/\//);
    assert.ok(obj.sourceNote.length > 0 && obj.license.length > 0);
  }
});

test('every puzzle references known objects and its answer fits the range with margin', () => {
  const ids = new Set<string>();
  for (const pz of PUZZLES) {
    assert.ok(!ids.has(pz.id), `dup puzzle ${pz.id}`);
    ids.add(pz.id);
    assert.ok(pz.referenceId !== pz.targetId);
    getObject(pz.referenceId);
    getObject(pz.targetId);
    const r = actualRatio(pz);
    assert.ok(
      r > pz.minRatio * 1.2 && r < pz.maxRatio / 1.2,
      `${pz.id} ratio ${r} out of range`
    );
    assert.ok(pz.fact.length > 0);
  }
});

test('enough puzzles that a pool shuffle repeats only after two weeks', () => {
  assert.ok(PUZZLES.length >= 70);
});
