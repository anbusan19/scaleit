import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import { getGameState, submitGuess, GameError } from './session.ts';
import { getObject } from '../catalog/objects.ts';
import { keys } from './store.ts';

const DATE = '2026-12-08';
const me = { userId: 't2_me', username: 'me' };
let n = 0;
const req = (roundIndex: number, ratio: number, challengeId = DATE) => ({
  challengeId,
  roundIndex,
  ratio,
  requestId: `req-${++n}-abcdefgh`,
});

test('public state never contains target dimensions or facts', async () => {
  const store = createMemoryStore();
  const state = await getGameState(store, DATE, me.userId);
  assert.equal(state.rounds.length, 5);
  const json = JSON.stringify(state);
  for (const round of state.rounds) {
    const dim = getObject(round.target.assetId).dimensionM;
    assert.ok(!('dimensionM' in round.target));
    assert.ok(!json.includes(`"actual`), 'no actual fields before reveal');
    assert.ok(dim > 0);
  }
  assert.equal(state.reveals.length, 0);
});

test('plays five rounds in order and completes', async () => {
  const store = createMemoryStore();
  let last;
  for (let i = 0; i < 5; i++) {
    const state = await getGameState(store, DATE, me.userId);
    const round = state.rounds[i]!;
    last = await submitGuess(
      store,
      DATE,
      me,
      req(i, Math.sqrt(round.minRatio * round.maxRatio))
    );
    assert.equal(last.reveal.roundIndex, i);
  }
  assert.ok(last!.complete);
  assert.equal(last!.nextRoundIndex, null);
  assert.ok(last!.totalScore <= 500);
  assert.equal(
    await store.zScore(keys.leaderboard(DATE), me.userId),
    last!.totalScore
  );
});

test('locked round returns saved reveal and cannot be changed', async () => {
  const store = createMemoryStore();
  const state = await getGameState(store, DATE, me.userId);
  const mid = Math.sqrt(state.rounds[0]!.minRatio * state.rounds[0]!.maxRatio);
  const first = await submitGuess(store, DATE, me, req(0, mid));
  const again = await submitGuess(
    store,
    DATE,
    me,
    req(0, state.rounds[0]!.minRatio * 1.5)
  );
  assert.deepEqual(again.reveal, first.reveal);
});

test('simultaneous guesses on one round keep exactly one answer', async () => {
  const store = createMemoryStore();
  const r = (await getGameState(store, DATE, me.userId)).rounds[0]!;
  const [a, b] = await Promise.all([
    submitGuess(store, DATE, me, req(0, r.minRatio * 2)),
    submitGuess(store, DATE, me, req(0, r.minRatio * 3)),
  ]);
  assert.deepEqual(a.reveal, b.reveal);
});

test('rejects out-of-order, invalid, out-of-range and expired requests', async () => {
  const store = createMemoryStore();
  const r = (await getGameState(store, DATE, me.userId)).rounds[0]!;
  const mid = Math.sqrt(r.minRatio * r.maxRatio);
  await assert.rejects(
    submitGuess(store, DATE, me, req(2, mid)),
    (e: GameError) => e.status === 409
  );
  await assert.rejects(
    submitGuess(store, DATE, me, req(0, -1)),
    (e: GameError) => e.status === 400
  );
  await assert.rejects(
    submitGuess(store, DATE, me, req(0, r.maxRatio * 10)),
    (e: GameError) => e.status === 400
  );
  await assert.rejects(
    submitGuess(store, DATE, me, req(0, mid, '2026-12-07')),
    (e: GameError) => e.status === 409
  );
  await assert.rejects(
    submitGuess(store, DATE, me, null),
    (e: GameError) => e.status === 400
  );
  await assert.rejects(
    submitGuess(store, DATE, me, { ...req(0, mid), requestId: 'x' }),
    (e: GameError) => e.status === 400
  );
});

test('snapshot is persisted and reused', async () => {
  const store = createMemoryStore();
  await getGameState(store, DATE, me.userId);
  const raw = await store.get(keys.daily(DATE));
  assert.ok(raw);
  await store.set(
    keys.daily(DATE),
    JSON.stringify({
      ...JSON.parse(raw),
      puzzleIds: [...JSON.parse(raw).puzzleIds].reverse(),
    })
  );
  const state = await getGameState(store, DATE, me.userId);
  assert.equal(
    state.rounds[0]!.target.assetId,
    getObject(
      JSON.parse((await store.get(keys.daily(DATE)))!).puzzleIds[0].split(
        '-'
      )[1]
    ).assetId
  );
});

async function playAll(
  store: ReturnType<typeof createMemoryStore>,
  date: string,
  who = me
) {
  const rounds = (await getGameState(store, date, who.userId)).rounds;
  for (let i = 0; i < 5; i++) {
    const rd = rounds[i]!;
    await submitGuess(
      store,
      date,
      who,
      req(i, Math.sqrt(rd.minRatio * rd.maxRatio), date)
    );
  }
}

test('streak counts consecutive dates and resets after a gap; replays do not inflate', async () => {
  const store = createMemoryStore();
  await playAll(store, '2026-12-08');
  await playAll(store, '2026-12-09');
  await playAll(store, '2026-12-09');
  let p = await store.hGetAll(keys.profile(me.userId));
  assert.equal(p.current, '2');
  assert.equal(p.best, '2');
  await playAll(store, '2026-12-12');
  p = await store.hGetAll(keys.profile(me.userId));
  assert.equal(p.current, '1');
  assert.equal(p.best, '2');
});
