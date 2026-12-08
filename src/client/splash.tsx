import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { ArrowRight } from 'lucide-react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameState } from '../shared/types';
import { dayIndex, secondsUntilNextUtcDay } from '../shared/theme';
import { api } from './lib/api';
import { todayUtc, useTheme } from './lib/theme';
import { DitherBackground } from './components/DitherBackground';
import { ResizeDemo } from './components/ResizeDemo';

function useCountdown() {
  const [secs, setSecs] = useState(() => secondsUntilNextUtcDay());
  useEffect(() => {
    const id = setInterval(() => setSecs(secondsUntilNextUtcDay()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(secs / 3600))}:${p(Math.floor((secs % 3600) / 60))}:${p(secs % 60)}`;
}

export const Splash = () => {
  const { theme } = useTheme();
  const countdown = useCountdown();
  const [game, setGame] = useState<GameState | null>(null);
  const [streak, setStreak] = useState(0);
  const number = String(dayIndex(todayUtc()) + 1).padStart(3, '0');

  useEffect(() => {
    let cancelled = false;
    api
      .game()
      .then((g) => !cancelled && setGame(g))
      .catch(() => undefined);
    api
      .profile()
      .then((p) => !cancelled && setStreak(p.current))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const played = game?.reveals.length ?? 0;
  const label = game?.complete
    ? 'See your results'
    : played > 0
      ? `Continue · round ${played + 1} of 5`
      : "Play today's challenge";
  const status = game?.complete
    ? `Today ${game.totalScore}/500`
    : played > 0
      ? `${game?.totalScore ?? 0} pts so far`
      : '5 rounds · 500 points';

  return (
    <>
      <DitherBackground theme={theme} />
      <main className="above flex flex-col items-center justify-center min-h-screen gap-3 px-5 py-4 text-center max-w-md mx-auto">
        <div
          className="mono flex w-full justify-between text-xs"
          style={{ color: 'var(--muted)' }}
        >
          <span>DAILY NO. {number}</span>
          <span aria-label="Time until the next challenge">
            NEXT IN {countdown}
          </span>
        </div>

        <h1 className="h-wordmark">scaleit.</h1>

        <div className="surface w-full px-3 pt-3 pb-1">
          <ResizeDemo />
        </div>

        <div>
          <p style={{ fontWeight: 600, fontSize: 22 }}>Scale it up.</p>
          <p style={{ fontWeight: 600, fontSize: 22 }}>
            How big is your world?
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
            Estimate the size. Trust your intuition.
          </p>
        </div>

        <button
          className="btn w-full"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          {label}
          <ArrowRight size={16} aria-hidden="true" />
        </button>

        <p
          className="mono text-xs"
          style={{ color: 'var(--muted)', fontWeight: 500 }}
        >
          {status}
          {streak > 0 ? ` · streak ${streak}` : ''}
        </p>
      </main>
    </>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
