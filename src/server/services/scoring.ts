export const MAX_ROUND_SCORE = 100;
export const ROUNDS_PER_GAME = 5;
export const MAX_TOTAL_SCORE = MAX_ROUND_SCORE * ROUNDS_PER_GAME;

const TOLERANCE = Math.log(1.02);
const ZERO_AT = Math.log(2);

/** Round score 0-100 based on multiplicative (log-ratio) error. */
export function scoreRound(guess: number, actual: number): number {
  if (
    !Number.isFinite(guess) ||
    !Number.isFinite(actual) ||
    guess <= 0 ||
    actual <= 0
  ) {
    throw new Error('Invalid ratio');
  }
  const error = Math.abs(Math.log(guess / actual));
  const raw = 100 * (1 - Math.max(0, error - TOLERANCE) / ZERO_AT);
  return Math.max(0, Math.min(MAX_ROUND_SCORE, Math.round(raw)));
}

/** Signed percentage error shown on reveal: 100 * (guess / actual - 1). */
export function percentError(guess: number, actual: number): number {
  if (
    !Number.isFinite(guess) ||
    !Number.isFinite(actual) ||
    guess <= 0 ||
    actual <= 0
  ) {
    throw new Error('Invalid ratio');
  }
  return 100 * (guess / actual - 1);
}

export function totalScore(roundScores: readonly number[]): number {
  return roundScores.reduce((sum, s) => sum + s, 0);
}
