import { useEffect, useState } from 'react';
import { showToast } from '@devvit/web/client';
import { Check, Copy, Minus, X } from 'lucide-react';
import type { LeaderboardResponse, ResultsResponse } from '../../shared/types';
import { api } from '../lib/api';
import { RESULT_LABEL, resultState, shareText } from '../lib/format';

const ICON = { excellent: Check, close: Minus, off: X } as const;

export function ResultsScreen({ results }: { results: ResultsResponse }) {
  const { state, stats, rank, streak } = results;
  const [lb, setLb] = useState<LeaderboardResponse | null>(null);
  const scores = state.reveals.map((r) => r.score);

  useEffect(() => {
    api
      .leaderboard('daily', 0, 10)
      .then(setLb)
      .catch(() => setLb(null));
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        shareText(state.number, state.totalScore, scores)
      );
      showToast('Result copied. Paste it in the comments!');
    } catch {
      showToast('Could not copy your result.');
    }
  };

  const maxBucket = Math.max(1, ...stats.distribution);
  const myBucket = Math.min(10, Math.floor(state.totalScore / 50));

  return (
    <div className="flex flex-col gap-5 fade-in">
      <section className="text-center">
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          DAILY NO. {String(state.number).padStart(3, '0')}
        </p>
        <p className="mono" style={{ fontWeight: 600, fontSize: 36 }}>
          {state.totalScore}/500
        </p>
        <ul
          className="flex justify-center gap-2 my-3"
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
        <p className="mono text-sm" style={{ fontWeight: 500 }}>
          {rank ? `Rank ${rank} of ${stats.playerCount}` : ''}
          {stats.percentile !== null
            ? ` · top ${Math.max(1, 100 - stats.percentile)}%`
            : ''}
        </p>
        <p className="mono text-sm" style={{ fontWeight: 500 }}>
          Streak {streak.current} · best {streak.best}
        </p>
        <button className="btn mt-4 w-full" onClick={() => void copy()}>
          <Copy size={16} aria-hidden="true" />
          Copy spoiler-free result
        </button>
        <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>
          New challenge tomorrow.
        </p>
      </section>

      <section className="surface p-4">
        <h2 className="font-semibold mb-2" style={{ fontSize: 18 }}>
          Community
        </h2>
        {stats.playerCount > 0 ? (
          <>
            <p className="mono text-sm mb-2" style={{ fontWeight: 500 }}>
              {stats.playerCount} player{stats.playerCount === 1 ? '' : 's'} ·
              avg {stats.average}
            </p>
            <div
              className="flex items-end gap-1 h-20"
              role="img"
              aria-label="Score distribution in 50-point buckets"
            >
              {stats.distribution.map((n, i) => (
                <div
                  key={i}
                  className="flex-1"
                  style={{
                    height: `${Math.max(5, (n / maxBucket) * 100)}%`,
                    background:
                      i === myBucket ? 'var(--adjustable)' : 'var(--border)',
                    border:
                      i === myBucket
                        ? '1px solid var(--adjustable-stroke)'
                        : 'none',
                    borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                  }}
                  title={`${i * 50}+: ${n}`}
                />
              ))}
            </div>
            <p className="mono text-xs mt-1" style={{ color: 'var(--muted)' }}>
              0 → 500 · your bucket highlighted
            </p>
          </>
        ) : (
          <p className="text-sm">No other scores yet. You are first.</p>
        )}
      </section>

      <section className="surface p-4">
        <h2 className="font-semibold mb-2" style={{ fontSize: 18 }}>
          Leaderboard
        </h2>
        {lb && lb.entries.length > 0 ? (
          <ol
            className="mono text-sm flex flex-col gap-1"
            style={{ fontWeight: 500 }}
          >
            {lb.entries.map((e, i) => (
              <li
                key={i}
                className="flex justify-between"
                style={{ fontWeight: e.isMe ? 600 : 400 }}
              >
                <span>
                  {e.rank}. {e.username}
                  {e.isMe ? ' (you)' : ''}
                </span>
                <span>{e.score}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm">No entries yet.</p>
        )}
      </section>
    </div>
  );
}
