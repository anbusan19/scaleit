import { useEffect, useRef, useState, type SVGProps } from 'react';
import type { PublicRound } from '../../shared/types';
import { computeLayout } from '../../shared/layout';
import { getSilhouette } from '../assets/silhouettes';

type Props = {
  round: PublicRound;
  /** Current guess (always drawn). */
  ratio: number;
  /** When set, the correct target is drawn solid and the guess dashed. */
  actualRatio?: number | undefined;
};

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 320, h: 280 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () =>
      setSize({
        w: Math.max(200, el.clientWidth),
        h: Math.max(180, el.clientHeight),
      });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

export function ScaleCanvas({ round, ratio, actualRatio }: Props) {
  const { ref, w, h } = useSize();
  const refSil = getSilhouette(round.reference.assetId);
  const tgtSil = getSilhouette(round.target.assetId);
  const ratios = actualRatio === undefined ? [ratio] : [ratio, actualRatio];
  const layout = computeLayout({
    reference: { w: refSil.w, h: refSil.h, axis: round.reference.axis },
    targetShape: { w: tgtSil.w, h: tgtSil.h, axis: round.target.axis },
    ratios,
    width: w,
    height: h,
    referencePixels: Math.min(h * 0.45, 160),
  });
  const [guessBox, actualBox] = layout.targets;
  const reveal = actualBox !== undefined;

  const shape = (
    box: typeof layout.reference,
    sil: typeof refSil,
    props: SVGProps<SVGPathElement>
  ) => (
    <svg
      x={box.x}
      y={box.y}
      width={box.w}
      height={box.h}
      viewBox={`0 0 ${sil.w} ${sil.h}`}
      preserveAspectRatio="none"
      overflow="visible"
    >
      <path d={sil.d} fillRule="evenodd" {...props} />
    </svg>
  );

  return (
    <div ref={ref} className="w-full h-full min-h-[200px]">
      <svg
        width={w}
        height={h}
        role="img"
        aria-label={`${round.reference.name} next to a resizable ${round.target.name}`}
      >
        <line
          x1={8}
          x2={w - 8}
          y1={layout.baselineY}
          y2={layout.baselineY}
          stroke="var(--line)"
          strokeWidth={2}
        />
        {shape(layout.reference, refSil, { fill: 'var(--ref)' })}
        {reveal && guessBox
          ? shape(guessBox, tgtSil, {
              fill: 'none',
              stroke: 'var(--target)',
              strokeWidth: 2,
              strokeDasharray: '6 4',
              vectorEffect: 'non-scaling-stroke',
            })
          : null}
        {reveal && actualBox
          ? shape(actualBox, tgtSil, {
              fill: 'var(--target)',
              fillOpacity: 0.85,
            })
          : guessBox
            ? shape(guessBox, tgtSil, { fill: 'var(--target)' })
            : null}
      </svg>
    </div>
  );
}
