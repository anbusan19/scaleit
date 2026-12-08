import { useEffect, useRef, useState } from 'react';
import type { PlayState, RunMode } from '../../shared/types';
import { api } from '../lib/api';
import { Play } from './Play';
import { RunResults } from './RunResults';

export function RunView({
  mode,
  onBoard,
}: {
  mode: RunMode;
  onBoard: () => void;
}) {
  const [run, setRun] = useState<PlayState | null>(null);
  const [done, setDone] = useState<PlayState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const forceNew = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const wantNew = forceNew.current;
    forceNew.current = false;
    const load = wantNew
      ? api.startRun(mode)
      : api
          .run(mode)
          .then((r) => (r.run && !r.run.complete ? r.run : api.startRun(mode)));
    load
      .then((r) => {
        if (cancelled) return;
        setError(null);
        setRun(r);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, attempt]);

  const again = () => {
    forceNew.current = true;
    setRun(null);
    setDone(null);
    setAttempt((n) => n + 1);
  };

  if (error) {
    return (
      <div className="p-6 flex flex-col gap-3 items-center" role="alert">
        <p>{error}</p>
        <button className="btn" onClick={again}>
          Try again
        </button>
      </div>
    );
  }
  if (done)
    return (
      <RunResults state={done} mode={mode} onAgain={again} onBoard={onBoard} />
    );
  if (!run) return <p className="p-6 text-center">Setting up your run…</p>;

  return (
    <Play
      key={run.id}
      initial={run}
      label={mode === 'practice' ? 'PRACTICE · UNRANKED' : 'ENDLESS'}
      guess={(idx, ratio) => api.runGuess(mode, run.id, idx, ratio)}
      onFinish={setDone}
    />
  );
}
