import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DitherBackground } from './components/DitherBackground';
import { Header } from './components/Header';
import { useTheme, useUiScale } from './lib/theme';
import { Hub, type View } from './screens/Hub';
import { DailyView } from './screens/Daily';
import { RunView } from './screens/RunView';
import { LeaderboardScreen } from './screens/Leaderboard';
import { AboutScreen } from './screens/About';

const VIEWS: View[] = [
  'hub',
  'daily',
  'practice',
  'endless',
  'leaderboard',
  'about',
];

function startView(): View {
  const v = document.body.dataset.start;
  return VIEWS.find((x) => x === v) ?? 'hub';
}

export const App = () => {
  const { theme, daily, mode, setTheme, setMode, toggleMode } = useTheme();
  useUiScale();
  const [view, setView] = useState<View>(startView);
  const [board, setBoard] = useState<'daily' | 'endless'>('daily');

  return (
    <>
      <DitherBackground theme={theme} mode={mode} />
      <div className="above">
        <main className="p-3 max-w-md mx-auto app flex flex-col gap-4">
          <Header
            mode={mode}
            onToggleMode={toggleMode}
            onHome={view === 'hub' ? undefined : () => setView('hub')}
          />
          {view === 'hub' ? <Hub onOpen={setView} /> : null}
          {view === 'daily' ? <DailyView /> : null}
          {view === 'practice' ? (
            <RunView mode="practice" onBoard={() => setView('leaderboard')} />
          ) : null}
          {view === 'endless' ? (
            <RunView
              mode="endless"
              onBoard={() => {
                setBoard('endless');
                setView('leaderboard');
              }}
            />
          ) : null}
          {view === 'leaderboard' ? (
            <LeaderboardScreen key={board} initial={board} />
          ) : null}
          {view === 'about' ? (
            <AboutScreen
              mode={mode}
              onSetMode={setMode}
              theme={theme}
              daily={daily}
              onPickTheme={setTheme}
            />
          ) : null}
        </main>
      </div>
    </>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
