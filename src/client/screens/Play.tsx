import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import type { PlayState, RoundReveal } from '../../shared/types';
import { Progress } from '../components/Progress';
import { RoundScreen } from './Round';

type Props = {
  initial: PlayState;
  /** Small mono label, e.g. "DAILY NO. 001". */
  label: string;
  guess: (
    roundIndex: number,
    ratio: number
  ) => Promise<{ reveal: RoundReveal; state: PlayState }>;
  /** Called when the player continues after the final reveal. */
  onFinish: (state: PlayState) => void;
};

const pad = (n: number) => String(n).padStart(2, '0');

export function Play({ initial, label, guess, onFinish }: Props) {
  const [st, setSt] = useState(initial);
  const [pending, setPending] = useState<RoundReveal | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [help, setHelp] = useState(false);

  const idx = pending ? pending.roundIndex : st.reveals.length;
  const round = st.rounds[idx];
  if (!round)
    return (
      <p className="p-6 text-center">
        Something went wrong. Go back and try again.
      </p>
    );

  const lock = async (ratio: number) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await guess(idx, ratio);
      setPending(res.reveal);
      setSt(res.state);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    setPending(null);
    if (st.complete) onFinish(st);
  };

  const fixed = st.maxRounds !== null;
  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      <div className="flex flex-col gap-3">
        <div className="mono flex items-center justify-between text-xs">
          <span style={{ color: 'var(--muted)' }}>{label}</span>
          <span className="flex items-center gap-1" style={{ fontWeight: 600 }}>
            {fixed
              ? `ROUND ${pad(idx + 1)} / ${pad(st.maxRounds ?? 0)}`
              : `ROUND ${pad(idx + 1)} · ${st.totalScore} PTS`}
            <button
              className="icon-btn"
              style={{ width: 28, height: 28 }}
              aria-label="How to play"
              aria-expanded={help}
              onClick={() => setHelp((h) => !h)}
            >
              <HelpCircle size={14} aria-hidden="true" />
            </button>
          </span>
        </div>
        {help ? (
          <p className="text-sm surface p-3 fade-in">
            Resize the warm-colored shape until its size looks right next to the
            cool one. 100 points per round; the closer your guess, the higher
            the score.
            {fixed ? '' : ' Endless ends when a round scores under 50.'}
          </p>
        ) : null}
        {fixed ? <Progress current={idx} total={st.maxRounds ?? 5} /> : null}
      </div>
      <RoundScreen
        key={`${st.id}-${idx}`}
        round={round}
        reveal={pending}
        submitting={submitting}
        error={error}
        isLast={pending !== null && st.complete}
        onLock={(r) => void lock(r)}
        onNext={next}
      />
    </div>
  );
}
