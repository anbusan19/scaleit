import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import {
  createRoom,
  declineDuel,
  getMyRooms,
  getRoom,
  joinRoom,
  submitRoomGuess,
} from './rooms.ts';
import { answerRequest, sendRequest, type ResolveUser } from './friends.ts';
import { GameError } from './session.ts';
import { puzzleFor } from './session.ts';
import { PUZZLES, actualRatio } from '../catalog/puzzles.ts';

const ann = { userId: 'u1', username: 'ann' };
const bob = { userId: 'u2', username: 'bob_b' };
const cy = { userId: 'u3', username: 'cyrus' };
const all = [ann, bob, cy];
const resolve: ResolveUser = async (n) =>
  all.find((u) => u.username.toLowerCase() === n.toLowerCase()) ?? null;

let counter = 0;
const rid = () => `req-${String(++counter).padStart(6, '0')}`;

async function befriend(s: ReturnType<typeof createMemoryStore>) {
  await sendRequest(s, resolve, ann, 'bob_b');
  await answerRequest(s, bob, 'ann', true);
}

/** Plays all five rounds; guess = exact answer times `factor`. */
async function playAll(
  s: ReturnType<typeof createMemoryStore>,
  who: typeof ann,
  code: string,
  factor: number
) {
  let last;
  for (let i = 0; i < 5; i++) {
    const view = await getRoom(s, who, code);
    const round = puzzleFor(
      // reveal order equals puzzle order; recover the puzzle via state rounds
      // by asking the catalog through the room's public round assets.
      await findPuzzleId(
        view.you!.rounds[i]!.reference.assetId,
        view.you!.rounds[i]!.target.assetId
      )
    );
    last = await submitRoomGuess(s, who, code, {
      roundIndex: i,
      ratio: actualRatio(round) * factor,
      requestId: rid(),
    });
  }
  return last!;
}

async function findPuzzleId(refAsset: string, tgtAsset: string) {
  const p = PUZZLES.find(
    (x) => x.referenceId === refAsset && x.targetId === tgtAsset
  );
  if (!p) throw new Error('puzzle not found');
  return p.id;
}

test('create, join and play a room; scores hidden until you finish', async () => {
  const s = createMemoryStore();
  const created = await createRoom(s, ann, { kind: 'room' });
  assert.match(created.code, /^[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(created.joined, true);
  assert.equal(created.you?.rounds.length, 5);

  const preview = await getRoom(s, bob, created.code.toLowerCase());
  assert.equal(preview.canJoin, true);
  assert.equal(preview.players.length, 0);
  await joinRoom(s, bob, created.code);

  await playAll(s, ann, created.code, 1);
  let bobView = await getRoom(s, bob, created.code);
  assert.equal(bobView.players.find((p) => !p.isMe)?.score, null); // bob not done
  assert.equal(bobView.players.find((p) => !p.isMe)?.status, 'finished');

  await playAll(s, bob, created.code, 0.8);
  bobView = await getRoom(s, bob, created.code);
  const [first, second] = bobView.players;
  assert.equal(first?.username, 'ann');
  assert.ok((first?.score ?? 0) > (second?.score ?? 0));
  assert.equal(first?.score, 500);
});

test('guesses are ordered, validated and idempotent', async () => {
  const s = createMemoryStore();
  const room = await createRoom(s, ann, { kind: 'room' });
  await assert.rejects(
    submitRoomGuess(s, ann, room.code, {
      roundIndex: 1,
      ratio: 1,
      requestId: rid(),
    }),
    GameError
  );
  await assert.rejects(
    submitRoomGuess(s, ann, room.code, {
      roundIndex: 0,
      ratio: 1e9,
      requestId: rid(),
    }),
    GameError
  );
  await assert.rejects(
    submitRoomGuess(s, bob, room.code, {
      roundIndex: 0,
      ratio: 1,
      requestId: rid(),
    }),
    GameError // not joined
  );
  const a = await submitRoomGuess(s, ann, room.code, {
    roundIndex: 0,
    ratio: 1,
    requestId: rid(),
  });
  const b = await submitRoomGuess(s, ann, room.code, {
    roundIndex: 0,
    ratio: 2,
    requestId: rid(),
  });
  assert.equal(b.reveal.guess, a.reveal.guess);
});

test('unknown and malformed codes', async () => {
  const s = createMemoryStore();
  await assert.rejects(
    getRoom(s, ann, 'ABCDE'),
    (e: GameError) => e.status === 404
  );
  await assert.rejects(
    joinRoom(s, ann, 'x'),
    (e: GameError) => e.status === 400
  );
  await assert.rejects(
    joinRoom(s, ann, 'ABCD0'),
    (e: GameError) => e.status === 400
  );
});

test('room capacity', async () => {
  const s = createMemoryStore();
  const room = await createRoom(s, ann, { kind: 'room' });
  for (let i = 0; i < 11; i++)
    await joinRoom(s, { userId: `x${i}`, username: `p${i}` }, room.code);
  await assert.rejects(
    joinRoom(s, bob, room.code),
    (e: GameError) => e.status === 409
  );
});

test('duels need a friend, are private, and report win or lose', async () => {
  const s = createMemoryStore();
  await assert.rejects(
    createRoom(s, ann, { kind: 'duel', invite: 'bob_b' }),
    GameError
  );
  await befriend(s);
  const duel = await createRoom(s, ann, { kind: 'duel', invite: 'BOB_B' });
  assert.equal(
    duel.players.find((p) => p.status === 'invited')?.username,
    'bob_b'
  );

  const inbox = await getMyRooms(s, bob);
  assert.deepEqual(inbox.invites, [
    { code: duel.code, from: 'ann', live: false },
  ]);
  await assert.rejects(
    joinRoom(s, cy, duel.code),
    (e: GameError) => e.status === 403
  );
  assert.equal((await getRoom(s, cy, duel.code)).canJoin, false);

  await joinRoom(s, bob, duel.code);
  assert.deepEqual((await getMyRooms(s, bob)).invites, []);
  await playAll(s, ann, duel.code, 1);
  assert.equal((await getRoom(s, ann, duel.code)).outcome, null);
  await playAll(s, bob, duel.code, 0.8);
  assert.equal((await getRoom(s, ann, duel.code)).outcome, 'win');
  assert.equal((await getRoom(s, bob, duel.code)).outcome, 'lose');
});

test('declining a duel removes the invite and blocks joining', async () => {
  const s = createMemoryStore();
  await befriend(s);
  const duel = await createRoom(s, ann, { kind: 'duel', invite: 'bob_b' });
  const list = await declineDuel(s, bob, duel.code);
  assert.deepEqual(list.invites, []);
  assert.equal((await getRoom(s, ann, duel.code)).declined, true);
  await assert.rejects(
    joinRoom(s, bob, duel.code),
    (e: GameError) => e.status === 409
  );
});

test('my rooms lists rooms I created or joined', async () => {
  const s = createMemoryStore();
  const a = await createRoom(s, ann, { kind: 'room' });
  await joinRoom(s, bob, a.code);
  const list = await getMyRooms(s, bob);
  assert.equal(list.rooms.length, 1);
  assert.equal(list.rooms[0]?.host, 'ann');
  assert.equal(list.rooms[0]?.done, false);
});
