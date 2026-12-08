import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Info,
  Infinity as InfinityIcon,
  Shuffle,
  Sun,
  Trophy,
} from 'lucide-react';
import type { GameState, PlayState, RunMode } from '../../shared/types';
import { dayIndex, secondsUntilNextUtcDay } from '../../shared/theme';
import { api } from '../lib/api';
import { todayUtc } from '../lib/theme';

export type View =
  'hub' | 'daily' | 'practice' | 'endless' | 'leaderboard' | 'about';

function useCountdown() {
  const [secs, setSecs] = useState(() => secondsUntilNextUtcDay());
  useEffect(() => {
    const id = setInterval(() => setSecs(secondsUntilNextUtcDay()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(secs / 3600))}:${p(Math.floor((secs % 3600) / 60))}:${p(secs % 60)}`;
}

function Row({
  icon,
  title,
  sub,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="row" onClick={onClick}>
      <span className="row-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="flex-1 text-left">
        <span className="block" style={{ fontWeight: 600, fontSize: 17 }}>
          {title}
        </span>
        <span className="block text-sm" style={{ color: 'var(--muted)' }}>
          {sub}
        </span>
      </span>
      <ArrowRight size={18} aria-hidden="true" />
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

  const dailySub = daily?.complete
    ? `Done · ${daily.totalScore}/500 · next in ${countdown}`
    : daily && daily.reveals.length > 0
      ? `Round ${daily.reveals.length + 1} of 5 · ${daily.totalScore} pts`
      : `5 rounds · ranked · resets in ${countdown}`;
  const runSub = (m: RunMode, fresh: string) => {
    const r = runs[m];
    if (r && !r.complete)
      return `Resume · round ${r.reveals.length + 1} · ${r.totalScore} pts`;
    return fresh;
  };

  return (
    <div className="flex flex-col gap-4 fade-in">
      <div>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          DAILY NO. {number}
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 24 }}>Choose a mode</h2>
      </div>
      <div className="flex flex-col gap-2">
        <Row
          icon={<Sun size={20} />}
          title="Daily challenge"
          sub={dailySub}
          onClick={() => onOpen('daily')}
        />
        <Row
          icon={<Shuffle size={20} />}
          title="Practice"
          sub={runSub(
            'practice',
            'Random rounds · unranked · play as much as you like'
          )}
          onClick={() => onOpen('practice')}
        />
        <Row
          icon={<InfinityIcon size={20} />}
          title="Endless"
          sub={runSub('endless', 'Keep going until a round scores under 50')}
          onClick={() => onOpen('endless')}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Row
          icon={<Trophy size={20} />}
          title="Leaderboard"
          sub="Daily and Endless rankings"
          onClick={() => onOpen('leaderboard')}
        />
        <Row
          icon={<Info size={20} />}
          title="About"
          sub="Appearance, credits and creator"
          onClick={() => onOpen('about')}
        />
      </div>
    </div>
  );
}
