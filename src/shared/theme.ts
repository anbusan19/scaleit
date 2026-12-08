import { isChallengeId } from './validation.ts';

export const THEMES = [
  'sunday-morning',
  'botanical',
  'soft-retro',
  'daydream',
] as const;
export type ThemeId = (typeof THEMES)[number];

export const THEME_LABELS: Record<ThemeId, string> = {
  'sunday-morning': 'Sunday Morning',
  botanical: 'Botanical',
  'soft-retro': 'Soft Retro',
  daydream: 'Daydream',
};

/** Challenge #1 date (UTC). */
export const LAUNCH_DATE = '2026-12-08';

const DAY_MS = 86_400_000;

export function dayIndex(date: string): number {
  if (!isChallengeId(date)) throw new Error('Invalid challenge date');
  return Math.round(
    (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${LAUNCH_DATE}T00:00:00Z`)) /
      DAY_MS
  );
}

/** Daily theme rotation; launch day is Sunday Morning. */
export function themeForDate(date: string): ThemeId {
  const n = dayIndex(date);
  return THEMES[
    ((n % THEMES.length) + THEMES.length) % THEMES.length
  ] as ThemeId;
}

export function isThemeId(v: unknown): v is ThemeId {
  return typeof v === 'string' && (THEMES as readonly string[]).includes(v);
}

/** Seconds until the next UTC midnight. */
export function secondsUntilNextUtcDay(now: Date = new Date()): number {
  const next = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1
  );
  return Math.max(0, Math.ceil((next - now.getTime()) / 1000));
}

/** Background dither preference. `auto` uses each page's own default. */
export const DITHER_PREFS = ['auto', 'off', 'calm', 'vivid'] as const;
export type DitherPref = (typeof DITHER_PREFS)[number];

export function isDitherPref(v: unknown): v is DitherPref {
  return (
    typeof v === 'string' && (DITHER_PREFS as readonly string[]).includes(v)
  );
}

/**
 * Dither intensity multiplier for a page, or null when the user turned the
 * background off. The home screen is richer than gameplay pages, and dark mode
 * is always calmer than light so it does not glare.
 */
export function ditherIntensity(
  pref: DitherPref,
  page: 'home' | 'app',
  mode: 'light' | 'dark'
): number | null {
  if (pref === 'off') return null;
  const dark = mode === 'dark';
  if (pref === 'calm') return 1;
  if (pref === 'vivid') return dark ? 1.5 : 1.8;
  if (page === 'home') return dark ? 1.3 : 2.4;
  return 1;
}
