import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DitherBackground } from './components/DitherBackground';
import { Header } from './components/Header';
import { useTheme, useUiScale } from './lib/theme';
import { Hub, type View } from './screens/Hub';
import { DailyView } from './screens/Daily';
import { RunView } from './screens/RunView';
import { LeaderboardScreen } from './screens/Leaderboard';
import { AboutScreen } from './screens/About';
import { SettingsScreen } from './screens/Settings';
import { FriendsScreen } from './screens/Friends';
import { RoomsScreen } from './screens/Rooms';
import { RoomScreen } from './screens/Room';
import { api } from './lib/api';
import { ditherIntensity } from '../shared/theme';

const VIEWS: View[] = [
  'hub',
  'daily',
  'practice',
  'endless',
  'leaderboard',
  'about',
  'settings',
  'friends',
  'rooms',
  'duel',
  'room',
];

function startView(): View {
  const v = document.body.dataset.start;
  return VIEWS.find((x) => x === v) ?? 'hub';
}

export const App = () => {
  const t = useTheme();
  const { theme, daily, mode, toggleMode } = t;
  const intensity = ditherIntensity(t.dither, 'app', mode);
  useUiScale();
  const [view, setView] = useState<View>(startView);
  const [requests, setRequests] = useState(0);
  const [invites, setInvites] = useState(0);
  const [roomCode, setRoomCode] = useState('');
  const [board, setBoard] = useState<'daily' | 'endless'>('daily');

  useEffect(() => {
    let cancelled = false;
    api
      .friends()
      .then((f) => !cancelled && setRequests(f.incoming.length))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (view !== 'hub') return;
    let cancelled = false;
    api
      .rooms()
      .then((r) => !cancelled && setInvites(r.invites.length))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [view]);

  return (
    <>
      {intensity === null ? null : (
        <DitherBackground theme={theme} mode={mode} intensity={intensity} />
      )}
      <div className="above">
        <main className="p-3 max-w-md mx-auto app flex flex-col gap-4">
          <Header
            mode={mode}
            onToggleMode={toggleMode}
            onMenu={setView}
            badge={requests}
            onLeaderboard={() => setView('leaderboard')}
            onHome={view === 'hub' ? undefined : () => setView('hub')}
          />
          {view === 'hub' ? <Hub onOpen={setView} invites={invites} /> : null}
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
          {view === 'about' ? <AboutScreen /> : null}
          {view === 'rooms' || view === 'duel' ? (
            <RoomsScreen
              focus={view === 'duel' ? 'duel' : 'room'}
              onOpenRoom={(code) => {
                setRoomCode(code);
                setView('room');
              }}
              onFriends={() => setView('friends')}
            />
          ) : null}
          {view === 'room' ? (
            <RoomScreen key={roomCode} code={roomCode} />
          ) : null}
          {view === 'friends' ? (
            <FriendsScreen onChange={(f) => setRequests(f.incoming.length)} />
          ) : null}
          {view === 'settings' ? (
            <SettingsScreen
              modePref={t.modePref}
              onSetMode={t.setMode}
              theme={theme}
              daily={daily}
              themeIsDaily={t.themeIsDaily}
              onPickTheme={t.setTheme}
              onDailyTheme={t.useDailyTheme}
              dither={t.dither}
              onSetDither={t.setDither}
              onReset={t.resetPrefs}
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
