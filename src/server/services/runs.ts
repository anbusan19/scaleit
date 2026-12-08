import { PUZZLES } from '../catalog/puzzles.ts';
import { RETENTION_SECONDS, keys, type Store } from './store.ts';
import {
  GameError,
  buildReveal,
  publicRound,
  puzzleFor,
  type Identity,
} from './session.ts';
import { totalScore } from './scoring.ts';
import { isRatio, isRequestId, isRoundIndex } from '../../shared/validation.ts';
import type { PlayState, RoundReveal, RunMode } from '../../shared/types.ts';

export const PRACTICE_ROUNDS = 5;
export const ENDLESS_STRIKE_BELOW = 50;
export const ENDLESS_MAX_ROUNDS = 30;
const RUN_TTL = 7 * 24 * 60 * 60;

export const runKeys = {
  run: (runId: string) => `run:${runId}`,
  pointer: (userId: string, mode: RunMode) => `runptr:${userId}:${mode}`,
};

export function isRunMode(v: unknown): v is RunMode {
  return v === 'practice' || v === 'endless';
}

function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

function pickNext(used: string[], rand: () => number): string {
  const unused = PUZZLES.filter((p) => !used.includes(p.id));
  const last = used[used.length - 1];
  const pool =
    unused.length > 0 ? unused : PUZZLES.filter((p) => p.id !== last);
  return (shuffle(pool, rand)[0] as (typeof PUZZLES)[number]).id;
}

type RunHash = Record<string, string>;

function parse(hash: RunHash) {
  const puzzleIds: string[] = [];
  for (let i = 0; hash[`p${i}`]; i++) puzzleIds.push(hash[`p${i}`] as string);
  const reveals: RoundReveal[] = [];
  for (let i = 0; hash[`r${i}`]; i++)
    reveals.push(JSON.parse(hash[`r${i}`] as string) as RoundReveal);
  return { puzzleIds, reveals };
}

function isComplete(mode: RunMode, reveals: RoundReveal[]): boolean {
  if (mode === 'practice') return reveals.length >= PRACTICE_ROUNDS;
  const last = reveals[reveals.length - 1];
  return (
    reveals.length >= ENDLESS_MAX_ROUNDS ||
    (last !== undefined && last.score < ENDLESS_STRIKE_BELOW)
  );
}

function toState(runId: string, mode: RunMode, hash: RunHash): PlayState {
  const { puzzleIds, reveals } = parse(hash);
  return {
    id: runId,
    mode,
    rounds: puzzleIds.map((id, i) => publicRound(id, i)),
    reveals,
    complete: isComplete(mode, reveals),
    totalScore: totalScore(reveals.map((r) => r.score)),
    maxRounds: mode === 'practice' ? PRACTICE_ROUNDS : null,
  };
}

export async function startRun(
  store: Store,
  who: Identity,
  mode: RunMode,
  rand: () => number = Math.random
): Promise<PlayState> {
  const runId = `${Date.now().toString(36)}${Math.floor(rand() * 1e9).toString(36)}`;
  const first =
    mode === 'practice'
      ? shuffle(PUZZLES, rand)
          .slice(0, PRACTICE_ROUNDS)
          .map((p) => p.id)
      : [pickNext([], rand)];
  const fields: RunHash = { mode, owner: who.userId };
  first.forEach((id, i) => (fields[`p${i}`] = id));
  await store.hSet(runKeys.run(runId), fields);
  await store.expire(runKeys.run(runId), RUN_TTL);
  await store.set(runKeys.pointer(who.userId, mode), runId);
  await store.expire(runKeys.pointer(who.userId, mode), RUN_TTL);
  return toState(runId, mode, fields);
}

export async function getRun(
  store: Store,
  who: Identity,
  mode: RunMode
): Promise<PlayState | null> {
  const runId = await store.get(runKeys.pointer(who.userId, mode));
  if (!runId) return null;
  const hash = await store.hGetAll(runKeys.run(runId));
  if (hash.owner !== who.userId || hash.mode !== mode) return null;
  return toState(runId, mode, hash);
}

export async function submitRunGuess(
  store: Store,
  who: Identity,
  mode: RunMode,
  req: unknown,
  rand: () => number = Math.random
): Promise<{ reveal: RoundReveal; state: PlayState }> {
  const r = req as {
    runId?: unknown;
    roundIndex?: unknown;
    ratio?: unknown;
    requestId?: unknown;
  } | null;
  if (!r || typeof r !== 'object') throw new GameError(400, 'Invalid request');
  if (typeof r.runId !== 'string' || r.runId.length < 3 || r.runId.length > 40)
    throw new GameError(400, 'Invalid run');
  if (!isRoundIndex(r.roundIndex, ENDLESS_MAX_ROUNDS))
    throw new GameError(400, 'Invalid round');
  if (!isRequestId(r.requestId)) throw new GameError(400, 'Invalid request id');

  const pointer = await store.get(runKeys.pointer(who.userId, mode));
  if (pointer !== r.runId)
    throw new GameError(409, 'This run is no longer active. Start a new one.');
  const key = runKeys.run(r.runId);
  const hash = await store.hGetAll(key);
  if (hash.owner !== who.userId || hash.mode !== mode)
    throw new GameError(403, 'Not your run');

  const idx = r.roundIndex;
  const puzzleId = hash[`p${idx}`];
  if (!puzzleId) throw new GameError(409, 'Rounds must be played in order');
  const round = puzzleFor(puzzleId);
  if (!hash[`r${idx}`]) {
    if (idx > 0 && !hash[`r${idx - 1}`])
      throw new GameError(409, 'Rounds must be played in order');
    if (!isRatio(r.ratio, round.minRatio, round.maxRatio))
      throw new GameError(400, 'Ratio out of range');
    await store.hSetNX(
      key,
      `r${idx}`,
      JSON.stringify(buildReveal(round, idx, r.ratio))
    );
  }

  let current = await store.hGetAll(key);
  let { puzzleIds, reveals } = parse(current);
  const reveal = reveals[idx];
  if (!reveal) throw new GameError(409, 'Rounds must be played in order');

  if (
    mode === 'endless' &&
    !isComplete(mode, reveals) &&
    !current[`p${reveals.length}`]
  ) {
    await store.hSetNX(key, `p${reveals.length}`, pickNext(puzzleIds, rand));
    current = await store.hGetAll(key);
    ({ puzzleIds, reveals } = parse(current));
  }
  const state = toState(r.runId, mode, current);
  if (mode === 'endless' && state.complete)
    await recordEndlessBest(store, who, state.totalScore);
  return { reveal, state };
}

/** Idempotent: keeps each player's best endless total. */
export async function recordEndlessBest(
  store: Store,
  who: Identity,
  total: number
): Promise<void> {
  const board = keys.leaderboard('endless');
  const best = await store.zScore(board, who.userId);
  if (best === undefined || total > best) {
    await store.zAdd(board, { member: who.userId, score: total });
    await store.expire(board, RETENTION_SECONDS);
  }
  await store.hSet(keys.names('endless'), { [who.userId]: who.username });
  await store.expire(keys.names('endless'), RETENTION_SECONDS);
}
