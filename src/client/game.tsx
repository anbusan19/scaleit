import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameState, ResultsResponse, RoundReveal } from '../shared/types';
import { api } from './lib/api';
import { Progress } from './components/Progress';
import { RoundScreen } from './screens/Round';
import { ResultsScreen } from './screens/Results';

export const App = () => {
  const [game, setGame] = useState<GameState | null>(null);
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [pending, setPending] = useState<RoundReveal | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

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

  if (loadError) {
    return (
      <div className="p-6 flex flex-col gap-3 items-center" role="alert">
        <p>{loadError}</p>
        <button className="btn" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </div>
    );
  }
  if (!game)
    return <p className="p-6 text-center">Loading today&apos;s challenge…</p>;

  if (results && !pending) {
    return (
      <main className="p-3 max-w-xl mx-auto">
        <ResultsScreen results={results} />
      </main>
    );
  }

  const played = game.reveals.length;
  const roundIndex = pending ? pending.roundIndex : played;
  const round = game.rounds[roundIndex];
  if (!round) return <p className="p-6 text-center">Something went wrong.</p>;
  const runningScore = game.reveals.reduce((s, r) => s + r.score, 0);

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

  return (
    <main className="p-3 max-w-xl mx-auto flex flex-col gap-3 h-screen">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-extrabold">
          ScaleIt{' '}
          <span
            className="font-normal text-sm"
            style={{ color: 'var(--muted)' }}
          >
            #{String(game.number).padStart(3, '0')} · round {roundIndex + 1} of
            5
          </span>
        </h1>
        <Progress
          current={pending ? roundIndex + 1 : roundIndex}
          score={runningScore}
        />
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
