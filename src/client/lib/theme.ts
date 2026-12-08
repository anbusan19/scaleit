import { useLayoutEffect, useState } from 'react';
import { themeForDate, type ThemeId } from '../../shared/theme';

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Today's themed palette, with an optional in-session override. */
export function useTheme() {
  const daily = themeForDate(todayUtc());
  const [override, setOverride] = useState<ThemeId | null>(null);
  const theme = override ?? daily;
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return { theme, daily, setTheme: setOverride };
}
