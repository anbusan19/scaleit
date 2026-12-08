import { useEffect, useState } from 'react';
import type {
  BoardId,
  LeaderboardEntry,
  LeaderboardResponse,
} from '../../shared/types';
import { dayIndex } from '../../shared/theme';
import { api } from '../lib/api';
import { todayUtc } from '../lib/theme';

const PODIUM = [
  { place: 1, color: 'var(--butter)', height: 104 },
  { place: 2, color: 'var(--periwinkle)', height: 78 },
  { place: 3, color: 'var(--rose)', height: 58 },
] as const;

function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  // Visual order: 2nd, 1st, 3rd.
  const order = [1, 0, 2];
  return (
    <div
      className="grid grid-cols-3 gap-2 items-end"
      role="list"
      aria-label="Top three"
    >
      {order.map((i) => {
        const e = entries[i];
        const spec = PODIUM[i]!;
        return (
          <div
            key={i}
            role="listitem"
            className="flex flex-col items-stretch gap-1 min-w-0 text-center"
          >
            <p className="text-sm truncate" style={{ fontWeight: 600 }}>
              {e ? e.username : '—'}
            </p>
            <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
              {e ? e.score : ''}
            </p>
            <div
              className="podium-block"
              style={{
                background: e ? spec.color : 'var(--border)',
                height: spec.height,
              }}
              aria-label={e ? `Rank ${e.rank}` : 'Empty'}
            >
              {e ? e.rank : ''}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LeaderboardScreen({
  initial = 'daily',
}: {
  initial?: BoardId;
}) {
  const [board, setBoard] = useState<BoardId>(initial);
  const [scope, setScope] = useState<'all' | 'friends'>('all');
  const [data, setData] = useState<{
    key: string;
    res: LeaderboardResponse;
  } | null>(null);
  const [error, setError] = useState<{ key: string; msg: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const key = `${board}:${scope}`;
    api
      .leaderboard(board, 0, 50, scope)
      .then((res) => !cancelled && setData({ key, res }))
      .catch((e: Error) => !cancelled && setError({ key, msg: e.message }));
    return () => {
      cancelled = true;
    };
  }, [board, scope]);

  const loaded = data?.key === `${board}:${scope}` ? data.res : null;
  const err = error?.key === `${board}:${scope}` ? error.msg : null;
  const number = String(dayIndex(todayUtc()) + 1).padStart(3, '0');
  const entries = loaded?.entries ?? [];
  const rest = entries.slice(3);
  const maxScore =
    board === 'daily' ? 500 : Math.max(1, ...entries.map((e) => e.score));

  return (
    <div className="flex flex-col gap-5 fade-in w-full">
      <div>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          {board === 'daily' ? `TODAY · NO. ${number}` : 'ALL-TIME BEST RUN'}
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}>
          Leaderboard
        </h2>
      </div>

      <div className="tabs" role="group" aria-label="Choose leaderboard">
        <button
          aria-pressed={board === 'daily'}
          onClick={() => setBoard('daily')}
        >
          Daily
        </button>
        <button
          aria-pressed={board === 'endless'}
          onClick={() => setBoard('endless')}
        >
          Endless
        </button>
      </div>

      <div className="flex gap-2" role="group" aria-label="Who to show">
        <button
          className="tab"
          aria-pressed={scope === 'all'}
          onClick={() => setScope('all')}
        >
          Everyone
        </button>
        <button
          className="tab"
          aria-pressed={scope === 'friends'}
          onClick={() => setScope('friends')}
        >
          Friends
        </button>
      </div>

      {err ? (
        <p role="alert" className="text-sm">
          {err}
        </p>
      ) : !loaded ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Loading…
        </p>
      ) : entries.length === 0 ? (
        <div className="py-10 text-center">
          <p style={{ fontWeight: 600, fontSize: 18 }}>No scores yet</p>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            {board === 'daily'
              ? 'Finish today’s challenge to claim the top spot.'
              : 'Finish an Endless run to get on the board.'}
          </p>
        </div>
      ) : (
        <>
          {loaded.me ? (
            <div
              className="flex items-baseline justify-between px-4 py-3"
              style={{
                background: 'var(--butter)',
                color: '#292d32',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <span style={{ fontWeight: 600 }}>Your rank</span>
              <span className="mono" style={{ fontWeight: 600 }}>
                #{loaded.me.rank} · {loaded.me.score}
                {board === 'daily' ? ' / 500' : ''}
              </span>
            </div>
          ) : null}

          <Podium entries={entries} />

          {rest.length > 0 ? (
            <section aria-label="Top 50">
              <h3
                className="mono text-xs mb-2"
                style={{
                  color: 'var(--muted)',
                  fontWeight: 500,
                  letterSpacing: '0.06em',
                }}
              >
                TOP 50
              </h3>
              <ol className="flex flex-col gap-1" start={4}>
                {rest.map((e, i) => (
                  <li key={i} className={`lb-row${e.isMe ? ' lb-me' : ''}`}>
                    <span
                      className="lb-bar"
                      style={{
                        width: `${Math.max(2, Math.min(100, (e.score / maxScore) * 100))}%`,
                      }}
                      aria-hidden="true"
                    />
                    <span
                      className="mono text-sm"
                      style={{ width: 32, color: 'var(--muted)' }}
                    >
                      {e.rank}
                    </span>
                    <span
                      className="flex-1 truncate text-sm"
                      style={{ fontWeight: e.isMe ? 600 : 400 }}
                    >
                      {e.username}
                      {e.isMe ? ' (you)' : ''}
                    </span>
                    <span className="mono text-sm" style={{ fontWeight: 600 }}>
                      {e.score}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
            {loaded.total > 50
              ? `Showing the top 50 of ${loaded.total} players`
              : `${loaded.total} player${loaded.total === 1 ? '' : 's'}`}
            {board === 'endless'
              ? ' · score = total points in a run'
              : ' · scores out of 500'}
          </p>
        </>
      )}
    </div>
  );
}
