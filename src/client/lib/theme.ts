import { useCallback, useLayoutEffect, useState } from 'react';
import {
  isDitherPref,
  isThemeId,
  themeForDate,
  type DitherPref,
  type ThemeId,
} from '../../shared/theme';

export type Mode = 'light' | 'dark';

const KEY = 'scaleit.prefs.v1';

type Prefs = { mode?: Mode; theme?: ThemeId; dither?: DitherPref };

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function load(): Prefs {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const o = (raw ?? {}) as Record<string, unknown>;
    const prefs: Prefs = {};
    if (o.mode === 'light' || o.mode === 'dark') prefs.mode = o.mode;
    if (isThemeId(o.theme)) prefs.theme = o.theme;
    if (isDitherPref(o.dither)) prefs.dither = o.dither;
    return prefs;
  } catch {
    return {};
  }
}

function save(p: Prefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage can be blocked inside the Reddit iframe; keep in memory only */
  }
}

function systemMode(): Mode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/**
 * Daily themed palette plus light/dark mode. Mode follows the system until the
 * user toggles it; the choice is stored when storage is available.
 */
export function useTheme() {
  const daily = themeForDate(todayUtc());
  const [prefs, setPrefs] = useState<Prefs>(load);
  const theme = prefs.theme ?? daily;
  const mode: Mode = prefs.mode ?? systemMode();

  useLayoutEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = theme;
    if (prefs.mode) el.dataset.mode = prefs.mode;
    else delete el.dataset.mode;
  }, [theme, prefs.mode]);

  const update = useCallback((patch: Prefs, clear: (keyof Prefs)[] = []) => {
    setPrefs((cur) => {
      const next: Prefs = { ...cur, ...patch };
      clear.forEach((k) => delete next[k]);
      save(next);
      return next;
    });
  }, []);

  return {
    theme,
    daily,
    mode,
    /** Whether the palette follows the daily rotation. */
    themeIsDaily: prefs.theme === undefined,
    setTheme: (t: ThemeId) => update({ theme: t }),
    useDailyTheme: () => update({}, ['theme']),
    /** 'system' follows the device setting. */
    modePref: (prefs.mode ?? 'system') as Mode | 'system',
    setMode: (m: Mode | 'system') =>
      m === 'system' ? update({}, ['mode']) : update({ mode: m }),
    dither: prefs.dither ?? ('auto' as DitherPref),
    setDither: (d: DitherPref) => update({ dither: d }),
    resetPrefs: () => update({}, ['mode', 'theme', 'dither']),
    toggleMode: () => update({ mode: mode === 'dark' ? 'light' : 'dark' }),
  };
}

/**
 * Scales the whole UI up on large screens (desktop windows, fullscreen) via the
 * --z CSS variable, which `.app` applies as CSS zoom. Phones and short inline
 * frames stay at 1.
 */
export function useUiScale() {
  useLayoutEffect(() => {
    const apply = () => {
      const z = Math.max(
        1,
        Math.min(window.innerHeight / 720, window.innerWidth / 460, 1.6)
      );
      document.documentElement.style.setProperty('--z', z.toFixed(3));
    };
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, []);
}
