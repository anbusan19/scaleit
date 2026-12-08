import { useEffect, useRef, useState, type SVGProps } from 'react';
import type { PublicRound } from '../../shared/types';
import { computeLayout } from '../../shared/layout';
import { getSilhouette } from '../assets/silhouettes';
import { fmtMeters } from '../lib/format';

type Props = {
  round: PublicRound;
  ratio: number;
  /** Set on reveal: correct target drawn solid, the guess dashed. */
  actualRatio?: number | undefined;
  actualDimensionM?: number | undefined;
};

const LABEL_H = 54;

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 320, h: 300 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = (w: number, h: number) =>
      setSize({ w: Math.max(200, w), h: Math.max(200, h) });
    set(el.clientWidth, el.clientHeight);
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) set(r.width, r.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

export function ScaleCanvas({
  round,
  ratio,
  actualRatio,
  actualDimensionM,
}: Props) {
  const { ref, w, h } = useSize();
  const refSil = getSilhouette(round.reference.assetId);
  const tgtSil = getSilhouette(round.target.assetId);
  const reveal = actualRatio !== undefined;
  const layout = computeLayout({
    reference: { w: refSil.w, h: refSil.h, axis: round.reference.axis },
    targetShape: { w: tgtSil.w, h: tgtSil.h, axis: round.target.axis },
    ratios: reveal ? [ratio, actualRatio] : [ratio],
    width: w,
    height: h - LABEL_H,
    padding: 20,
    referencePixels: Math.min((h - LABEL_H) * 0.4, 150),
  });
  const [guessBox, actualBox] = layout.targets;
  const shownBox = actualBox ?? guessBox;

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

  const guides = [0.2, 0.4, 0.6, 0.8].map((f) => layout.baselineY * f);
  const fontFor = (name: string) =>
    name.length > 22 ? 12 : name.length > 16 ? 14 : 18;
  const halfOf = (name: string) =>
    Math.max(30, name.length * fontFor(name) * 0.3) + 6;
  const refName = round.reference.name;
  const tgtName = round.target.name;
  const clampX = (x: number, half: number) =>
    Math.max(half, Math.min(w - half, x));
  let refX = clampX(
    layout.reference.x + layout.reference.w / 2,
    halfOf(refName)
  );
  let tgtX = shownBox
    ? clampX(shownBox.x + shownBox.w / 2, halfOf(tgtName))
    : 0;
  const overlap = refX + halfOf(refName) - (tgtX - halfOf(tgtName));
  if (shownBox && overlap > 0) {
    refX = clampX(refX - overlap / 2, halfOf(refName));
    tgtX = clampX(tgtX + overlap / 2, halfOf(tgtName));
  }
  const label = (x: number, name: string, measure: string) => (
    <g>
      <text
        x={x}
        y={layout.baselineY + 24}
        textAnchor="middle"
        fontSize={fontFor(name)}
        fontWeight={600}
        fill="var(--foreground)"
        fontFamily="var(--font-sans)"
      >
        {name}
      </text>
      <text
        x={x}
        y={layout.baselineY + 44}
        textAnchor="middle"
        fontSize={14}
        fontWeight={500}
        fill="var(--muted)"
        fontFamily="var(--font-mono)"
      >
        {measure}
      </text>
    </g>
  );

  return (
    <div ref={ref} className="absolute inset-0">
      <svg
        width={w}
        height={h}
        role="img"
        aria-label={`${round.reference.name} next to a resizable ${round.target.name}`}
      >
        {guides.map((y, i) => (
          <line
            key={i}
            x1={20}
            x2={w - 20}
            y1={y}
            y2={y}
            stroke="var(--border)"
            strokeDasharray="2 6"
          />
        ))}
        <line
          x1={12}
          x2={w - 12}
          y1={layout.baselineY}
          y2={layout.baselineY}
          stroke="var(--muted)"
          strokeWidth={1.5}
        />
        {shape(layout.reference, refSil, {
          fill: 'var(--reference)',
          stroke: 'var(--reference-stroke)',
          strokeWidth: 1.5,
          vectorEffect: 'non-scaling-stroke',
        })}
        {shownBox
          ? shape(shownBox, tgtSil, {
              fill: 'var(--adjustable)',
              stroke: 'var(--adjustable-stroke)',
              strokeWidth: 1.5,
              vectorEffect: 'non-scaling-stroke',
              className: reveal ? 'resize-anim' : '',
            })
          : null}
        {reveal && guessBox
          ? shape(guessBox, tgtSil, {
              fill: 'none',
              stroke: 'var(--foreground)',
              strokeWidth: 1.5,
              strokeDasharray: '6 4',
              vectorEffect: 'non-scaling-stroke',
            })
          : null}
        {label(refX, refName, fmtMeters(round.referenceDimensionM))}
        {shownBox
          ? label(
              tgtX,
              tgtName,
              reveal && actualDimensionM !== undefined
                ? fmtMeters(actualDimensionM)
                : '? m'
            )
          : null}
      </svg>
    </div>
  );
}
