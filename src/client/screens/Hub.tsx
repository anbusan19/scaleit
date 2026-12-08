import { useEffect, useState } from 'react';
import { ArrowRight, Info, Settings, Trophy } from 'lucide-react';
import type { GameState, PlayState, RunMode } from '../../shared/types';
import { dayIndex, secondsUntilNextUtcDay } from '../../shared/theme';
import { api } from '../lib/api';
import { todayUtc } from '../lib/theme';

export type View =
  | 'hub'
  | 'daily'
  | 'practice'
  | 'endless'
  | 'leaderboard'
  | 'about'
  | 'settings';

function useCountdown() {
  const [secs, setSecs] = useState(() => secondsUntilNextUtcDay());
  useEffect(() => {
    const id = setInterval(() => setSecs(secondsUntilNextUtcDay()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(secs / 3600))}:${p(Math.floor((secs % 3600) / 60))}:${p(secs % 60)}`;
}

function Mode({
  name,
  meta,
  onClick,
}: {
  name: string;
  meta: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="mode-row" onClick={onClick}>
      <span className="flex-1 text-left">
        <span className="mode-name">{name}</span>
        <span className="mono mode-meta">{meta}</span>
      </span>
      <ArrowRight size={20} className="mode-arrow" aria-hidden="true" />
    </button>
  );
}

export function Hub({ onOpen }: { onOpen: (v: View) => void }) {
  const countdown = useCountdown();
  const [daily, setDaily] = useState<GameState | null>(null);
  const [runs, setRuns] = useState<Partial<Record<RunMode, PlayState | null>>>(
    {}
  );
  const number = String(dayIndex(todayUtc()) + 1).padStart(3, '0');

  useEffect(() => {
    let cancelled = false;
    api
      .game()
      .then((g) => !cancelled && setDaily(g))
      .catch(() => undefined);
    (['practice', 'endless'] as const).forEach((m) =>
      api
        .run(m)
        .then((r) => !cancelled && setRuns((cur) => ({ ...cur, [m]: r.run })))
        .catch(() => undefined)
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const dailyMeta = daily?.complete
    ? `Done · ${daily.totalScore}/500`
    : daily && daily.reveals.length > 0
      ? `Round ${daily.reveals.length + 1} of 5 · ${daily.totalScore} pts`
      : `No. ${number} · ranked`;
  const runMeta = (m: RunMode, fresh: string) => {
    const r = runs[m];
    return r && !r.complete ? `Resume · round ${r.reveals.length + 1}` : fresh;
  };

  return (
    <div className="flex flex-col gap-8 fade-in pt-4">
      <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
        NEXT DAILY IN {countdown}
      </p>
      <nav aria-label="Game modes" className="flex flex-col">
        <Mode name="Daily" meta={dailyMeta} onClick={() => onOpen('daily')} />
        <Mode
          name="Practice"
          meta={runMeta('practice', 'Random · unranked')}
          onClick={() => onOpen('practice')}
        />
        <Mode
          name="Endless"
          meta={runMeta('endless', 'Until a round scores under 50')}
          onClick={() => onOpen('endless')}
        />
      </nav>
      <div className="flex gap-4">
        <button className="link-btn" onClick={() => onOpen('leaderboard')}>
          <Trophy size={16} aria-hidden="true" />
          Leaderboard
        </button>
        <button className="link-btn" onClick={() => onOpen('about')}>
          <Info size={16} aria-hidden="true" />
          About
        </button>
        <button className="link-btn" onClick={() => onOpen('settings')}>
          <Settings size={16} aria-hidden="true" />
          Settings
        </button>
      </div>
    </div>
  );
}
