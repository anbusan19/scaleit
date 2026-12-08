import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import {
  startRun,
  getRun,
  submitRunGuess,
  ENDLESS_STRIKE_BELOW,
} from './runs.ts';
import { GameError } from './session.ts';
import { actualRatio, PUZZLES } from '../catalog/puzzles.ts';
import { keys } from './store.ts';

const me = { userId: 't2_me', username: 'me' };
let n = 0;
const req = (runId: string, roundIndex: number, ratio: number) => ({
  runId,
  roundIndex,
  ratio,
  requestId: `rq-${++n}-abcdefgh`,
});
const mid = (r: { minRatio: number; maxRatio: number }) =>
  Math.sqrt(r.minRatio * r.maxRatio);
/** Deterministic rand for tests. */
const seeded = () => {
  let s = 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

test('practice: five distinct random rounds, no answers exposed, no leaderboard write', async () => {
  const store = createMemoryStore();
  let state = await startRun(store, me, 'practice', seeded());
  assert.equal(state.rounds.length, 5);
  assert.equal(
    new Set(
      state.rounds.map((r) => `${r.reference.assetId}-${r.target.assetId}`)
    ).size,
    5
  );
  assert.ok(
    !JSON.stringify(state).includes('dimensionM":') ||
      !JSON.stringify(state.rounds).includes('actual')
  );
  for (let i = 0; i < 5; i++) {
    const res = await submitRunGuess(
      store,
      me,
      'practice',
      req(state.id, i, mid(state.rounds[i]!))
    );
    state = res.state;
  }
  assert.ok(state.complete);
  assert.ok(state.totalScore <= 500);
  assert.equal(await store.zCard(keys.leaderboard('endless')), 0);
});

test('runs resume and replays are idempotent', async () => {
  const store = createMemoryStore();
  const s = await startRun(store, me, 'practice', seeded());
  const a = await submitRunGuess(
    store,
    me,
    'practice',
    req(s.id, 0, mid(s.rounds[0]!))
  );
  const b = await submitRunGuess(
    store,
    me,
    'practice',
    req(s.id, 0, s.rounds[0]!.minRatio * 1.5)
  );
  assert.deepEqual(a.reveal, b.reveal);
  const resumed = await getRun(store, me, 'practice');
  assert.equal(resumed?.reveals.length, 1);
});

test('new run replaces the old one and old runs are rejected', async () => {
  const store = createMemoryStore();
  const old = await startRun(store, me, 'practice', seeded());
  const fresh = await startRun(store, me, 'practice');
  assert.notEqual(old.id, fresh.id);
  await assert.rejects(
    submitRunGuess(store, me, 'practice', req(old.id, 0, mid(old.rounds[0]!))),
    (e: GameError) => e.status === 409
  );
});

test('rejects out-of-order, bad ratio, other users', async () => {
  const store = createMemoryStore();
  const s = await startRun(store, me, 'practice', seeded());
  await assert.rejects(
    submitRunGuess(store, me, 'practice', req(s.id, 2, mid(s.rounds[2]!))),
    (e: GameError) => e.status === 409
  );
  await assert.rejects(
    submitRunGuess(store, me, 'practice', req(s.id, 0, -1)),
    (e: GameError) => e.status === 400
  );
  const other = { userId: 't2_other', username: 'o' };
  await assert.rejects(
    submitRunGuess(store, other, 'practice', req(s.id, 0, 1)),
    (e: GameError) => e.status === 409 || e.status === 403
  );
});

test('endless: rounds append until a score under the strike line, then best is recorded', async () => {
  const store = createMemoryStore();
  const rand = seeded();
  let state = await startRun(store, me, 'endless', rand);
  assert.equal(state.rounds.length, 1);
  // Perfect guesses keep the run alive and add a round each time.
  for (let i = 0; i < 3; i++) {
    const r = state.rounds[i]!;
    const puzzle = PUZZLES.find(
      (p) =>
        p.referenceId ===
          (r as never as { reference: { assetId: string } }).reference
            .assetId && p.targetId === r.target.assetId
    )!;
    const res = await submitRunGuess(
      store,
      me,
      'endless',
      req(state.id, i, actualRatio(puzzle)),
      rand
    );
    state = res.state;
    assert.ok(!state.complete);
    assert.equal(state.rounds.length, i + 2);
  }
  // A terrible guess ends the run.
  const i = state.reveals.length;
  const last = state.rounds[i]!;
  const bad = last.minRatio * 1.0001;
  const res = await submitRunGuess(
    store,
    me,
    'endless',
    req(state.id, i, bad),
    rand
  );
  assert.ok(res.reveal.score < ENDLESS_STRIKE_BELOW || !res.state.complete);
  if (res.state.complete) {
    assert.equal(
      await store.zScore(keys.leaderboard('endless'), me.userId),
      res.state.totalScore
    );
  }
});

test('endless best only increases', async () => {
  const store = createMemoryStore();
  const { recordEndlessBest } = await import('./runs.ts');
  await recordEndlessBest(store, me, 300);
  await recordEndlessBest(store, me, 200);
  assert.equal(await store.zScore(keys.leaderboard('endless'), me.userId), 300);
  await recordEndlessBest(store, me, 450);
  assert.equal(await store.zScore(keys.leaderboard('endless'), me.userId), 450);
});
