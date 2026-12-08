import { useState, type ReactNode } from 'react';
import { navigateTo } from '@devvit/web/client';
import { ArrowRight, Check, Minus, X } from 'lucide-react';
import type { PublicRound, RoundReveal } from '../../shared/types';
import { SLIDER_MAX, sliderToRatio } from '../../shared/ratio';
import { ScaleCanvas } from '../components/ScaleCanvas';
import { RatioSlider } from '../components/RatioSlider';
import {
  RESULT_LABEL,
  fmtMeters,
  fmtPercentError,
  fmtRatio,
  inline,
  resultState,
} from '../lib/format';

type Props = {
  round: PublicRound;
  reveal: RoundReveal | null;
  submitting: boolean;
  error: string | null;
  isLast: boolean;
  onLock: (ratio: number) => void;
  /** Omit to hide the continue button (live play advances on a shared clock). */
  onNext?: (() => void) | undefined;
  /** Live play: the answer is in; show this instead of the controls. */
  waiting?: ReactNode;
  /** Shown above the scene, e.g. a countdown. */
  top?: ReactNode;
  /** Shown inside the reveal panel, e.g. the opponent's result. */
  revealExtra?: ReactNode;
};

const ICON = { excellent: Check, close: Minus, off: X } as const;

export function RoundScreen({
  round,
  reveal,
  submitting,
  error,
  isLast,
  onLock,
  onNext,
  waiting,
  top,
  revealExtra,
}: Props) {
  const [slider, setSlider] = useState(SLIDER_MAX / 2);
  const ratio = reveal
    ? reveal.guess
    : sliderToRatio(slider, round.minRatio, round.maxRatio);

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0 fade-in">
      {top}
      <div className="text-center">
        <h2 className="text-2xl font-semibold" style={{ fontWeight: 600 }}>
          Size up the {inline(round.target)}.
        </h2>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Adjust its {round.target.measure} relative to the{' '}
          {inline(round.reference)}.
        </p>
      </div>

      <div className="surface flex-1 min-h-[300px] relative overflow-hidden">
        <ScaleCanvas
          round={round}
          ratio={ratio}
          actualRatio={reveal?.actualRatio}
          actualDimensionM={reveal?.actualDimensionM}
        />
      </div>

      {reveal ? (
        <RevealPanel
          round={round}
          reveal={reveal}
          isLast={isLast}
          onNext={onNext}
          extra={revealExtra}
        />
      ) : waiting ? (
        <div className="flex flex-col gap-3" role="status">
          {waiting}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <RatioSlider
            value={slider}
            minRatio={round.minRatio}
            maxRatio={round.maxRatio}
            onChange={setSlider}
            disabled={submitting}
            targetName={round.target.name}
          />
          {error ? (
            <p
              role="alert"
              className="text-sm"
              style={{ color: 'var(--foreground)' }}
            >
              {error}
            </p>
          ) : null}
          <button
            className="btn w-full"
            disabled={submitting}
            onClick={() => onLock(ratio)}
          >
            {submitting ? 'Locking in…' : 'Lock in answer'}
            {submitting ? null : <ArrowRight size={16} aria-hidden="true" />}
          </button>
          <p className="text-center text-sm" style={{ color: 'var(--muted)' }}>
            Trust your eyes, not your calculator.
          </p>
        </div>
      )}
    </div>
  );
}

function RevealPanel({
  round,
  reveal,
  isLast,
  onNext,
  extra,
}: {
  round: PublicRound;
  reveal: RoundReveal;
  isLast: boolean;
  onNext?: (() => void) | undefined;
  extra?: ReactNode;
}) {
  const state = resultState(reveal.score);
  const Icon = ICON[state];
  return (
    <div className="flex flex-col gap-3 fade-in" role="status">
      <div
        className={`state-${state} flex items-center justify-between px-4 py-3`}
        style={{ borderRadius: 'var(--radius-md)' }}
      >
        <span className="flex items-center gap-2 font-semibold">
          <Icon size={18} aria-hidden="true" />
          {RESULT_LABEL[state]}
        </span>
        <span className="mono" style={{ fontWeight: 500, fontSize: 14 }}>
          {reveal.missed
            ? 'Time’s up · 0/100'
            : `${reveal.score}/100 · ${fmtPercentError(reveal.percentError)}`}
        </span>
      </div>
      <p className="text-sm">
        <span className="mono" style={{ fontWeight: 500 }}>
          {round.target.name}: {fmtMeters(reveal.actualDimensionM)} (
          {fmtRatio(reveal.actualRatio)}× reference)
        </span>
        . {reveal.fact}{' '}
        <a
          className="underline"
          style={{ color: 'var(--muted)' }}
          href={reveal.sourceUrl}
          onClick={(e) => {
            e.preventDefault();
            navigateTo(reveal.sourceUrl);
          }}
        >
          Source
        </a>
      </p>
      {reveal.missed ? null : (
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          Dashed outline: your guess. Filled: actual size.
        </p>
      )}
      {extra}
      {onNext ? (
        <button className="btn w-full" onClick={onNext}>
          {isLast ? 'See results' : 'Next round'}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
