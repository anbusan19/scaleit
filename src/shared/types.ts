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
  mode: GameMode;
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
