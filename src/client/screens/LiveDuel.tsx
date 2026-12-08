import { useCallback, useEffect, useState } from 'react';
import { connectRealtime, disconnectRealtime } from '@devvit/web/client';
import { Check, Minus, X } from 'lucide-react';
import { LIVE_TIMING, type LiveState } from '../../shared/types';
import { api } from '../lib/api';
import { fmtPercentError, resultState } from '../lib/format';
import { RoundScreen } from './Round';

const pad = (n: number) => String(n).padStart(2, '0');
const ICON = { excellent: Check, close: Minus, off: X } as const;

function TimerBar({
  remainingMs,
  totalMs,
}: {
  remainingMs: number;
  totalMs: number;
}) {
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const secs = Math.ceil(Math.max(0, remainingMs) / 1000);
  const urgent = secs <= 5;
  return (
    <div
      className="flex items-center gap-3"
      role="timer"
      aria-label={`${secs} seconds left`}
    >
      <div
        style={{
          flex: 1,
          height: 8,
          borderRadius: 4,
          background: 'var(--border)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: urgent ? 'var(--peach)' : 'var(--foreground)',
            transition: 'width 200ms linear',
          }}
        />
      </div>
      <span
        className="mono"
        style={{ width: 28, textAlign: 'right', fontWeight: 600 }}
      >
        {secs}
      </span>
    </div>
  );
}

function ScoreStrip({ st }: { st: LiveState }) {
  return (
    <div className="mono flex items-center justify-between text-xs">
      <span style={{ color: 'var(--muted)' }}>
        LIVE DUEL · ROUND {pad(st.index + 1)} / 05
      </span>
      <span style={{ fontWeight: 600 }}>
        YOU {st.totals.me} · {st.opponent.username.toUpperCase()}{' '}
        {st.totals.opponent}
      </span>
    </div>
  );
}

export function LiveDuel({ code }: { code: string }) {
  const [st, setSt] = useState<LiveState | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [clock, setClock] = useState(() => Date.now());

  const apply = useCallback((s: LiveState) => {
    setOffset(s.serverNow - Date.now());
    setSt(s);
    setError(null);
  }, []);
  const refresh = useCallback(
    () =>
      api
        .liveState(code)
        .then(apply)
        .catch((e: Error) => setError(e.message)),
    [code, apply]
  );
  const now = () => clock + offset;

  // First load.
  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Realtime nudges (the other player acted) with a slow poll as a safety net.
  const live = st !== null && st.phase !== 'done';
  useEffect(() => {
    if (!live) return;
    const channel = `duel_${code}`;
    try {
      connectRealtime<{ t: number }>({
        channel,
        onMessage: () => void refresh(),
      });
    } catch {
      /* realtime unavailable: polling still keeps us in sync */
    }
    const id = setInterval(() => void refresh(), 4000);
    return () => {
      clearInterval(id);
      try {
        disconnectRealtime(channel);
      } catch {
        /* ignore */
      }
    };
  }, [live, code, refresh]);

  // Smooth countdown display.
  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  // Re-sync right when a phase is due to change.
  const phase = st?.phase;
  const due =
    phase === 'countdown'
      ? st?.startsAt
      : phase === 'guess'
        ? st?.deadline
        : phase === 'reveal'
          ? st?.nextStartsAt
          : null;
  useEffect(() => {
    if (due == null) return;
    const wait = Math.max(0, due - (Date.now() + offset)) + 250;
    const id = setTimeout(() => void refresh(), wait);
    return () => clearTimeout(id);
  }, [due, offset, refresh]);

  if (!st) {
    return error ? (
      <p role="alert" className="p-6 text-center" style={{ fontWeight: 600 }}>
        {error}
      </p>
    ) : (
      <p className="p-6 text-center">Joining the duel…</p>
    );
  }

  const ready = async () => {
    setSubmitting(true);
    try {
      apply(await api.liveReady(code));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not get ready.');
    } finally {
      setSubmitting(false);
    }
  };

  const lock = async (ratio: number) => {
    setSubmitting(true);
    try {
      apply(await api.liveGuess(code, st.index, ratio));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not lock in.');
      void refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const opp = st.opponent.username;

  if (st.phase === 'lobby') {
    return (
      <div className="flex flex-col gap-5 fade-in pb-6">
        <div>
          <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
            LIVE DUEL · {LIVE_TIMING.roundMs / 1000} SECONDS A ROUND
          </p>
          <h2
            style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}
          >
            You vs {opp}
          </h2>
        </div>
        <div className="flex flex-col">
          {[
            {
              name: `${st.me.username} (you)`,
              text: st.me.ready ? 'Ready' : 'Not ready',
            },
            {
              name: opp,
              text: !st.opponent.joined
                ? 'Hasn’t joined yet'
                : st.opponent.ready
                  ? 'Ready'
                  : 'Not ready',
            },
          ].map((p) => (
            <div
              key={p.name}
              className="flex items-center justify-between"
              style={{ minHeight: 48, borderTop: '1px solid var(--border)' }}
            >
              <span style={{ fontWeight: 600 }}>{p.name}</span>
              <span className="text-sm" style={{ color: 'var(--muted)' }}>
                {p.text}
              </span>
            </div>
          ))}
        </div>
        {error ? (
          <p role="alert" className="text-sm" style={{ fontWeight: 600 }}>
            {error}
          </p>
        ) : null}
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Both players see the same rounds on one clock. Answer before the timer
          runs out, or the round scores 0.
        </p>
        <div>
          <button
            className="btn"
            style={{ padding: '0 24px' }}
            disabled={submitting || st.me.ready || !st.opponent.joined}
            onClick={() => void ready()}
          >
            {st.me.ready ? 'Waiting for ' + opp : 'I’m ready'}
          </button>
        </div>
      </div>
    );
  }

  if (st.phase === 'countdown') {
    const secs = Math.max(1, Math.ceil(((st.startsAt ?? 0) - now()) / 1000));
    return (
      <div
        className="flex flex-col items-center justify-center gap-2 flex-1 fade-in"
        role="status"
        aria-live="polite"
      >
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          LIVE DUEL · YOU VS {opp.toUpperCase()}
        </p>
        <p
          className="mono"
          style={{ fontSize: 96, fontWeight: 600, lineHeight: 1 }}
        >
          {secs}
        </p>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Get ready…
        </p>
      </div>
    );
  }

  if (st.phase === 'done') {
    const banner =
      st.outcome === 'win'
        ? 'excellent'
        : st.outcome === 'tie'
          ? 'close'
          : 'off';
    return (
      <div className="flex flex-col gap-5 fade-in pb-6">
        <div>
          <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
            LIVE DUEL · FINAL
          </p>
          <h2
            style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}
          >
            You vs {opp}
          </h2>
        </div>
        <div
          className={`state-${banner} px-4 py-3 flex items-center justify-between`}
          style={{ borderRadius: 'var(--radius-md)', fontWeight: 600 }}
          role="status"
        >
          <span>
            {st.outcome === 'win'
              ? 'You won the duel.'
              : st.outcome === 'tie'
                ? 'A tie.'
                : `${opp} won this one.`}
          </span>
          <span className="mono">
            {st.totals.me} – {st.totals.opponent}
          </span>
        </div>
        <ol className="flex flex-col">
          {st.results.map((r) => (
            <li
              key={r.index}
              className="flex items-center gap-3"
              style={{ minHeight: 44, borderTop: '1px solid var(--border)' }}
            >
              <span
                className="mono text-xs"
                style={{ width: 24, color: 'var(--muted)' }}
              >
                {r.index + 1}
              </span>
              <span className="flex-1 truncate text-sm">
                {st.rounds[r.index]?.target.name}
              </span>
              <span
                className="mono text-sm"
                style={{ width: 48, textAlign: 'right', fontWeight: 600 }}
              >
                {r.me.score}
              </span>
              <span
                className="mono text-sm"
                style={{ width: 48, textAlign: 'right', color: 'var(--muted)' }}
              >
                {r.opponent.score}
              </span>
            </li>
          ))}
        </ol>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          COLUMNS: YOU · {opp.toUpperCase()}
        </p>
      </div>
    );
  }

  // guess / reveal
  const round = st.rounds[st.index];
  if (!round)
    return (
      <p className="p-6 text-center">
        Something went wrong. Go back and try again.
      </p>
    );
  const result = st.results.find((r) => r.index === st.index);
  const strip = <ScoreStrip st={st} />;

  if (st.phase === 'guess') {
    const remaining = (st.deadline ?? 0) - now();
    return (
      <div className="flex flex-col gap-3 flex-1 min-h-0">
        {strip}
        <TimerBar remainingMs={remaining} totalMs={LIVE_TIMING.roundMs} />
        <RoundScreen
          key={`live-${st.index}`}
          round={round}
          reveal={null}
          submitting={submitting}
          error={error}
          isLast={false}
          onLock={(r) => void lock(r)}
          waiting={
            st.me.locked ? (
              <p className="text-center text-sm" style={{ fontWeight: 600 }}>
                Locked in. Waiting for {opp}…
              </p>
            ) : undefined
          }
          top={
            <p
              className="text-center text-xs"
              style={{ color: 'var(--muted)' }}
            >
              {st.opponent.locked
                ? `${opp} has locked in`
                : `${opp} is still deciding`}
            </p>
          }
        />
      </div>
    );
  }

  // reveal
  if (!result)
    return <p className="p-6 text-center">Waiting for the round to finish…</p>;
  const nextIn = Math.max(
    0,
    Math.ceil(((st.nextStartsAt ?? 0) - now()) / 1000)
  );
  const oppState = resultState(result.opponent.score);
  const OppIcon = ICON[oppState];
  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {strip}
      <RoundScreen
        key={`live-${st.index}`}
        round={round}
        reveal={result.me}
        submitting={false}
        error={null}
        isLast={st.index === 4}
        onLock={() => undefined}
        revealExtra={
          <div className="flex flex-col gap-2">
            <div
              className={`state-${oppState} flex items-center justify-between px-4 py-2`}
              style={{ borderRadius: 'var(--radius-md)' }}
            >
              <span
                className="flex items-center gap-2"
                style={{ fontWeight: 600 }}
              >
                <OppIcon size={16} aria-hidden="true" />
                {opp}
              </span>
              <span className="mono text-sm">
                {result.opponent.missed
                  ? 'Time’s up · 0/100'
                  : `${result.opponent.score}/100 · ${fmtPercentError(result.opponent.percentError)}`}
              </span>
            </div>
            <p
              className="mono text-center text-xs"
              style={{ color: 'var(--muted)' }}
              role="status"
            >
              {st.index === 4 ? 'FINAL RESULT IN' : 'NEXT ROUND IN'} {nextIn}S
            </p>
          </div>
        }
      />
    </div>
  );
}
