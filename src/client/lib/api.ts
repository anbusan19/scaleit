import type {
  ApiError,
  BoardId,
  FriendAction,
  FriendsState,
  GameState,
  GuessResponse,
  LiveState,
  LeaderboardResponse,
  PlayState,
  RoomKind,
  RoomsList,
  RoomView,
  ResultsResponse,
  RunGuessResponse,
  RunMode,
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

const requestId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  game: () => request<GameState>('/api/game'),
  guess: (challengeId: string, roundIndex: number, ratio: number) =>
    request<GuessResponse>(
      '/api/game/guess',
      post({ challengeId, roundIndex, ratio, requestId: requestId() })
    ),
  results: () => request<ResultsResponse>('/api/game/results'),
  profile: () =>
    request<{ lastDate: string | null; current: number; best: number }>(
      '/api/profile'
    ),
  leaderboard: (
    board: BoardId = 'daily',
    offset = 0,
    limit = 10,
    scope: 'all' | 'friends' = 'all'
  ) =>
    request<LeaderboardResponse>(
      `/api/leaderboard?board=${board}&offset=${offset}&limit=${limit}&scope=${scope}`
    ),
  rooms: () => request<RoomsList>('/api/rooms'),
  createRoom: (kind: RoomKind, invite?: string, live = false) =>
    request<RoomView>('/api/rooms', post({ kind, invite, live })),
  liveState: (code: string) => request<LiveState>(`/api/rooms/${code}/live`),
  liveReady: (code: string) =>
    request<LiveState>(`/api/rooms/${code}/ready`, { method: 'POST' }),
  liveGuess: (code: string, roundIndex: number, ratio: number) =>
    request<LiveState>(
      `/api/rooms/${code}/live-guess`,
      post({ roundIndex, ratio, requestId: requestId() })
    ),
  room: (code: string) => request<RoomView>(`/api/rooms/${code}`),
  joinRoom: (code: string) =>
    request<RoomView>(`/api/rooms/${code}/join`, { method: 'POST' }),
  declineDuel: (code: string) =>
    request<RoomsList>(`/api/rooms/${code}/decline`, { method: 'POST' }),
  roomGuess: (code: string, roundIndex: number, ratio: number) =>
    request<RunGuessResponse>(
      `/api/rooms/${code}/guess`,
      post({ roundIndex, ratio, requestId: requestId() })
    ),
  friends: () => request<FriendsState>('/api/friends'),
  friendAction: (action: FriendAction, username: string) =>
    request<FriendsState>(`/api/friends/${action}`, post({ username })),
  run: (mode: RunMode) =>
    request<{ run: PlayState | null }>(`/api/run/${mode}`),
  startRun: (mode: RunMode) =>
    request<PlayState>(`/api/run/${mode}/start`, { method: 'POST' }),
  runGuess: (mode: RunMode, runId: string, roundIndex: number, ratio: number) =>
    request<RunGuessResponse>(
      `/api/run/${mode}/guess`,
      post({ runId, roundIndex, ratio, requestId: requestId() })
    ),
};
