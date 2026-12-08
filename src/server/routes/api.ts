import { Hono } from 'hono';
import type { Context } from 'hono';
import { context, reddit } from '@devvit/web/server';
import { devvitStore } from '../services/devvitStore.ts';
import { utcDate } from '../services/daily.ts';
import {
  GameError,
  getGameState,
  submitGuess,
  type Identity,
} from '../services/session.ts';
import {
  getEndlessLeaderboard,
  getLeaderboard,
  getRank,
  getStats,
} from '../services/leaderboard.ts';
import {
  getRun,
  isRunMode,
  startRun,
  submitRunGuess,
} from '../services/runs.ts';
import { keys } from '../services/store.ts';
import { allowRequest } from '../services/rateLimit.ts';
import type { ApiError, ResultsResponse } from '../../shared/types.ts';

export const api = new Hono();

const store = devvitStore;

api.use('*', async (c, next) => {
  const userId = context.userId;
  if (userId && !(await allowRequest(store, userId))) {
    return c.json<ApiError>(
      { status: 'error', message: 'Too many requests. Please slow down.' },
      429
    );
  }
  await next();
});

async function identify(): Promise<Identity | null> {
  const userId = context.userId;
  if (!userId) return null;
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  return { userId, username };
}

function fail(
  c: Context,
  status: 400 | 401 | 403 | 409 | 500,
  message: string
) {
  return c.json<ApiError>({ status: 'error', message }, status);
}

function handleError(c: Context, error: unknown) {
  if (error instanceof GameError) return fail(c, error.status, error.message);
  console.error(
    'API error:',
    error instanceof Error ? error.message : 'unknown'
  );
  return fail(c, 500, 'Something went wrong. Please try again.');
}

api.get('/game', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await getGameState(store, utcDate(), who.userId));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/game/start', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await getGameState(store, utcDate(), who.userId));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/game/guess', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const body: unknown = await c.req.json().catch(() => null);
    return c.json(await submitGuess(store, utcDate(), who, body));
  } catch (e) {
    return handleError(c, e);
  }
});

api.get('/game/results', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const date = utcDate();
    const state = await getGameState(store, date, who.userId);
    if (!state.complete)
      return fail(c, 403, 'Finish all five rounds to see results.');
    const [stats, rank, profile] = await Promise.all([
      getStats(store, date, state.totalScore),
      getRank(store, date, state.totalScore),
      store.hGetAll(keys.profile(who.userId)),
    ]);
    return c.json<ResultsResponse>({
      state,
      stats,
      rank,
      streak: {
        current: Number(profile.current ?? 0),
        best: Number(profile.best ?? 0),
      },
    });
  } catch (e) {
    return handleError(c, e);
  }
});

api.get('/leaderboard', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const offset = Number(c.req.query('offset') ?? 0);
    const limit = Number(c.req.query('limit') ?? 10);
    const board = c.req.query('board') ?? 'daily';
    if (board === 'endless') {
      return c.json(
        await getEndlessLeaderboard(store, who.userId, offset, limit)
      );
    }
    if (board !== 'daily') return fail(c, 400, 'Unknown leaderboard');
    return c.json(
      await getLeaderboard(store, utcDate(), who.userId, offset, limit)
    );
  } catch (e) {
    return handleError(c, e);
  }
});

api.get('/run/:mode', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const mode = c.req.param('mode');
    if (!isRunMode(mode)) return fail(c, 400, 'Unknown mode');
    return c.json({ run: await getRun(store, who, mode) });
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/run/:mode/start', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const mode = c.req.param('mode');
    if (!isRunMode(mode)) return fail(c, 400, 'Unknown mode');
    return c.json(await startRun(store, who, mode));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/run/:mode/guess', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const mode = c.req.param('mode');
    if (!isRunMode(mode)) return fail(c, 400, 'Unknown mode');
    const body: unknown = await c.req.json().catch(() => null);
    return c.json(await submitRunGuess(store, who, mode, body));
  } catch (e) {
    return handleError(c, e);
  }
});

api.get('/profile', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const p = await store.hGetAll(keys.profile(who.userId));
    return c.json({
      lastDate: p.lastDate ?? null,
      current: Number(p.current ?? 0),
      best: Number(p.best ?? 0),
    });
  } catch (e) {
    return handleError(c, e);
  }
});
