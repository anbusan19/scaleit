import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import { createRoom, joinRoom } from './rooms.ts';
import { computeTimeline, getLive, setReady, submitLiveGuess } from './live.ts';
import { answerRequest, sendRequest, type ResolveUser } from './friends.ts';
import { GameError, puzzleFor } from './session.ts';
import { actualRatio } from '../catalog/puzzles.ts';
import { LIVE_TIMING as T, type LiveState } from '../../shared/types.ts';

const ann = { userId: 'u1', username: 'ann' };
const bob = { userId: 'u2', username: 'bob_b' };
const cy = { userId: 'u3', username: 'cyrus' };
const resolve: ResolveUser = async (n) =>
  [ann, bob, cy].find((u) => u.username.toLowerCase() === n.toLowerCase()) ??
  null;

let n = 0;
const rid = () => `live-${String(++n).padStart(6, '0')}`;
const T0 = 1_000_000;

async function liveRoom() {
  const s = createMemoryStore();
  await sendRequest(s, resolve, ann, 'bob_b');
  await answerRequest(s, bob, 'ann', true);
  const room = await createRoom(s, ann, {
    kind: 'duel',
    invite: 'bob_b',
    live: true,
  });
  assert.equal(room.live, true);
  await joinRoom(s, bob, room.code);
  return { s, code: room.code };
}

/** Both ready at T0; round 1 starts at T0 + countdown. */
async function started() {
  const { s, code } = await liveRoom();
  await setReady(s, ann, code, T0);
  const st = await setReady(s, bob, code, T0 + 500);
  return { s, code, start: st.startsAt as number };
}

const ratioFor = async (st: LiveState, i: number, factor: number) => {
  const { PUZZLES } = await import('../catalog/puzzles.ts');
  const r = st.rounds[i]!;
  const p = PUZZLES.find(
    (x) =>
      x.referenceId === r.reference.assetId && x.targetId === r.target.assetId
  )!;
  return actualRatio(puzzleFor(p.id)) * factor;
};

test('timeline: lobby, countdown, guess, early close, reveal, next round', () => {
  const none: undefined[] = [];
  assert.equal(computeTimeline(null, none, none, 5).phase, 'lobby');
  assert.equal(computeTimeline(1000, none, none, 999).phase, 'countdown');
  assert.equal(computeTimeline(1000, none, none, 1000).phase, 'guess');
  // both answer at 1500: closes early, reveal until 1500 + revealMs
  const e = [{ guess: 1, t: 1500 }];
  const early = computeTimeline(1000, e, [{ guess: 1, t: 1400 }], 1600);
  assert.equal(early.phase, 'reveal');
  assert.equal(early.rounds[0]!.end, 1500);
  const nextStart = 1500 + T.revealMs;
  assert.equal(
    computeTimeline(1000, e, [{ guess: 1, t: 1400 }], nextStart).index,
    1
  );
  assert.equal(
    computeTimeline(1000, e, [{ guess: 1, t: 1400 }], nextStart).phase,
    'guess'
  );
  // nobody answers: closes at the deadline
  const timeout = computeTimeline(1000, none, none, 1000 + T.roundMs);
  assert.equal(timeout.phase, 'reveal');
  assert.equal(timeout.rounds[0]!.end, 1000 + T.roundMs);
});

test('readiness: the duel starts only when both are ready', async () => {
  const { s, code } = await liveRoom();
  let st = await setReady(s, ann, code, T0);
  assert.equal(st.phase, 'lobby');
  assert.equal(st.opponent.ready, false);
  st = await setReady(s, bob, code, T0 + 1000);
  assert.equal(st.phase, 'countdown');
  assert.equal(st.startsAt, T0 + 1000 + T.countdownMs);
  // a repeated ready does not move the start
  assert.equal((await setReady(s, ann, code, T0 + 2000)).startsAt, st.startsAt);
});

test('cannot get ready before the opponent has joined; strangers are shut out', async () => {
  const s = createMemoryStore();
  await sendRequest(s, resolve, ann, 'bob_b');
  await answerRequest(s, bob, 'ann', true);
  const room = await createRoom(s, ann, {
    kind: 'duel',
    invite: 'bob_b',
    live: true,
  });
  await assert.rejects(
    setReady(s, ann, room.code, T0),
    (e: GameError) => e.status === 409
  );
  await assert.rejects(
    getLive(s, cy, room.code, T0),
    (e: GameError) => e.status === 403
  );
});

test('answers are validated against the clock', async () => {
  const { s, code, start } = await started();
  const g = { roundIndex: 0, ratio: 1, requestId: rid() };
  await assert.rejects(
    submitLiveGuess(s, ann, code, g, start - 1),
    (e: GameError) => e.status === 409
  );
  await assert.rejects(
    submitLiveGuess(
      s,
      ann,
      code,
      { ...g, roundIndex: 1, requestId: rid() },
      start + 100
    ),
    (e: GameError) => e.status === 409
  );
  await assert.rejects(
    submitLiveGuess(
      s,
      ann,
      code,
      { ...g, ratio: 1e9, requestId: rid() },
      start + 100
    ),
    (e: GameError) => e.status === 400
  );
  const first = await submitLiveGuess(s, ann, code, g, start + 100);
  assert.equal(first.me.locked, true);
  // a second answer for the same round is ignored
  const again = await submitLiveGuess(
    s,
    ann,
    code,
    { ...g, ratio: 2, requestId: rid() },
    start + 200
  );
  assert.equal(again.me.locked, true);
});

test('opponent answers stay hidden until the round ends, then both show', async () => {
  const { s, code, start } = await started();
  let st = await getLive(s, ann, code, start + 10);
  const ratio = await ratioFor(st, 0, 1);
  await submitLiveGuess(
    s,
    bob,
    code,
    { roundIndex: 0, ratio, requestId: rid() },
    start + 2000
  );
  st = await getLive(s, ann, code, start + 3000);
  assert.equal(st.phase, 'guess');
  assert.equal(st.opponent.locked, true);
  assert.deepEqual(st.results, []);
  st = await submitLiveGuess(
    s,
    ann,
    code,
    { roundIndex: 0, ratio: ratio * 2, requestId: rid() },
    start + 4000
  );
  assert.equal(st.phase, 'reveal');
  assert.equal(st.results.length, 1);
  assert.equal(st.results[0]!.opponent.score, 100);
  assert.ok(st.results[0]!.me.score < 100);
  assert.equal(st.totals.opponent, 100);
});

test('a missed round scores zero; a guess just past the buzzer still counts', async () => {
  const { s, code, start } = await started();
  const st0 = await getLive(s, ann, code, start + 10);
  const ratio = await ratioFor(st0, 0, 1);
  const buzzer = start + T.roundMs;
  // bob answers within grace, ann never answers
  const late = await submitLiveGuess(
    s,
    bob,
    code,
    { roundIndex: 0, ratio, requestId: rid() },
    buzzer + 500
  );
  // viewed as bob: his answer scored, ann's round was missed
  assert.equal(late.results[0]!.me.score, 100);
  assert.equal(late.results[0]!.opponent.missed, true);
  assert.equal(late.results[0]!.opponent.score, 0);
  // the schedule did not move
  assert.equal(late.nextStartsAt, buzzer + T.revealMs);
  // after grace, answers are refused
  await assert.rejects(
    submitLiveGuess(
      s,
      ann,
      code,
      { roundIndex: 0, ratio, requestId: rid() },
      buzzer + T.graceMs + 1
    ),
    (e: GameError) => e.status === 409
  );
});

test('a full live duel ends with an outcome and recorded totals', async () => {
  const { s, code, start } = await started();
  let t = start;
  let st = await getLive(s, ann, code, t);
  for (let i = 0; i < 5; i++) {
    const exact = await ratioFor(st, i, 1);
    const off = await ratioFor(st, i, 0.8);
    await submitLiveGuess(
      s,
      ann,
      code,
      { roundIndex: i, ratio: exact, requestId: rid() },
      t + 1000
    );
    st = await submitLiveGuess(
      s,
      bob,
      code,
      { roundIndex: i, ratio: off, requestId: rid() },
      t + 2000
    );
    t = st.nextStartsAt ?? t + 2000 + T.revealMs;
  }
  const end = await getLive(s, ann, code, t + 100);
  assert.equal(end.phase, 'done');
  assert.equal(end.outcome, 'win');
  assert.equal(end.totals.me, 500);
  assert.equal((await getLive(s, bob, code, t + 100)).outcome, 'lose');
  const lobby = await import('./rooms.ts').then((m) => m.getRoom(s, ann, code));
  assert.equal(lobby.outcome, 'win');
});
