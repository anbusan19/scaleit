import { useEffect, useState } from 'react';
import { showToast } from '@devvit/web/client';
import type { LeaderboardResponse, ResultsResponse } from '../../shared/types';
import { api } from '../lib/api';
import { scoreEmoji, scoreLabel, shareText } from '../lib/format';

export function ResultsScreen({ results }: { results: ResultsResponse }) {
  const { state, stats, rank, streak } = results;
  const [lb, setLb] = useState<LeaderboardResponse | null>(null);
  const scores = state.reveals.map((r) => r.score);

  useEffect(() => {
    api
      .leaderboard(0, 10)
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
      showToast('Could not copy. Select the text above instead.');
    }
  };

  const maxBucket = Math.max(1, ...stats.distribution);
  const myBucket = Math.min(10, Math.floor(state.totalScore / 50));

  return (
    <div className="flex flex-col gap-3 fade-in overflow-y-auto">
      <div className="card p-4 text-center">
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          ScaleIt #{String(state.number).padStart(3, '0')}
        </p>
        <p className="text-4xl font-extrabold tabular-nums">
          {state.totalScore}/500
        </p>
        <p
          className="text-2xl my-1"
          aria-label={scores.map((s) => `${scoreLabel(s)} ${s}`).join(', ')}
        >
          {scores.map(scoreEmoji).join(' ')}
        </p>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          {rank ? `Rank #${rank} of ${stats.playerCount}` : null}
          {stats.percentile !== null
            ? ` · better than ${stats.percentile}% of players`
            : null}
        </p>
        <p className="text-sm mt-1">
          Streak: {streak.current} day{streak.current === 1 ? '' : 's'} (best{' '}
          {streak.best})
        </p>
        <button className="btn mt-3" onClick={() => void copy()}>
          Copy spoiler-free result
        </button>
        <p className="text-xs mt-2" style={{ color: 'var(--muted)' }}>
          Come back tomorrow for a new challenge.
        </p>
      </div>

      <div className="card p-4">
        <h2 className="font-bold mb-2">Community</h2>
        {stats.playerCount > 0 ? (
          <>
            <p className="text-sm mb-2">
              {stats.playerCount} player{stats.playerCount === 1 ? '' : 's'} ·
              average {stats.average}
            </p>
            <div
              className="flex items-end gap-1 h-20"
              role="img"
              aria-label="Score distribution in 50-point buckets"
            >
              {stats.distribution.map((n, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t"
                  style={{
                    height: `${Math.max(4, (n / maxBucket) * 100)}%`,
                    background:
                      i === myBucket ? 'var(--accent)' : 'var(--line)',
                  }}
                  title={`${i * 50}+: ${n}`}
                />
              ))}
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
              0 → 500 (your bucket highlighted)
            </p>
          </>
        ) : (
          <p className="text-sm">No other scores yet. You are first!</p>
        )}
      </div>

      <div className="card p-4">
        <h2 className="font-bold mb-2">Leaderboard</h2>
        {lb && lb.entries.length > 0 ? (
          <ol className="text-sm flex flex-col gap-1">
            {lb.entries.map((e, i) => (
              <li
                key={i}
                className="flex justify-between"
                style={{ fontWeight: e.isMe ? 700 : 400 }}
              >
                <span>
                  {e.rank}. {e.username}
                  {e.isMe ? ' (you)' : ''}
                </span>
                <span className="tabular-nums">{e.score}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm">No entries yet.</p>
        )}
      </div>
    </div>
  );
}
