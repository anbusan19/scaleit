import type { PlayState, RunMode } from '../../shared/types';
import { RESULT_LABEL, resultState } from '../lib/format';
import { Check, Minus, X } from 'lucide-react';

const ICON = { excellent: Check, close: Minus, off: X } as const;

export function RunResults({
  state,
  mode,
  onAgain,
  onBoard,
}: {
  state: PlayState;
  mode: RunMode;
  onAgain: () => void;
  onBoard: () => void;
}) {
  const scores = state.reveals.map((r) => r.score);
  const endless = mode === 'endless';
  return (
    <div className="flex flex-col gap-5 fade-in text-center">
      <section>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          {endless ? 'ENDLESS · RUN OVER' : 'PRACTICE · UNRANKED'}
        </p>
        <p className="mono" style={{ fontWeight: 600, fontSize: 36 }}>
          {endless ? state.totalScore : `${state.totalScore}/500`}
        </p>
        {endless ? (
          <p className="mono text-sm" style={{ fontWeight: 500 }}>
            {scores.length} round{scores.length === 1 ? '' : 's'} played
          </p>
        ) : null}
        <ul
          className="flex flex-wrap justify-center gap-2 my-3"
          aria-label="Round results"
        >
          {scores.map((s, i) => {
            const st = resultState(s);
            const Icon = ICON[st];
            return (
              <li
                key={i}
                className={`state-${st} flex flex-col items-center justify-center`}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <Icon size={14} aria-hidden="true" />
                <span className="mono" style={{ fontSize: 12 }}>
                  {s}
                </span>
                <span className="sr-only">{RESULT_LABEL[st]}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="flex flex-col gap-2">
        <button className="btn w-full" onClick={onAgain}>
          Play again
        </button>
        {endless ? (
          <button
            className="btn secondary w-full"
            style={{ padding: '0 20px' }}
            onClick={onBoard}
          >
            View Endless leaderboard
          </button>
        ) : null}
      </div>
    </div>
  );
}
