/** Types shared by client and server. Must never import the answer catalog. */

export const SCHEMA_VERSION = 1;

export type Axis = 'height' | 'width';

/** Object info that is safe to show before the guess is locked (no dimensions). */
export type PublicObject = {
  assetId: string;
  name: string;
  axis: Axis;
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
