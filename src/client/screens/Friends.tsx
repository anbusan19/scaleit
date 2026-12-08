import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Check, Send, UserMinus, X } from 'lucide-react';
import type { FriendAction, FriendsState } from '../../shared/types';
import { api } from '../lib/api';

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section
      className="flex flex-col gap-1 py-4"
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
        {title.toUpperCase()} · {count}
      </h3>
      {children}
    </section>
  );
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2" style={{ minHeight: 48 }}>
      <span
        className="flex items-center justify-center"
        aria-hidden="true"
        style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: 'var(--lavender)',
          color: '#292d32',
          fontWeight: 700,
        }}
      >
        {name.charAt(0).toUpperCase()}
      </span>
      <span className="flex-1 truncate" style={{ fontWeight: 600 }}>
        {name}
      </span>
      {children}
    </div>
  );
}

export function FriendsScreen({
  onChange,
}: {
  onChange: (s: FriendsState) => void;
}) {
  const [state, setState] = useState<FriendsState | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .friends()
      .then((s) => !cancelled && setState(s))
      .catch(
        (e: Error) => !cancelled && setMsg({ text: e.message, ok: false })
      );
    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (action: FriendAction, username: string, ok?: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const next = await api.friendAction(action, username);
      setState(next);
      onChange(next);
      if (ok) setMsg({ text: ok, ok: true });
      return true;
    } catch (e) {
      setMsg({
        text: e instanceof Error ? e.message : 'Something went wrong.',
        ok: false,
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim().replace(/^u\//i, '');
    if (!clean) return;
    if (await run('request', clean, `Request sent to ${clean}.`)) setName('');
  };

  const label = (a: string, who: string) => `${a} ${who}`;

  return (
    <div className="flex flex-col fade-in w-full pb-6">
      <div className="pb-5">
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          SOCIAL
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}>
          Friends
        </h2>
      </div>

      <form
        onSubmit={(e) => void submit(e)}
        className="flex gap-2"
        aria-label="Add a friend"
      >
        <input
          className="field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Reddit username"
          aria-label="Reddit username"
          maxLength={24}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button
          className="btn"
          type="submit"
          disabled={busy || name.trim().length === 0}
          style={{ padding: '0 18px' }}
        >
          <Send size={16} aria-hidden="true" />
          Add
        </button>
      </form>
      <p
        role="status"
        className="text-sm"
        style={{
          minHeight: 24,
          marginTop: 8,
          color: msg && !msg.ok ? 'var(--foreground)' : 'var(--muted)',
          fontWeight: msg && !msg.ok ? 600 : 400,
        }}
      >
        {msg?.text ?? ''}
      </p>

      {!state ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Loading…
        </p>
      ) : (
        <>
          {state.incoming.length > 0 ? (
            <Section title="Requests" count={state.incoming.length}>
              {state.incoming.map((n) => (
                <Row key={n} name={n}>
                  <button
                    className="icon-btn"
                    aria-label={label('Accept', n)}
                    disabled={busy}
                    onClick={() => void run('accept', n)}
                  >
                    <Check size={20} aria-hidden="true" />
                  </button>
                  <button
                    className="icon-btn"
                    aria-label={label('Decline', n)}
                    disabled={busy}
                    onClick={() => void run('decline', n)}
                  >
                    <X size={20} aria-hidden="true" />
                  </button>
                </Row>
              ))}
            </Section>
          ) : null}

          <Section title="Friends" count={state.friends.length}>
            {state.friends.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>
                No friends yet. Add someone by their Reddit username to compare
                scores on the Friends leaderboard.
              </p>
            ) : (
              state.friends.map((n) => (
                <Row key={n} name={n}>
                  <button
                    className="icon-btn"
                    aria-label={label('Remove', n)}
                    disabled={busy}
                    onClick={() => void run('remove', n)}
                  >
                    <UserMinus size={18} aria-hidden="true" />
                  </button>
                </Row>
              ))
            )}
          </Section>

          {state.outgoing.length > 0 ? (
            <Section title="Sent" count={state.outgoing.length}>
              {state.outgoing.map((n) => (
                <Row key={n} name={n}>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>
                    Pending
                  </span>
                  <button
                    className="icon-btn"
                    aria-label={label('Cancel request to', n)}
                    disabled={busy}
                    onClick={() => void run('cancel', n)}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </Row>
              ))}
            </Section>
          ) : null}
        </>
      )}
    </div>
  );
}
