export const ROUND_COUNT = 5;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function isChallengeId(v: unknown): v is string {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function isRoundIndex(
  v: unknown,
  count: number = ROUND_COUNT
): v is number {
  return Number.isInteger(v) && (v as number) >= 0 && (v as number) < count;
}

export function isRatio(v: unknown, min = 1e-3, max = 1e3): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

export function isRequestId(v: unknown): v is string {
  return typeof v === 'string' && REQUEST_ID_RE.test(v);
}
