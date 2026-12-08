import type { Store } from './store.ts';
import {
  GameError,
  buildReveal,
  publicRound,
  puzzleFor,
  type Identity,
} from './session.ts';
import { loadRoom, normalizeCode, puzzleIds, rk } from './rooms.ts';
import { totalScore } from './scoring.ts';
import {
  ROUND_COUNT,
  isRatio,
  isRequestId,
  isRoundIndex,
} from '../../shared/validation.ts';
import {
  LIVE_TIMING,
  type LivePhase,
  type LiveRoundResult,
  type LiveState,
  type RoundReveal,
} from '../../shared/types.ts';

export type LiveEntry = { guess: number; t: number };

export type RoundWindow = {
  start: number;
  deadline: number;
  /** When the answer window actually closed; null while still open. */
  end: number | null;
  /** When the next round starts; null while open or after the last round. */
  next: number | null;
};

export type Timeline = {
  phase: LivePhase;
  index: number;
  rounds: RoundWindow[];
};

/**
 * Pure schedule for a live duel. A round closes when both players have
 * answered or at its deadline, whichever comes first; the reveal then lasts a
 * fixed time before the next round. Everything derives from the start time and
 * the recorded answers, so no timers or background jobs are needed.
 */
export function computeTimeline(
  startsAt: number | null,
  a: readonly (LiveEntry | undefined)[],
  b: readonly (LiveEntry | undefined)[],
  now: number
): Timeline {
  if (startsAt === null) return { phase: 'lobby', index: 0, rounds: [] };
  if (now < startsAt) return { phase: 'countdown', index: 0, rounds: [] };
  const { roundMs, revealMs } = LIVE_TIMING;
  const rounds: RoundWindow[] = [];
  let start = startsAt;
  for (let i = 0; i < ROUND_COUNT; i++) {
    const deadline = start + roundMs;
    const ea = a[i];
    const eb = b[i];
    const early =
      ea && eb && Math.max(ea.t, eb.t) <= deadline
        ? Math.max(ea.t, eb.t)
        : null;
    const end = early ?? (now >= deadline ? deadline : null);
    if (end === null || end > now) {
      rounds.push({ start, deadline, end: null, next: null });
      return { phase: 'guess', index: i, rounds };
    }
    const last = i === ROUND_COUNT - 1;
    const next = last ? null : end + revealMs;
    rounds.push({ start, deadline, end, next });
    if (last) return { phase: 'done', index: i, rounds };
    if (now < (next as number)) return { phase: 'reveal', index: i, rounds };
    start = next as number;
  }
  return { phase: 'done', index: ROUND_COUNT - 1, rounds };
}

function parseEntries(hash: Record<string, string>): (LiveEntry | undefined)[] {
  const out: (LiveEntry | undefined)[] = [];
  for (let i = 0; i < ROUND_COUNT; i++) {
    const raw = hash[`r${i}`];
    out.push(raw ? (JSON.parse(raw) as LiveEntry) : undefined);
  }
  return out;
}

function missed(round: ReturnType<typeof puzzleFor>, i: number): RoundReveal {
  return { ...buildReveal(round, i, 1), score: 0, missed: true };
}

async function context(store: Store, who: Identity, rawCode: unknown) {
  const code = normalizeCode(rawCode);
  const room = await loadRoom(store, code);
  if (room.live !== '1') throw new GameError(409, 'This is not a live duel.');
  const players = await store.hGetAll(rk.players(code));
  if (!players[who.userId]) throw new GameError(403, 'Join the duel first.');
  const oppId = room.host === who.userId ? (room.invitee as string) : room.host;
  return { code, room, players, oppId: oppId as string };
}

export async function getLive(
  store: Store,
  who: Identity,
  rawCode: unknown,
  now: number = Date.now()
): Promise<LiveState> {
  const { code, room, players, oppId } = await context(store, who, rawCode);
  const [ready, mineHash, theirHash] = await Promise.all([
    store.hGetAll(rk.ready(code)),
    store.hGetAll(rk.live(code, who.userId)),
    store.hGetAll(rk.live(code, oppId)),
  ]);
  const mine = parseEntries(mineHash);
  const theirs = parseEntries(theirHash);
  const startsAt = room.s0 ? Number(room.s0) : null;
  const tl = computeTimeline(startsAt, mine, theirs, now);
  const ids = puzzleIds(room);

  const results: LiveRoundResult[] = [];
  tl.rounds.forEach((w, i) => {
    if (w.end === null) return;
    const round = puzzleFor(ids[i] as string);
    const me = mine[i]
      ? buildReveal(round, i, mine[i].guess)
      : missed(round, i);
    const their = theirs[i];
    const oppReveal = their
      ? buildReveal(round, i, their.guess)
      : missed(round, i);
    results.push({
      index: i,
      me,
      opponent: {
        guess: oppReveal.guess,
        score: oppReveal.score,
        percentError: oppReveal.percentError,
        missed: !their,
      },
    });
  });
  const totals = {
    me: totalScore(results.map((r) => r.me.score)),
    opponent: totalScore(results.map((r) => r.opponent.score)),
  };

  let outcome: LiveState['outcome'] = null;
  if (tl.phase === 'done') {
    outcome =
      totals.me > totals.opponent
        ? 'win'
        : totals.me < totals.opponent
          ? 'lose'
          : 'tie';
    // Record final totals once so the room lists and lobby show them.
    await store.zAdd(rk.scores(code), { member: who.userId, score: totals.me });
    await store.zAdd(rk.scores(code), {
      member: oppId,
      score: totals.opponent,
    });
  }

  const w = tl.rounds[tl.index];
  const inGuess = tl.phase === 'guess';
  return {
    code,
    serverNow: now,
    phase: tl.phase,
    index: tl.index,
    me: {
      username: who.username,
      ready: Boolean(ready[who.userId]),
      locked: inGuess && Boolean(mine[tl.index]),
    },
    opponent: {
      username: players[oppId] ?? (room.inviteeName as string) ?? 'friend',
      joined: Boolean(players[oppId]),
      ready: Boolean(ready[oppId]),
      locked: inGuess && Boolean(theirs[tl.index]),
    },
    startsAt,
    roundStartsAt: w?.start ?? null,
    deadline: w?.deadline ?? null,
    nextStartsAt: w?.next ?? null,
    rounds: ids.map((id, i) => publicRound(id, i)),
    results,
    totals,
    outcome,
  };
}

export async function setReady(
  store: Store,
  who: Identity,
  rawCode: unknown,
  now: number = Date.now()
): Promise<LiveState> {
  const { code, room, players } = await context(store, who, rawCode);
  if (Object.keys(players).length < 2)
    throw new GameError(409, 'Waiting for your opponent to accept.');
  await store.hSet(rk.ready(code), { [who.userId]: '1' });
  const ready = await store.hGetAll(rk.ready(code));
  if (ready[room.host as string] && ready[room.invitee as string]) {
    await store.hSetNX(
      rk.room(code),
      's0',
      String(now + LIVE_TIMING.countdownMs)
    );
  }
  await store.expire(rk.ready(code), 7 * 24 * 60 * 60);
  return getLive(store, who, code, now);
}

export async function submitLiveGuess(
  store: Store,
  who: Identity,
  rawCode: unknown,
  req: unknown,
  now: number = Date.now()
): Promise<LiveState> {
  const { code, room, oppId } = await context(store, who, rawCode);
  const r = (typeof req === 'object' && req !== null ? req : {}) as {
    roundIndex?: unknown;
    ratio?: unknown;
    requestId?: unknown;
  };
  if (!isRoundIndex(r.roundIndex)) throw new GameError(400, 'Invalid round');
  if (!isRequestId(r.requestId)) throw new GameError(400, 'Invalid request id');
  const idx = r.roundIndex;

  const key = rk.live(code, who.userId);
  const [mineHash, theirHash] = await Promise.all([
    store.hGetAll(key),
    store.hGetAll(rk.live(code, oppId)),
  ]);
  const mine = parseEntries(mineHash);
  const tl = computeTimeline(
    room.s0 ? Number(room.s0) : null,
    mine,
    parseEntries(theirHash),
    now
  );
  if (tl.phase === 'lobby' || tl.phase === 'countdown')
    throw new GameError(409, 'The duel has not started yet.');

  if (!mine[idx]) {
    const w = tl.rounds[idx];
    const open = tl.phase === 'guess' && tl.index === idx;
    const grace =
      tl.phase === 'reveal' &&
      tl.index === idx &&
      w !== undefined &&
      now <= w.deadline + LIVE_TIMING.graceMs;
    if (!open && !grace) throw new GameError(409, 'Time is up for that round.');
    const round = puzzleFor(puzzleIds(room)[idx] as string);
    if (!isRatio(r.ratio, round.minRatio, round.maxRatio))
      throw new GameError(400, 'Ratio out of range');
    await store.hSetNX(
      key,
      `r${idx}`,
      JSON.stringify({ guess: r.ratio, t: now })
    );
    await store.expire(key, 7 * 24 * 60 * 60);
  }
  return getLive(store, who, code, now);
}
