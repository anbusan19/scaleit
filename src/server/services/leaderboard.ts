import { keys, type Store } from './store.ts';
import type {
  CommunityStats,
  LeaderboardResponse,
} from '../../shared/types.ts';

export const MAX_PAGE = 50;
const SCAN_CAP = 5000;

export async function getStats(
  store: Store,
  date: string,
  myScore: number | null
): Promise<CommunityStats> {
  const all = await store.zRangeDesc(keys.leaderboard(date), 0, SCAN_CAP - 1);
  const distribution = new Array<number>(11).fill(0);
  let sum = 0;
  for (const { score } of all) {
    distribution[Math.min(10, Math.floor(score / 50))]! += 1;
    sum += score;
  }
  const playerCount = all.length;
  const below =
    myScore === null ? 0 : all.filter((e) => e.score < myScore).length;
  return {
    playerCount,
    average: playerCount ? Math.round((sum / playerCount) * 10) / 10 : null,
    distribution,
    percentile:
      myScore !== null && playerCount
        ? Math.round((below / playerCount) * 100)
        : null,
  };
}

/** Competition ranking: equal totals share a rank. */
export async function getRank(
  store: Store,
  date: string,
  myScore: number | null
): Promise<number | null> {
  if (myScore === null) return null;
  const all = await store.zRangeDesc(keys.leaderboard(date), 0, SCAN_CAP - 1);
  return all.filter((e) => e.score > myScore).length + 1;
}

export async function getBoard(
  store: Store,
  boardKey: string,
  namesKey: string,
  myUserId: string,
  offset: number,
  limit: number,
  only?: ReadonlySet<string>
): Promise<LeaderboardResponse> {
  const safeOffset = Math.max(0, Math.floor(offset) || 0);
  const safeLimit = Math.min(MAX_PAGE, Math.max(1, Math.floor(limit) || 10));
  const everyone = await store.zRangeDesc(boardKey, 0, SCAN_CAP - 1);
  const all = only ? everyone.filter((e) => only.has(e.member)) : everyone;
  const total = only ? all.length : await store.zCard(boardKey);
  const names = await store.hGetAll(namesKey);
  const page = all.slice(safeOffset, safeOffset + safeLimit);
  const entries = page.map((e) => ({
    rank: all.filter((x) => x.score > e.score).length + 1,
    username: names[e.member] ?? 'anonymous',
    score: e.score,
    isMe: e.member === myUserId,
  }));
  const mine = all.find((e) => e.member === myUserId);
  const me = mine
    ? {
        rank: all.filter((x) => x.score > mine.score).length + 1,
        score: mine.score,
      }
    : null;
  return { entries, total, offset: safeOffset, me };
}

export function getLeaderboard(
  store: Store,
  date: string,
  myUserId: string,
  offset: number,
  limit: number,
  only?: ReadonlySet<string>
): Promise<LeaderboardResponse> {
  return getBoard(
    store,
    keys.leaderboard(date),
    keys.names(date),
    myUserId,
    offset,
    limit,
    only
  );
}

export function getEndlessLeaderboard(
  store: Store,
  myUserId: string,
  offset: number,
  limit: number,
  only?: ReadonlySet<string>
): Promise<LeaderboardResponse> {
  return getBoard(
    store,
    keys.leaderboard('endless'),
    keys.names('endless'),
    myUserId,
    offset,
    limit,
    only
  );
}
