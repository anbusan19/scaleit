/** Types shared by client and server. Must never import the answer catalog. */

export const SCHEMA_VERSION = 1;

export type Axis = 'height' | 'width';
export type Measure = 'height' | 'width' | 'length' | 'diameter';

/** Object info that is safe to show before the guess is locked (no dimensions). */
export type PublicObject = {
  assetId: string;
  name: string;
  axis: Axis;
  measure: Measure;
  keepCase: boolean;
};

export type PublicRound = {
  index: number;
  reference: PublicObject;
  /** Reference dimension in meters, shown consistently. */
  referenceDimensionM: number;
  target: PublicObject;
  minRatio: number;
  maxRatio: number;
};

export type GuessRequest = {
  challengeId: string;
  roundIndex: number;
  ratio: number;
  requestId: string;
};

export type RoundReveal = {
  roundIndex: number;
  guess: number;
  actualRatio: number;
  actualDimensionM: number;
  score: number;
  percentError: number;
  fact: string;
  sourceUrl: string;
  /** Live duels only: the round timed out with no answer (scores 0). */
  missed?: boolean;
};

export type GuessResponse = {
  reveal: RoundReveal;
  nextRoundIndex: number | null;
  complete: boolean;
  totalScore: number;
};

export type GameState = {
  challengeId: string;
  number: number;
  rounds: PublicRound[];
  reveals: RoundReveal[];
  complete: boolean;
  totalScore: number;
};

export type ApiError = { status: 'error'; message: string };

export type CommunityStats = {
  playerCount: number;
  average: number | null;
  /** Counts per 50-point bucket: 0-49, 50-99, ..., 450-500. */
  distribution: number[];
  percentile: number | null;
};

export type ResultsResponse = {
  state: GameState;
  stats: CommunityStats;
  rank: number | null;
  streak: { current: number; best: number };
};

export type LeaderboardEntry = {
  rank: number;
  username: string;
  score: number;
  isMe: boolean;
};

export type LeaderboardResponse = {
  entries: LeaderboardEntry[];
  total: number;
  offset: number;
  /** The caller's own standing on this board, even outside the page. */
  me: { rank: number; score: number } | null;
};

export type GameMode = 'daily' | 'practice' | 'endless';
export type RunMode = Exclude<GameMode, 'daily'>;

/** Mode-agnostic play state used by the round screens. */
export type PlayState = {
  id: string;
  mode: GameMode | 'room';
  rounds: PublicRound[];
  reveals: RoundReveal[];
  complete: boolean;
  totalScore: number;
  /** Fixed round count, or null when the mode continues until you miss. */
  maxRounds: number | null;
};

export type RunGuessResponse = { reveal: RoundReveal; state: PlayState };

export type BoardId = 'daily' | 'endless';

export type FriendsState = {
  friends: string[];
  /** Usernames that asked to be your friend. */
  incoming: string[];
  /** Usernames you asked and who have not answered. */
  outgoing: string[];
};

export type FriendAction =
  'request' | 'accept' | 'decline' | 'cancel' | 'remove';

export const FRIEND_LIMITS = {
  friends: 100,
  incoming: 50,
  outgoing: 30,
} as const;

export function isUsername(v: unknown): v is string {
  return typeof v === 'string' && /^[A-Za-z0-9_-]{3,20}$/.test(v);
}

export type RoomKind = 'room' | 'duel';

export type RoomPlayer = {
  username: string;
  isMe: boolean;
  status: 'invited' | 'playing' | 'finished';
  /** Rounds locked so far. */
  rounds: number;
  /** Hidden (null) until the viewer has finished, so nobody plays to beat a known number. */
  score: number | null;
};

export type RoomView = {
  code: string;
  kind: RoomKind;
  /** Live duels are played together, in real time. */
  live: boolean;
  host: string;
  hostIsMe: boolean;
  /** Only members see the player list. */
  players: RoomPlayer[];
  playerCount: number;
  max: number;
  joined: boolean;
  canJoin: boolean;
  declined: boolean;
  /** Your play state once joined. */
  you: PlayState | null;
  /** Duel outcome once both players have finished. */
  outcome: 'win' | 'lose' | 'tie' | null;
};

export type RoomSummary = {
  code: string;
  kind: RoomKind;
  live: boolean;
  host: string;
  hostIsMe: boolean;
  playerCount: number;
  /** Whether you have finished your five rounds. */
  done: boolean;
};

export type RoomsList = {
  rooms: RoomSummary[];
  /** Duel invitations waiting for your answer. */
  invites: { code: string; from: string; live: boolean }[];
};

export const ROOM_LIMITS = { players: 12, perUser: 20, inbox: 20 } as const;
export const ROOM_CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/;

/** Shared clock for live duels (milliseconds). */
export const LIVE_TIMING = {
  roundMs: 20000,
  revealMs: 7000,
  countdownMs: 4000,
  /** Network allowance for an answer sent right at the buzzer. */
  graceMs: 1000,
} as const;

export type LivePhase = 'lobby' | 'countdown' | 'guess' | 'reveal' | 'done';

export type LiveRoundResult = {
  index: number;
  me: RoundReveal;
  opponent: {
    guess: number;
    score: number;
    percentError: number;
    missed: boolean;
  };
};

export type LiveState = {
  code: string;
  /** Server clock when this was built; clients correct for their own offset. */
  serverNow: number;
  phase: LivePhase;
  /** Current round, 0-based. */
  index: number;
  me: { username: string; ready: boolean; locked: boolean };
  opponent: {
    username: string;
    joined: boolean;
    ready: boolean;
    locked: boolean;
  };
  /** When round 1 starts, once both players are ready. */
  startsAt: number | null;
  roundStartsAt: number | null;
  /** End of the answer window for the current round. */
  deadline: number | null;
  /** When the next round begins (reveal ends); null on the last round. */
  nextStartsAt: number | null;
  rounds: PublicRound[];
  /** Results for rounds that have ended. */
  results: LiveRoundResult[];
  totals: { me: number; opponent: number };
  outcome: 'win' | 'lose' | 'tie' | null;
};
