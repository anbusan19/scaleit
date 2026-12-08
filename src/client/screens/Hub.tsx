import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { GameState, PlayState, RunMode } from '../../shared/types';
import { dayIndex, secondsUntilNextUtcDay } from '../../shared/theme';
import { api } from '../lib/api';
import { DitherGlyph, type Glyph } from '../components/DitherGlyph';
import { todayUtc } from '../lib/theme';

export type View =
  | 'hub'
  | 'daily'
  | 'practice'
  | 'endless'
  | 'leaderboard'
  | 'about'
  | 'settings'
  | 'friends'
  | 'rooms'
  | 'duel'
  | 'room';

function useCountdown() {
  const [secs, setSecs] = useState(() => secondsUntilNextUtcDay());
  useEffect(() => {
    const id = setInterval(() => setSecs(secondsUntilNextUtcDay()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(secs / 3600))}:${p(Math.floor((secs % 3600) / 60))}:${p(secs % 60)}`;
}

type TileVariant = 'hero' | 'tall' | 'small' | 'banner';

function Tile({
  name,
  meta,
  color,
  onClick,
  variant,
  area,
  glyph,
  children,
}: {
  name: string;
  meta: string;
  color: string;
  onClick: () => void;
  variant: TileVariant;
  /** Grid placement. */
  area: CSSProperties;
  glyph: Glyph;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tile ${variant}`}
      style={{ background: color, ...area }}
      onClick={onClick}
    >
      <DitherGlyph glyph={glyph} />
      <span className="mono tile-meta">{meta}</span>
      <span className="tile-name">{name}</span>
      {children}
      <span className="tile-go" aria-hidden="true">
        <ArrowRight size={variant === 'banner' ? 18 : 20} />
      </span>
    </button>
  );
}

export function Hub({
  onOpen,
  invites = 0,
}: {
  onOpen: (v: View) => void;
  invites?: number;
}) {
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

  const done = daily?.reveals.length ?? 0;

  return (
    <div className="flex flex-col fade-in pt-2 flex-1">
      <nav aria-label="Game modes" className="bento">
        <Tile
          variant="hero"
          area={{ gridColumn: '1 / 3', gridRow: '1' }}
          glyph="sun"
          name="Daily"
          meta={dailyMeta}
          color="var(--butter)"
          onClick={() => onOpen('daily')}
        >
          <span
            className="flex gap-1"
            aria-hidden="true"
            style={{ marginTop: 16 }}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                style={{
                  height: 4,
                  flex: 1,
                  borderRadius: 2,
                  background: i < done ? '#292d32' : 'rgba(41,45,50,0.2)',
                }}
              />
            ))}
          </span>
          <span
            className="mono"
            style={{ fontSize: 12, marginTop: 10, opacity: 0.7 }}
          >
            NEXT IN {countdown}
          </span>
        </Tile>
        <Tile
          variant="tall"
          area={{ gridColumn: '1', gridRow: '2 / 4' }}
          glyph="target"
          name="Practice"
          meta={runMeta('practice', 'Unranked')}
          color="var(--sage)"
          onClick={() => onOpen('practice')}
        />
        <Tile
          variant="small"
          area={{ gridColumn: '2', gridRow: '2' }}
          glyph="infinity"
          name="Endless"
          meta={runMeta('endless', 'Until under 50')}
          color="var(--lavender)"
          onClick={() => onOpen('endless')}
        />
        <Tile
          variant="small"
          area={{ gridColumn: '2', gridRow: '3' }}
          glyph="duo"
          name="Rooms"
          meta="Share a code"
          color="var(--rose)"
          onClick={() => onOpen('rooms')}
        />
        <Tile
          variant="banner"
          area={{ gridColumn: '1 / 3', gridRow: '4' }}
          glyph="versus"
          name="Duel"
          meta={
            invites > 0
              ? `${invites} invite${invites === 1 ? '' : 's'} waiting`
              : 'Challenge a friend'
          }
          color="var(--periwinkle)"
          onClick={() => onOpen('duel')}
        />
      </nav>
    </div>
  );
}
