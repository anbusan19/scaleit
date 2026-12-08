import { useEffect, useState } from 'react';
import type { BoardId, LeaderboardResponse } from '../../shared/types';
import { dayIndex } from '../../shared/theme';
import { api } from '../lib/api';
import { todayUtc } from '../lib/theme';

export function LeaderboardScreen({
  initial = 'daily',
}: {
  initial?: BoardId;
}) {
  const [board, setBoard] = useState<BoardId>(initial);
  const [data, setData] = useState<{
    board: BoardId;
    res: LeaderboardResponse;
  } | null>(null);
  const [error, setError] = useState<{ board: BoardId; msg: string } | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    api
      .leaderboard(board, 0, 25)
      .then((res) => !cancelled && setData({ board, res }))
      .catch((e: Error) => !cancelled && setError({ board, msg: e.message }));
    return () => {
      cancelled = true;
    };
  }, [board]);

  const loaded = data?.board === board ? data.res : null;
  const err = error?.board === board ? error.msg : null;
  const number = String(dayIndex(todayUtc()) + 1).padStart(3, '0');

  return (
    <div className="flex flex-col gap-4 fade-in">
      <div>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          {board === 'daily' ? `TODAY · NO. ${number}` : 'ALL-TIME BEST RUN'}
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 24 }}>Leaderboard</h2>
      </div>
      <div className="flex gap-2" role="group" aria-label="Choose leaderboard">
        <button
          className="tab"
          aria-pressed={board === 'daily'}
          onClick={() => setBoard('daily')}
        >
          Daily
        </button>
        <button
          className="tab"
          aria-pressed={board === 'endless'}
          onClick={() => setBoard('endless')}
        >
          Endless
        </button>
      </div>
      <section className="surface p-4">
        {err ? (
          <p role="alert" className="text-sm">
            {err}
          </p>
        ) : !loaded ? (
          <p className="text-sm">Loading…</p>
        ) : loaded.entries.length === 0 ? (
          <p className="text-sm">No scores yet. Be the first.</p>
        ) : (
          <>
            <ol
              className="mono text-sm flex flex-col gap-2"
              style={{ fontWeight: 500 }}
            >
              {loaded.entries.map((e, i) => (
                <li
                  key={i}
                  className="flex justify-between"
                  style={{ fontWeight: e.isMe ? 600 : 400 }}
                >
                  <span>
                    {String(e.rank).padStart(2, '0')}. {e.username}
                    {e.isMe ? ' (you)' : ''}
                  </span>
                  <span>{e.score}</span>
                </li>
              ))}
            </ol>
            <p className="mono text-xs mt-3" style={{ color: 'var(--muted)' }}>
              {loaded.total} player{loaded.total === 1 ? '' : 's'}
              {board === 'endless'
                ? ' · score = total points in a run'
                : ' · out of 500'}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
