import type { Measure, PublicObject } from '../../shared/types';

export function fmtMeters(m: number): string {
  if (m >= 100) return `${Math.round(m)} m`;
  if (m >= 10) return `${m.toFixed(1)} m`;
  if (m >= 1) return `${m.toFixed(2)} m`;
  return `${(m * 100).toFixed(m * 100 < 10 ? 1 : 0)} cm`;
}

export function fmtRatio(r: number): string {
  return r >= 10 ? r.toFixed(1) : r.toFixed(2);
}

export function fmtPercentError(p: number): string {
  const abs = Math.abs(p);
  if (abs < 0.05) return 'Spot on';
  const text =
    abs >= 100 ? Math.round(abs).toString() : abs.toFixed(abs < 10 ? 1 : 0);
  return p > 0 ? `${text}% too big` : `${text}% too small`;
}

/** Name for use mid-sentence: lower-case common nouns, keep proper nouns. */
export function inline(o: PublicObject): string {
  return o.keepCase ? o.name : o.name.charAt(0).toLowerCase() + o.name.slice(1);
}

export function measureWord(m: Measure): string {
  return m;
}

export type ResultState = 'excellent' | 'close' | 'off';

export function resultState(score: number): ResultState {
  return score >= 80 ? 'excellent' : score >= 50 ? 'close' : 'off';
}

export const RESULT_LABEL: Record<ResultState, string> = {
  excellent: 'Excellent',
  close: 'Close',
  off: 'Way off',
};

/** Clipboard share text only (not shown in the UI). */
export function shareText(
  number: number,
  total: number,
  scores: number[]
): string {
  const pad = String(number).padStart(3, '0');
  const sq = (s: number) => (s >= 80 ? '🟩' : s >= 50 ? '🟨' : '🟥');
  return `ScaleIt #${pad} — ${total}/500\n${scores.map(sq).join(' ')}\nHow well do you know the size of the world?`;
}
