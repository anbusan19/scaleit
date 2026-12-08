import { useCallback, useEffect, useState } from 'react';
import { showToast } from '@devvit/web/client';
import { Copy, RefreshCw } from 'lucide-react';
import type { PlayState, RoomView } from '../../shared/types';
import { api } from '../lib/api';
import { Play } from './Play';
import { LiveDuel } from './LiveDuel';

export function RoomScreen({ code }: { code: string }) {
  const [view, setView] = useState<RoomView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    return api
      .room(code)
      .then((v) => {
        setError(null);
        setView(v);
      })
      .catch((e: Error) => setError(e.message));
  }, [code]);

  useEffect(() => {
    let cancelled = false;
    api
      .room(code)
      .then((v) => !cancelled && setView(v))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [code]);

  // Keep the lobby fresh while others are still playing.
  useEffect(() => {
    if (playing || !view?.joined) return;
    const id = setInterval(() => void load(), 15000);
    return () => clearInterval(id);
  }, [playing, view?.joined, load]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Code ${code} copied`);
    } catch {
      showToast(`Share this code: ${code}`);
    }
  };

  if (error && !view) {
    return (
      <p role="alert" className="p-6 text-center" style={{ fontWeight: 600 }}>
        {error}
      </p>
    );
  }
  if (!view) return <p className="p-6 text-center">Loading room…</p>;

  if (view.live && view.joined) return <LiveDuel code={code} />;

  if (playing && view.you) {
    const you: PlayState = view.you;
    return (
      <Play
        key={`${code}-${you.reveals.length}`}
        initial={you}
        label={`${view.kind === 'duel' ? 'DUEL' : 'ROOM'} ${code}`}
        guess={(idx, ratio) => api.roomGuess(code, idx, ratio)}
        onFinish={() => {
          setPlaying(false);
          void load();
        }}
      />
    );
  }

  const isDuel = view.kind === 'duel';
  const opponent = view.players.find((p) => !p.isMe);
  const done = view.you?.complete ?? false;
  const started = (view.you?.reveals.length ?? 0) > 0;

  const join = async () => {
    setBusy(true);
    try {
      setView(await api.joinRoom(code));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not join.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col fade-in w-full pb-6 gap-5">
      <div>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          {isDuel ? 'DUEL' : 'ROOM'} · HOST{' '}
          {view.hostIsMe ? 'YOU' : view.host.toUpperCase()}
        </p>
        {isDuel ? (
          <h2
            style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}
          >
            {view.hostIsMe ? 'You' : view.host} vs{' '}
            {view.hostIsMe ? (opponent?.username ?? 'friend') : 'You'}
          </h2>
        ) : (
          <div className="flex items-center gap-2">
            <h2
              className="mono"
              style={{ fontWeight: 600, fontSize: 36, letterSpacing: '0.14em' }}
            >
              {code}
            </h2>
            <button
              className="icon-btn"
              aria-label="Copy room code"
              onClick={() => void copy()}
            >
              <Copy size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-sm" style={{ fontWeight: 600 }}>
          {error}
        </p>
      ) : null}

      {view.outcome ? (
        <div
          className={`state-${view.outcome === 'win' ? 'excellent' : view.outcome === 'tie' ? 'close' : 'off'} px-4 py-3`}
          style={{ borderRadius: 'var(--radius-md)', fontWeight: 600 }}
          role="status"
        >
          {view.outcome === 'win'
            ? 'You won the duel.'
            : view.outcome === 'tie'
              ? 'A tie.'
              : 'You lost this one.'}
        </div>
      ) : null}

      {view.declined ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          This duel was declined.
        </p>
      ) : null}

      {!view.joined ? (
        <div className="flex flex-col gap-3 items-start">
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            {view.playerCount} of {view.max} players. Everyone plays the same
            five rounds.
          </p>
          {view.canJoin ? (
            <button
              className="btn"
              style={{ padding: '0 24px' }}
              disabled={busy}
              onClick={() => void join()}
            >
              {isDuel ? 'Accept duel' : 'Join room'}
            </button>
          ) : (
            <p className="text-sm" style={{ fontWeight: 600 }}>
              You can’t join this {isDuel ? 'duel' : 'room'}.
            </p>
          )}
        </div>
      ) : (
        <>
          <section aria-label="Players" className="flex flex-col">
            <h3
              className="mono text-xs pb-1"
              style={{
                color: 'var(--muted)',
                fontWeight: 500,
                letterSpacing: '0.06em',
              }}
            >
              PLAYERS · {view.playerCount}/{view.max}
            </h3>
            {view.players.map((p) => (
              <div
                key={p.username}
                className="flex items-center gap-3"
                style={{ minHeight: 48, borderTop: '1px solid var(--border)' }}
              >
                <span
                  className="flex-1 truncate"
                  style={{ fontWeight: p.isMe ? 600 : 400 }}
                >
                  {p.username}
                  {p.isMe ? ' (you)' : ''}
                </span>
                <span className="text-xs" style={{ color: 'var(--muted)' }}>
                  {p.status === 'finished'
                    ? 'Finished'
                    : p.status === 'invited'
                      ? 'Invited'
                      : p.rounds > 0
                        ? `Round ${p.rounds + 1} of 5`
                        : 'Not started'}
                </span>
                <span
                  className="mono"
                  style={{ width: 44, textAlign: 'right', fontWeight: 600 }}
                >
                  {p.score ?? '–'}
                </span>
              </div>
            ))}
            {!done ? (
              <p className="text-xs pt-2" style={{ color: 'var(--muted)' }}>
                Scores appear once you finish your five rounds.
              </p>
            ) : null}
          </section>

          <div className="flex gap-2">
            {!done ? (
              <button
                className="btn"
                style={{ padding: '0 24px' }}
                onClick={() => setPlaying(true)}
              >
                {started ? 'Continue' : 'Play'}
              </button>
            ) : null}
            <button
              className="btn secondary"
              style={{ padding: '0 18px' }}
              onClick={() => void load()}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Refresh
            </button>
          </div>
        </>
      )}
    </div>
  );
}
