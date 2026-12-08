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
import {
  createRoom,
  declineDuel,
  getMyRooms,
  getRoom,
  joinRoom,
  submitRoomGuess,
} from '../services/rooms.ts';
import {
  answerRequest,
  cancelRequest,
  friendIds,
  getFriends,
  removeFriend,
  sendRequest,
  type ResolveUser,
} from '../services/friends.ts';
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
  status: 400 | 401 | 403 | 404 | 409 | 500,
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
    const scope = c.req.query('scope') ?? 'all';
    if (scope !== 'all' && scope !== 'friends') {
      return fail(c, 400, 'Unknown scope');
    }
    const only =
      scope === 'friends' ? await friendIds(store, who.userId) : undefined;
    if (board === 'endless') {
      return c.json(
        await getEndlessLeaderboard(store, who.userId, offset, limit, only)
      );
    }
    if (board !== 'daily') return fail(c, 400, 'Unknown leaderboard');
    return c.json(
      await getLeaderboard(store, utcDate(), who.userId, offset, limit, only)
    );
  } catch (e) {
    return handleError(c, e);
  }
});

const resolveUser: ResolveUser = async (username) => {
  try {
    const u = await reddit.getUserByUsername(username);
    return u ? { userId: u.id, username: u.username } : null;
  } catch {
    return null;
  }
};

api.get('/friends', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await getFriends(store, who.userId));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/friends/:action', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const body: unknown = await c.req.json().catch(() => null);
    const username =
      typeof body === 'object' && body !== null && 'username' in body
        ? body.username
        : undefined;
    switch (c.req.param('action')) {
      case 'request':
        return c.json(await sendRequest(store, resolveUser, who, username));
      case 'accept':
        return c.json(await answerRequest(store, who, username, true));
      case 'decline':
        return c.json(await answerRequest(store, who, username, false));
      case 'cancel':
        return c.json(await cancelRequest(store, who, username));
      case 'remove':
        return c.json(await removeFriend(store, who, username));
      default:
        return fail(c, 400, 'Unknown action');
    }
  } catch (e) {
    return handleError(c, e);
  }
});

api.get('/rooms', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await getMyRooms(store, who));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/rooms', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const body: unknown = await c.req.json().catch(() => null);
    return c.json(await createRoom(store, who, body));
  } catch (e) {
    return handleError(c, e);
  }
});

api.get('/rooms/:code', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await getRoom(store, who, c.req.param('code')));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/rooms/:code/join', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await joinRoom(store, who, c.req.param('code')));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/rooms/:code/decline', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    return c.json(await declineDuel(store, who, c.req.param('code')));
  } catch (e) {
    return handleError(c, e);
  }
});

api.post('/rooms/:code/guess', async (c) => {
  try {
    const who = await identify();
    if (!who) return fail(c, 401, 'Sign in to Reddit to play.');
    const body: unknown = await c.req.json().catch(() => null);
    return c.json(await submitRoomGuess(store, who, c.req.param('code'), body));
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
