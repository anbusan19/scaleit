export function fmtMeters(m: number): string {
  if (m >= 100) return `${Math.round(m)} m`;
  if (m >= 10) return `${m.toFixed(1).replace(/\.0$/, '')} m`;
  if (m >= 1) return `${m.toFixed(2).replace(/0$/, '').replace(/\.0$/, '')} m`;
  return `${Math.round(m * 100)} cm`;
}

export function fmtRatio(r: number): string {
  return r >= 10 ? r.toFixed(1) : r.toFixed(2);
}

export function fmtPercentError(p: number): string {
  const abs = Math.abs(p);
  const text =
    abs >= 100 ? Math.round(abs).toString() : abs.toFixed(abs < 10 ? 1 : 0);
  if (abs < 0.05) return 'Spot on';
  return p > 0 ? `Too big by ${text}%` : `Too small by ${text}%`;
}

export function scoreEmoji(score: number): string {
  return score >= 80 ? '🟩' : score >= 50 ? '🟨' : '🟥';
}

export function scoreLabel(score: number): string {
  return score >= 80 ? 'close' : score >= 50 ? 'near' : 'far';
}

export function shareText(
  number: number,
  total: number,
  scores: number[]
): string {
  const pad = String(number).padStart(3, '0');
  return `ScaleIt #${pad} — ${total}/500\n${scores.map(scoreEmoji).join(' ')}\nHow well do you know the size of the world?`;
}
