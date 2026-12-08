import { useEffect, useRef, useState } from 'react';
import type {
  GameState,
  PlayState,
  ResultsResponse,
  RoundReveal,
} from '../../shared/types';
import { api } from '../lib/api';
import { Play } from './Play';
import { ResultsScreen } from './Results';

function toPlayState(g: GameState): PlayState {
  return {
    id: g.challengeId,
    mode: 'daily',
    rounds: g.rounds,
    reveals: g.reveals,
    complete: g.complete,
    totalScore: g.totalScore,
    maxRounds: 5,
  };
}

export function DailyView() {
  const [game, setGame] = useState<GameState | null>(null);
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reveals = useRef<RoundReveal[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .game()
      .then(async (g) => {
        const r = g.complete ? await api.results() : null;
        if (cancelled) return;
        reveals.current = g.reveals;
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
  if (results) return <ResultsScreen results={results} />;

  const guess = async (roundIndex: number, ratio: number) => {
    const res = await api.guess(game.challengeId, roundIndex, ratio);
    reveals.current = [
      ...reveals.current.filter((r) => r.roundIndex !== roundIndex),
      res.reveal,
    ];
    const state: PlayState = {
      ...toPlayState(game),
      reveals: reveals.current,
      complete: res.complete,
      totalScore: res.totalScore,
    };
    return { reveal: res.reveal, state };
  };

  return (
    <Play
      initial={toPlayState(game)}
      label={`DAILY NO. ${String(game.number).padStart(3, '0')}`}
      guess={guess}
      onFinish={() => {
        api
          .results()
          .then(setResults)
          .catch((e: Error) => setLoadError(e.message));
      }}
    />
  );
}
