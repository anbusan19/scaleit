import './index.css';

import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelpCircle } from 'lucide-react';
import type { GameState, ResultsResponse, RoundReveal } from '../shared/types';
import { api } from './lib/api';
import { Progress } from './components/Progress';
import { RoundScreen } from './screens/Round';
import { ResultsScreen } from './screens/Results';
import { DitherBackground } from './components/DitherBackground';
import { ThemePicker } from './components/ThemePicker';
import { useTheme } from './lib/theme';

export const App = () => {
  const { theme, daily, setTheme } = useTheme();
  const [game, setGame] = useState<GameState | null>(null);
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [pending, setPending] = useState<RoundReveal | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .game()
      .then(async (g) => {
        const r = g.complete ? await api.results() : null;
        if (cancelled) return;
        setLoadError(null);
        setGame(g);
        setResults(r);
      })
      .catch((e: Error) => {
        if (!cancelled) setLoadError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const shell = (children: ReactNode) => (
    <>
      <DitherBackground theme={theme} />
      <div className="above">{children}</div>
    </>
  );

  if (loadError) {
    return shell(
      <div className="p-6 flex flex-col gap-3 items-center" role="alert">
        <p>{loadError}</p>
        <button className="btn" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </div>
    );
  }
  if (!game)
    return shell(
      <p className="p-6 text-center">Loading today&apos;s challenge…</p>
    );

  if (results && !pending) {
    return shell(
      <main className="p-3 max-w-md mx-auto flex flex-col gap-4">
        <h1
          className="font-bold border-b pb-2"
          style={{
            fontSize: 22,
            letterSpacing: '-0.02em',
            borderColor: 'var(--border)',
          }}
        >
          scaleit.
        </h1>
        <ResultsScreen results={results} />
      </main>
    );
  }

  const played = game.reveals.length;
  const roundIndex = pending ? pending.roundIndex : played;
  const round = game.rounds[roundIndex];
  if (!round)
    return shell(<p className="p-6 text-center">Something went wrong.</p>);

  const lock = async (ratio: number) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.guess(game.challengeId, roundIndex, ratio);
      setPending(res.reveal);
      setGame({
        ...game,
        reveals: [
          ...game.reveals.filter((r) => r.roundIndex !== roundIndex),
          res.reveal,
        ],
        complete: res.complete,
        totalScore: res.totalScore,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const next = async () => {
    setPending(null);
    if (game.complete) {
      try {
        setResults(await api.results());
      } catch (e) {
        setLoadError((e as Error).message);
      }
    }
  };

  return shell(
    <main className="p-3 max-w-md mx-auto flex flex-col gap-4 h-screen">
      <header className="flex flex-col gap-3">
        <div
          className="flex items-center justify-between border-b pb-1"
          style={{ borderColor: 'var(--border)' }}
        >
          <h1
            className="font-bold"
            style={{ fontSize: 22, letterSpacing: '-0.02em' }}
          >
            scaleit.
          </h1>
          <div className="flex">
            <button
              className="icon-btn"
              aria-label="How to play"
              aria-expanded={help}
              onClick={() => setHelp((h) => !h)}
            >
              <HelpCircle size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        {help ? (
          <div className="surface p-3 fade-in flex flex-col gap-3">
            <p className="text-sm">
              Resize the warm-colored shape until its size looks right next to
              the cool one. Five rounds a day, 100 points each. The closer your
              guess, the higher the score.
            </p>
            <ThemePicker theme={theme} daily={daily} onPick={setTheme} />
          </div>
        ) : null}
        <div
          className="mono flex justify-between text-xs"
          style={{ fontWeight: 400 }}
        >
          <span style={{ color: 'var(--muted)' }}>
            DAILY NO. {String(game.number).padStart(3, '0')}
          </span>
          <span style={{ fontWeight: 600 }}>
            ROUND {String(roundIndex + 1).padStart(2, '0')} / 05
          </span>
        </div>
        <Progress current={roundIndex} />
      </header>
      <RoundScreen
        key={roundIndex}
        round={round}
        reveal={pending}
        submitting={submitting}
        error={error}
        isLast={roundIndex === 4}
        onLock={(r) => void lock(r)}
        onNext={() => void next()}
      />
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
