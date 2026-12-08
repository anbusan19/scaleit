import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import {
  answerRequest,
  cancelRequest,
  friendIds,
  getFriends,
  removeFriend,
  sendRequest,
  type ResolveUser,
} from './friends.ts';
import { finalizeCompletion, GameError } from './session.ts';
import { getLeaderboard } from './leaderboard.ts';

const users = {
  ann: { userId: 'u1', username: 'ann' },
  bob: { userId: 'u2', username: 'Bob_B' },
  cy: { userId: 'u3', username: 'cyrus' },
};
const resolve: ResolveUser = async (n) =>
  Object.values(users).find(
    (u) => u.username.toLowerCase() === n.toLowerCase()
  ) ?? null;

test('request, accept and mutual friendship', async () => {
  const s = createMemoryStore();
  let st = await sendRequest(s, resolve, users.ann, 'bob_b');
  assert.deepEqual(st.outgoing, ['Bob_B']);
  assert.deepEqual((await getFriends(s, 'u2')).incoming, ['ann']);
  st = await answerRequest(s, users.bob, 'ann', true);
  assert.deepEqual(st.friends, ['ann']);
  assert.deepEqual((await getFriends(s, 'u1')).friends, ['Bob_B']);
  assert.deepEqual((await getFriends(s, 'u1')).outgoing, []);
});

test('requesting someone who already asked you accepts', async () => {
  const s = createMemoryStore();
  await sendRequest(s, resolve, users.ann, 'cyrus');
  const st = await sendRequest(s, resolve, users.cy, 'ann');
  assert.deepEqual(st.friends, ['ann']);
  assert.deepEqual(st.incoming, []);
});

test('decline, cancel and remove', async () => {
  const s = createMemoryStore();
  await sendRequest(s, resolve, users.ann, 'bob_b');
  await answerRequest(s, users.bob, 'ann', false);
  assert.deepEqual((await getFriends(s, 'u1')).outgoing, []);
  await sendRequest(s, resolve, users.ann, 'bob_b');
  await cancelRequest(s, users.ann, 'bob_b');
  assert.deepEqual((await getFriends(s, 'u2')).incoming, []);
  await sendRequest(s, resolve, users.ann, 'bob_b');
  await answerRequest(s, users.bob, 'ann', true);
  await removeFriend(s, users.ann, 'bob_b');
  assert.deepEqual((await getFriends(s, 'u2')).friends, []);
});

test('rejects bad names, self and unknown users', async () => {
  const s = createMemoryStore();
  await assert.rejects(sendRequest(s, resolve, users.ann, 'a'), GameError);
  await assert.rejects(sendRequest(s, resolve, users.ann, 'ANN'), GameError);
  await assert.rejects(
    sendRequest(s, resolve, users.ann, 'ghost_user'),
    GameError
  );
  await assert.rejects(sendRequest(s, resolve, users.ann, 42), GameError);
});

test('duplicate requests are idempotent', async () => {
  const s = createMemoryStore();
  await sendRequest(s, resolve, users.ann, 'bob_b');
  const st = await sendRequest(s, resolve, users.ann, 'bob_b');
  assert.deepEqual(st.outgoing, ['Bob_B']);
});

test('friends board only includes me and my friends, ranked among them', async () => {
  const s = createMemoryStore();
  const D = '2026-12-08';
  await finalizeCompletion(s, D, users.ann, 300);
  await finalizeCompletion(s, D, users.bob, 450);
  await finalizeCompletion(s, D, users.cy, 500);
  await sendRequest(s, resolve, users.ann, 'bob_b');
  await answerRequest(s, users.bob, 'ann', true);
  const only = await friendIds(s, 'u1');
  const lb = await getLeaderboard(s, D, 'u1', 0, 10, only);
  assert.deepEqual(
    lb.entries.map((e) => e.username),
    ['Bob_B', 'ann']
  );
  assert.equal(lb.total, 2);
  assert.deepEqual(lb.me, { rank: 2, score: 300 });
});
