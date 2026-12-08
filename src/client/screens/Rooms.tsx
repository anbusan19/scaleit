import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, Check, Plus, Swords, X, Zap } from 'lucide-react';
import type { RoomsList } from '../../shared/types';
import { api } from '../lib/api';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section
      className="flex flex-col gap-2 py-4"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <h3
        className="mono text-xs"
        style={{
          color: 'var(--muted)',
          fontWeight: 500,
          letterSpacing: '0.06em',
        }}
      >
        {title.toUpperCase()}
      </h3>
      {children}
    </section>
  );
}

function DuelButtons({
  busy,
  onStart,
}: {
  busy: boolean;
  onStart: (live: boolean) => void;
}) {
  const small = { minHeight: 36, height: 36, padding: '0 14px', fontSize: 14 };
  return (
    <div className="flex gap-2">
      <button
        className="btn secondary"
        style={small}
        disabled={busy}
        onClick={() => onStart(false)}
        aria-label="Duel, play whenever you like"
      >
        <Swords size={14} aria-hidden="true" />
        Duel
      </button>
      <button
        className="btn"
        style={small}
        disabled={busy}
        onClick={() => onStart(true)}
        aria-label="Live duel, play together with a timer"
      >
        <Zap size={14} aria-hidden="true" />
        Live
      </button>
    </div>
  );
}

export function RoomsScreen({
  focus,
  onOpenRoom,
  onFriends,
}: {
  /** Which section leads: the duel list or room creation. */
  focus: 'room' | 'duel';
  onOpenRoom: (code: string) => void;
  onFriends: () => void;
}) {
  const [list, setList] = useState<RoomsList | null>(null);
  const [friends, setFriends] = useState<string[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .rooms()
      .then((r) => !cancelled && setList(r))
      .catch((e: Error) => !cancelled && setError(e.message));
    api
      .friends()
      .then((f) => !cancelled && setFriends(f.friends))
      .catch(() => !cancelled && setFriends([]));
    return () => {
      cancelled = true;
    };
  }, []);

  const guard = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const join = (e: FormEvent) => {
    e.preventDefault();
    void guard(async () => {
      const room = await api.joinRoom(code.trim().toUpperCase());
      onOpenRoom(room.code);
    });
  };

  return (
    <div className="flex flex-col fade-in w-full pb-6">
      <div className="pb-4">
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          {focus === 'duel'
            ? 'HEAD TO HEAD'
            : 'SAME FIVE ROUNDS, YOUR OWN TIME'}
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}>
          {focus === 'duel' ? 'Duel' : 'Rooms'}
        </h2>
      </div>

      <p
        role="alert"
        className="text-sm"
        style={{ minHeight: 22, fontWeight: 600 }}
      >
        {error ?? ''}
      </p>

      {list && list.invites.length > 0 ? (
        <Section title={`Duel invites · ${list.invites.length}`}>
          {list.invites.map((i) => (
            <div
              key={i.code}
              className="flex items-center gap-2"
              style={{ minHeight: 48 }}
            >
              <Swords size={18} aria-hidden="true" />
              <span className="flex-1 truncate" style={{ fontWeight: 600 }}>
                {i.from} challenged you{i.live ? ' to a live duel' : ''}
              </span>
              <button
                className="icon-btn"
                aria-label={`Accept duel from ${i.from}`}
                disabled={busy}
                onClick={() =>
                  void guard(async () => {
                    const room = await api.joinRoom(i.code);
                    onOpenRoom(room.code);
                  })
                }
              >
                <Check size={20} aria-hidden="true" />
              </button>
              <button
                className="icon-btn"
                aria-label={`Decline duel from ${i.from}`}
                disabled={busy}
                onClick={() =>
                  void guard(async () => setList(await api.declineDuel(i.code)))
                }
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
          ))}
        </Section>
      ) : null}

      {focus === 'duel' ? (
        <>
          <Section title="Duel a friend">
            {friends === null ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                Loading…
              </p>
            ) : friends.length === 0 ? (
              <div className="flex flex-col gap-2 items-start">
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Duels are between friends. Add someone first.
                </p>
                <button className="link-btn" onClick={onFriends}>
                  Open Friends
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            ) : (
              friends.map((f) => (
                <div
                  key={f}
                  className="flex items-center gap-2"
                  style={{ minHeight: 48 }}
                >
                  <span className="flex-1 truncate" style={{ fontWeight: 600 }}>
                    {f}
                  </span>
                  <DuelButtons
                    busy={busy}
                    onStart={(live) =>
                      void guard(async () => {
                        const room = await api.createRoom('duel', f, live);
                        onOpenRoom(room.code);
                      })
                    }
                  />
                </div>
              ))
            )}
          </Section>

          <Section title="Room">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Create a room and share its code. Everyone plays the same five
              rounds whenever they like.
            </p>
            <div>
              <button
                className="btn"
                style={{ padding: '0 20px' }}
                disabled={busy}
                onClick={() =>
                  void guard(async () => {
                    const room = await api.createRoom('room');
                    onOpenRoom(room.code);
                  })
                }
              >
                <Plus size={16} aria-hidden="true" />
                Create room
              </button>
            </div>
            <form
              onSubmit={join}
              className="flex gap-2"
              aria-label="Join with a code"
            >
              <input
                className="field mono"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CODE"
                aria-label="Room code"
                maxLength={5}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                style={{ letterSpacing: '0.2em', textTransform: 'uppercase' }}
              />
              <button
                className="btn secondary"
                type="submit"
                disabled={busy || code.trim().length !== 5}
                style={{ padding: '0 18px' }}
              >
                Join
              </button>
            </form>
          </Section>
        </>
      ) : (
        <>
          <Section title="Room">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Create a room and share its code. Everyone plays the same five
              rounds whenever they like.
            </p>
            <div>
              <button
                className="btn"
                style={{ padding: '0 20px' }}
                disabled={busy}
                onClick={() =>
                  void guard(async () => {
                    const room = await api.createRoom('room');
                    onOpenRoom(room.code);
                  })
                }
              >
                <Plus size={16} aria-hidden="true" />
                Create room
              </button>
            </div>
            <form
              onSubmit={join}
              className="flex gap-2"
              aria-label="Join with a code"
            >
              <input
                className="field mono"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="CODE"
                aria-label="Room code"
                maxLength={5}
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                style={{ letterSpacing: '0.2em', textTransform: 'uppercase' }}
              />
              <button
                className="btn secondary"
                type="submit"
                disabled={busy || code.trim().length !== 5}
                style={{ padding: '0 18px' }}
              >
                Join
              </button>
            </form>
          </Section>

          <Section title="Duel a friend">
            {friends === null ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                Loading…
              </p>
            ) : friends.length === 0 ? (
              <div className="flex flex-col gap-2 items-start">
                <p className="text-sm" style={{ color: 'var(--muted)' }}>
                  Duels are between friends. Add someone first.
                </p>
                <button className="link-btn" onClick={onFriends}>
                  Open Friends
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            ) : (
              friends.map((f) => (
                <div
                  key={f}
                  className="flex items-center gap-2"
                  style={{ minHeight: 48 }}
                >
                  <span className="flex-1 truncate" style={{ fontWeight: 600 }}>
                    {f}
                  </span>
                  <DuelButtons
                    busy={busy}
                    onStart={(live) =>
                      void guard(async () => {
                        const room = await api.createRoom('duel', f, live);
                        onOpenRoom(room.code);
                      })
                    }
                  />
                </div>
              ))
            )}
          </Section>
        </>
      )}

      {list && list.rooms.length > 0 ? (
        <Section title={`Your rooms · ${list.rooms.length}`}>
          {list.rooms.map((r) => (
            <button
              key={r.code}
              className="mode-row"
              style={{ padding: '12px 4px' }}
              onClick={() => onOpenRoom(r.code)}
            >
              <span className="flex-1 text-left">
                <span
                  className="mono"
                  style={{ fontWeight: 600, letterSpacing: '0.12em' }}
                >
                  {r.code}
                </span>
                <span
                  className="block text-sm"
                  style={{ color: 'var(--muted)' }}
                >
                  {r.live ? 'Live duel' : r.kind === 'duel' ? 'Duel' : 'Room'} ·
                  host {r.hostIsMe ? 'you' : r.host} · {r.playerCount} player
                  {r.playerCount === 1 ? '' : 's'} ·{' '}
                  {r.done ? 'finished' : 'to play'}
                </span>
              </span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </Section>
      ) : null}
    </div>
  );
}
