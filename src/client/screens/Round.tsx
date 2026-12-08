import { useState } from 'react';
import { navigateTo } from '@devvit/web/client';
import type { PublicRound, RoundReveal } from '../../shared/types';
import { SLIDER_MAX, sliderToRatio } from '../../shared/ratio';
import { ScaleCanvas } from '../components/ScaleCanvas';
import { RatioSlider } from '../components/RatioSlider';
import {
  fmtMeters,
  fmtPercentError,
  fmtRatio,
  scoreLabel,
} from '../lib/format';

type Props = {
  round: PublicRound;
  reveal: RoundReveal | null;
  submitting: boolean;
  error: string | null;
  isLast: boolean;
  onLock: (ratio: number) => void;
  onNext: () => void;
};

export function RoundScreen({
  round,
  reveal,
  submitting,
  error,
  isLast,
  onLock,
  onNext,
}: Props) {
  const [slider, setSlider] = useState(SLIDER_MAX / 2);
  const ratio = reveal
    ? reveal.guess
    : sliderToRatio(slider, round.minRatio, round.maxRatio);
  const axisWord = round.reference.axis === 'height' ? 'height' : 'width';

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0 fade-in">
      <p className="text-sm" style={{ color: 'var(--muted)' }}>
        <span style={{ color: 'var(--ref)' }} className="font-semibold">
          {round.reference.name}
        </span>{' '}
        ({axisWord}: {fmtMeters(round.referenceDimensionM)}) vs{' '}
        <span style={{ color: 'var(--target)' }} className="font-semibold">
          {round.target.name}
        </span>
        .{' '}
        {reveal
          ? ''
          : 'Resize the orange shape until the proportions look right.'}
      </p>
      <div className="card flex-1 min-h-[220px] p-2">
        <ScaleCanvas
          round={round}
          ratio={ratio}
          actualRatio={reveal?.actualRatio}
        />
      </div>

      {reveal ? (
        <div className="card p-4 flex flex-col gap-2 fade-in" role="status">
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-bold">
              {reveal.score}/100{' '}
              <span className="text-sm font-normal">
                ({scoreLabel(reveal.score)})
              </span>
            </span>
            <span className="text-sm font-semibold">
              {fmtPercentError(reveal.percentError)}
            </span>
          </div>
          <p className="text-sm">
            Actual: {round.target.name} is {fmtRatio(reveal.actualRatio)}× the{' '}
            {axisWord === 'height' ? 'size' : 'size'} of the reference (
            {fmtMeters(reveal.actualDimensionM)}). Your guess:{' '}
            {fmtRatio(reveal.guess)}×. Dashed = your guess, solid = actual.
          </p>
          <p className="text-sm">{reveal.fact}</p>
          <a
            className="text-xs underline"
            style={{ color: 'var(--muted)' }}
            href={reveal.sourceUrl}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(reveal.sourceUrl);
            }}
          >
            Source
          </a>
          <button className="btn mt-1" onClick={onNext}>
            {isLast ? 'See results' : 'Next round'}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <RatioSlider
            value={slider}
            minRatio={round.minRatio}
            maxRatio={round.maxRatio}
            onChange={setSlider}
            disabled={submitting}
            targetName={round.target.name}
          />
          {error ? (
            <p role="alert" className="text-sm" style={{ color: 'var(--bad)' }}>
              {error}
            </p>
          ) : null}
          <button
            className="btn"
            disabled={submitting}
            onClick={() => onLock(ratio)}
          >
            {submitting ? 'Locking in…' : 'Lock in estimate'}
          </button>
        </div>
      )}
    </div>
  );
}
