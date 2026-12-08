import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import { getStats, getRank, getLeaderboard } from './leaderboard.ts';
import { finalizeCompletion } from './session.ts';

const D = '2026-12-08';

async function seed() {
  const s = createMemoryStore();
  for (const [id, score] of [
    ['a', 400],
    ['b', 400],
    ['c', 250],
    ['d', 500],
  ] as const) {
    await finalizeCompletion(
      s,
      D,
      { userId: id, username: `user_${id}` },
      score
    );
  }
  return s;
}

test('empty leaderboard yields empty state values', async () => {
  const s = createMemoryStore();
  const st = await getStats(s, D, null);
  assert.equal(st.playerCount, 0);
  assert.equal(st.average, null);
  assert.equal(st.percentile, null);
  assert.deepEqual((await getLeaderboard(s, D, 'x', 0, 10)).entries, []);
});

test('stats, percentile and ties', async () => {
  const s = await seed();
  const st = await getStats(s, D, 400);
  assert.equal(st.playerCount, 4);
  assert.equal(st.average, 387.5);
  assert.equal(st.distribution[8], 2);
  assert.equal(st.distribution[10], 1);
  assert.equal(st.percentile, 25);
  assert.equal(await getRank(s, D, 400), 2);
  assert.equal(await getRank(s, D, 500), 1);
});

test('leaderboard pages, caps limit and flags me', async () => {
  const s = await seed();
  const lb = await getLeaderboard(s, D, 'c', 0, 1000);
  assert.equal(lb.entries.length, 4);
  assert.deepEqual(
    lb.entries.map((e) => e.rank),
    [1, 2, 2, 4]
  );
  assert.ok(lb.entries.find((e) => e.username === 'user_c')!.isMe);
  assert.equal((await getLeaderboard(s, D, 'c', 3, 10)).entries.length, 1);
});

test('duplicate completion does not inflate stats', async () => {
  const s = await seed();
  await finalizeCompletion(s, D, { userId: 'a', username: 'user_a' }, 400);
  assert.equal((await getStats(s, D, null)).playerCount, 4);
});

test('me reports own rank and score even when off the page', async () => {
  const s = await seed();
  const lb = await getLeaderboard(s, D, 'c', 0, 1);
  assert.equal(lb.entries.length, 1);
  assert.deepEqual(lb.me, { rank: 4, score: 250 });
  assert.equal((await getLeaderboard(s, D, 'nobody', 0, 5)).me, null);
});
