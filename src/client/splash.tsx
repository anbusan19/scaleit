import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { Play, Trophy, Users } from 'lucide-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useTheme, useUiScale } from './lib/theme';
import { ditherIntensity } from '../shared/theme';
import { DitherBackground } from './components/DitherBackground';
import { ThemeToggle } from './components/ThemeToggle';

export const Splash = () => {
  const { theme, mode, toggleMode, dither } = useTheme();
  const intensity = ditherIntensity(dither, 'home', mode);
  useUiScale();
  return (
    <>
      {intensity === null ? null : (
        <DitherBackground theme={theme} mode={mode} intensity={intensity} />
      )}
      <div className="above" style={{ position: 'fixed', top: 8, right: 8 }}>
        <ThemeToggle mode={mode} onToggle={toggleMode} />
      </div>
      <main className="above app flex flex-col items-center justify-center gap-8 px-6 text-center max-w-sm mx-auto">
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
