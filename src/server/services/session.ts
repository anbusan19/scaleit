import { getObject } from '../catalog/objects.ts';
import { PUZZLES, actualRatio, type PuzzleRound } from '../catalog/puzzles.ts';
import {
  challengeNumber,
  selectPuzzleIds,
  SELECTION_VERSION,
} from './daily.ts';
import { percentError, scoreRound, totalScore } from './scoring.ts';
import { keys, RETENTION_SECONDS, type Store } from './store.ts';
import {
  ROUND_COUNT,
  isChallengeId,
  isRatio,
  isRequestId,
  isRoundIndex,
} from '../../shared/validation.ts';
import type {
  GameState,
  GuessRequest,
  GuessResponse,
  PublicRound,
  RoundReveal,
} from '../../shared/types.ts';

export class GameError extends Error {
  status: 400 | 401 | 403 | 404 | 409;
  constructor(status: 400 | 401 | 403 | 404 | 409, message: string) {
    super(message);
    this.status = status;
  }
}

type Snapshot = { version: number; date: string; puzzleIds: string[] };

const PUZZLE_BY_ID = new Map(PUZZLES.map((p) => [p.id, p]));

export function puzzleFor(id: string): PuzzleRound {
  const p = PUZZLE_BY_ID.get(id);
  if (!p) throw new Error(`Unknown puzzle ${id}`);
  return p;
}

/** Persist the five-round snapshot on first creation so deploys cannot change it. */
export async function getOrCreateSnapshot(
  store: Store,
  date: string
): Promise<Snapshot> {
  const key = keys.daily(date);
  const existing = await store.get(key);
  if (existing) return JSON.parse(existing) as Snapshot;
  const fresh: Snapshot = {
    version: SELECTION_VERSION,
    date,
    puzzleIds: selectPuzzleIds(date),
  };
  await store.set(key, JSON.stringify(fresh), { nx: true });
  const saved = await store.get(key);
  return JSON.parse(saved ?? JSON.stringify(fresh)) as Snapshot;
}

/** Round data safe to send before the guess is locked: no target dimension. */
export function publicRound(puzzleId: string, index: number): PublicRound {
  const p = puzzleFor(puzzleId);
  const ref = getObject(p.referenceId);
  const tgt = getObject(p.targetId);
  return {
    index,
    reference: {
      assetId: ref.assetId,
      name: ref.name,
      axis: ref.axis,
      measure: ref.measure,
      keepCase: ref.keepCase,
    },
    referenceDimensionM: ref.dimensionM,
    target: {
      assetId: tgt.assetId,
      name: tgt.name,
      axis: tgt.axis,
      measure: tgt.measure,
      keepCase: tgt.keepCase,
    },
    minRatio: p.minRatio,
    maxRatio: p.maxRatio,
  };
}

export function toPublicRounds(snapshot: Snapshot): PublicRound[] {
  return snapshot.puzzleIds.map((id, index) => publicRound(id, index));
}

async function loadReveals(
  store: Store,
  date: string,
  userId: string
): Promise<RoundReveal[]> {
  const hash = await store.hGetAll(keys.session(date, userId));
  const reveals: RoundReveal[] = [];
  for (let i = 0; i < ROUND_COUNT; i++) {
    const raw = hash[`r${i}`];
    if (!raw) break;
    reveals.push(JSON.parse(raw) as RoundReveal);
  }
  return reveals;
}

export async function getGameState(
  store: Store,
  date: string,
  userId: string
): Promise<GameState> {
  const snapshot = await getOrCreateSnapshot(store, date);
  const reveals = await loadReveals(store, date, userId);
  return {
    challengeId: date,
    number: challengeNumber(date),
    rounds: toPublicRounds(snapshot),
    reveals,
    complete: reveals.length === ROUND_COUNT,
    totalScore: totalScore(reveals.map((r) => r.score)),
  };
}

export function buildReveal(
  round: PuzzleRound,
  roundIndex: number,
  guess: number
): RoundReveal {
  const actual = actualRatio(round);
  return {
    roundIndex,
    guess,
    actualRatio: actual,
    actualDimensionM: getObject(round.targetId).dimensionM,
    score: scoreRound(guess, actual),
    percentError: percentError(guess, actual),
    fact: round.fact,
    sourceUrl: getObject(round.targetId).sourceUrl,
  };
}

export type Identity = { userId: string; username: string };

/**
 * Validate and lock one round. Locked rounds are never rewritten: concurrent
 * or repeated submissions return the saved reveal (hSetNX is atomic).
 */
export async function submitGuess(
  store: Store,
  today: string,
  who: Identity,
  req: unknown
): Promise<GuessResponse> {
  const r = req as Partial<GuessRequest> | null;
  if (!r || typeof r !== 'object') throw new GameError(400, 'Invalid request');
  if (!isChallengeId(r.challengeId))
    throw new GameError(400, 'Invalid challenge');
  if (!isRoundIndex(r.roundIndex)) throw new GameError(400, 'Invalid round');
  if (!isRequestId(r.requestId)) throw new GameError(400, 'Invalid request id');
  if (r.challengeId !== today)
    throw new GameError(
      409,
      "This challenge has closed. Come back for today's puzzle."
    );

  const snapshot = await getOrCreateSnapshot(store, today);
  const round = puzzleFor(snapshot.puzzleIds[r.roundIndex] as string);
  if (!isRatio(r.ratio, round.minRatio, round.maxRatio))
    throw new GameError(400, 'Ratio out of range');

  const sessionKey = keys.session(today, who.userId);
  const saved = await store.hGet(sessionKey, `r${r.roundIndex}`);
  if (
    !saved &&
    r.roundIndex > 0 &&
    !(await store.hGet(sessionKey, `r${r.roundIndex - 1}`))
  ) {
    throw new GameError(409, 'Rounds must be played in order');
  }

  if (!saved) {
    const reveal = buildReveal(round, r.roundIndex, r.ratio);
    const won = await store.hSetNX(
      sessionKey,
      `r${r.roundIndex}`,
      JSON.stringify(reveal)
    );
    if (won) await store.expire(sessionKey, RETENTION_SECONDS);
  }

  const reveals = await loadReveals(store, today, who.userId);
  const reveal = reveals[r.roundIndex];
  if (!reveal) throw new GameError(409, 'Rounds must be played in order');
  const complete = reveals.length === ROUND_COUNT;
  const total = totalScore(reveals.map((x) => x.score));
  if (complete) await finalizeCompletion(store, today, who, total);
  return {
    reveal,
    nextRoundIndex: complete ? null : reveals.length,
    complete,
    totalScore: total,
  };
}

function previousDate(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** Idempotent: leaderboard write is keyed by user and profile derives from lastDate. */
export async function finalizeCompletion(
  store: Store,
  date: string,
  who: Identity,
  total: number
): Promise<void> {
  await store.zAdd(keys.leaderboard(date), {
    member: who.userId,
    score: total,
  });
  await store.expire(keys.leaderboard(date), RETENTION_SECONDS);
  await store.hSet(keys.names(date), { [who.userId]: who.username });
  await store.expire(keys.names(date), RETENTION_SECONDS);

  const p = await store.hGetAll(keys.profile(who.userId));
  if (p.lastDate === date) return;
  const prevStreak = Number(p.current ?? 0);
  const current = p.lastDate === previousDate(date) ? prevStreak + 1 : 1;
  const best = Math.max(Number(p.best ?? 0), current);
  await store.hSet(keys.profile(who.userId), {
    lastDate: date,
    current: String(current),
    best: String(best),
  });
}
