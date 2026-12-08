import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { Play, Trophy, Users } from 'lucide-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useTheme, useUiScale } from './lib/theme';
import { HomeScene } from './components/scenes/HomeScene';
import { ThemeToggle } from './components/ThemeToggle';

export const Splash = () => {
  const { mode, toggleMode, dither } = useTheme();
  useUiScale();
  return (
    <>
      {dither === 'off' ? null : <HomeScene mode={mode} />}
      <div className="above" style={{ position: 'fixed', top: 8, right: 8 }}>
        <ThemeToggle mode={mode} onToggle={toggleMode} />
      </div>
      <main className="above app flex flex-col items-center justify-center gap-8 px-6 text-center max-w-sm mx-auto">
        <div className="flex flex-col items-center gap-3">
          <h1
            style={{
              fontWeight: 700,
              fontSize: 44,
              letterSpacing: '-0.03em',
              lineHeight: 1,
            }}
          >
            scaleit.
          </h1>
          <p style={{ fontSize: 14, fontWeight: 400, opacity: 0.85 }}>
            How big is your world?
          </p>
        </div>
        <div className="flex items-center gap-5">
          <button
            className="round-btn"
            aria-label="Play"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          >
            <Play size={28} fill="currentColor" aria-hidden="true" />
          </button>
          <button
            className="round-btn secondary"
            aria-label="Leaderboard"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'leaderboard')}
          >
            <Trophy size={26} aria-hidden="true" />
          </button>
          <button
            className="round-btn secondary"
            aria-label="Rooms"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'rooms')}
          >
            <Users size={26} aria-hidden="true" />
          </button>
        </div>
      </main>
    </>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
