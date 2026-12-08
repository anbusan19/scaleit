import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { ArrowRight, Trophy } from 'lucide-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useTheme, useUiScale } from './lib/theme';
import { DitherBackground } from './components/DitherBackground';
import { LogoMark } from './components/Logo';
import { ThemeToggle } from './components/ThemeToggle';

export const Splash = () => {
  const { theme, mode, toggleMode } = useTheme();
  useUiScale();
  return (
    <>
      <DitherBackground theme={theme} mode={mode} />
      <div className="above" style={{ position: 'fixed', top: 8, right: 8 }}>
        <ThemeToggle mode={mode} onToggle={toggleMode} />
      </div>
      <main className="above app flex flex-col items-center justify-center gap-5 px-6 text-center max-w-sm mx-auto">
        <div className="flex flex-col items-center gap-2">
          <LogoMark size={64} />
          <p
            style={{ fontWeight: 700, fontSize: 30, letterSpacing: '-0.02em' }}
          >
            scaleit.
          </p>
        </div>
        <p
          style={{
            fontWeight: 400,
            fontSize: 18,
            lineHeight: 1.35,
            color: 'var(--muted)',
          }}
        >
          Scale it up.
          <br />
          How big is your world?
        </p>
        <div className="flex flex-col gap-2 w-full">
          <button
            className="btn w-full"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          >
            Play
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <button
            className="btn secondary w-full"
            style={{ padding: '0 20px' }}
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'leaderboard')}
          >
            <Trophy size={16} aria-hidden="true" />
            Leaderboard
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
