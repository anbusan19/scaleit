import type {
  ApiError,
  GameState,
  GuessResponse,
  LeaderboardResponse,
  ResultsResponse,
} from '../../shared/types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (body as ApiError | null)?.message ?? 'Request failed. Please try again.';
    throw new Error(msg);
  }
  return body as T;
}

export const api = {
  game: () => request<GameState>('/api/game'),
  guess: (challengeId: string, roundIndex: number, ratio: number) =>
    request<GuessResponse>('/api/game/guess', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        challengeId,
        roundIndex,
        ratio,
        requestId: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      }),
    }),
  profile: () =>
    request<{ lastDate: string | null; current: number; best: number }>(
      '/api/profile'
    ),
  results: () => request<ResultsResponse>('/api/game/results'),
  leaderboard: (offset = 0, limit = 10) =>
    request<LeaderboardResponse>(
      `/api/leaderboard?offset=${offset}&limit=${limit}`
    ),
};
