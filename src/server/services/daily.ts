import { PUZZLES, type PuzzleRound } from '../catalog/puzzles.ts';
import { ROUND_COUNT, isChallengeId } from '../../shared/validation.ts';

export const SELECTION_VERSION = 1;
/** Challenge #1 date (UTC). */
export const LAUNCH_DATE = '2026-12-08';

const DAY_MS = 86_400_000;

export function utcDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function dayIndex(date: string): number {
  if (!isChallengeId(date)) throw new Error('Invalid challenge date');
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${LAUNCH_DATE}T00:00:00Z`)) /
      DAY_MS
  );
}

export function challengeNumber(date: string): number {
  return dayIndex(date) + 1;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j] as T, arr[i] as T];
  }
  return arr;
}

/**
 * Deterministic, versioned selection of the five puzzles for a date.
 * Each epoch shuffles the pool once and hands out consecutive chunks of five,
 * so puzzles do not repeat within an epoch (floor(pool / 5) days).
 */
export function selectPuzzleIds(
  date: string,
  pool: readonly PuzzleRound[] = PUZZLES
): string[] {
  const perEpoch = Math.floor(pool.length / ROUND_COUNT);
  if (perEpoch < 1) throw new Error('Puzzle pool too small');
  const n = Math.max(0, dayIndex(date));
  const epoch = Math.floor(n / perEpoch);
  const slot = n % perEpoch;
  const order = shuffled(pool, SELECTION_VERSION * 1_000_003 + epoch);
  return order
    .slice(slot * ROUND_COUNT, slot * ROUND_COUNT + ROUND_COUNT)
    .map((x) => x.id);
}
