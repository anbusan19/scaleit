import { getSilhouette } from '../assets/silhouettes';

/** Looping mini-demo: the warm shape resizes next to the cool reference. */
export function ResizeDemo() {
  const person = getSilhouette('human');
  const giraffe = getSilhouette('giraffe');
  const base = 96;
  const ph = 34;
  const pw = (ph * person.w) / person.h;
  const gh = 96;
  const gw = (gh * giraffe.w) / giraffe.h;
  const px = 76;
  const gx = 140;
  const shape = (
    sil: typeof person,
    x: number,
    h: number,
    w: number,
    fill: string,
    stroke: string
  ) => (
    <svg
      x={x}
      y={base - h}
      width={w}
      height={h}
      viewBox={`0 0 ${sil.w} ${sil.h}`}
      preserveAspectRatio="none"
      overflow="visible"
    >
      <path
        d={sil.d}
        fillRule="evenodd"
        fill={fill}
        stroke={stroke}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
  return (
    <svg
      viewBox="0 0 280 130"
      width="100%"
      role="img"
      aria-label="A giraffe silhouette resizing next to a human silhouette"
    >
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={12}
          x2={268}
          y1={base * f}
          y2={base * f}
          stroke="var(--border)"
          strokeDasharray="2 6"
        />
      ))}
      <line
        x1={8}
        x2={272}
        y1={base}
        y2={base}
        stroke="var(--muted)"
        strokeWidth={1.5}
      />
      {shape(person, px, ph, pw, 'var(--reference)', 'var(--reference-stroke)')}
      <g className="demo-grow">
        {shape(
          giraffe,
          gx,
          gh,
          gw,
          'var(--adjustable)',
          'var(--adjustable-stroke)'
        )}
      </g>
      <text
        x={px + pw / 2}
        y={base + 16}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fill="var(--foreground)"
        fontFamily="var(--font-sans)"
      >
        Human
      </text>
      <text
        x={px + pw / 2}
        y={base + 28}
        textAnchor="middle"
        fontSize={10}
        fill="var(--muted)"
        fontFamily="var(--font-mono)"
      >
        1.80 m
      </text>
      <text
        x={gx + gw / 2}
        y={base + 16}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fill="var(--foreground)"
        fontFamily="var(--font-sans)"
      >
        Giraffe
      </text>
      <text
        x={gx + gw / 2}
        y={base + 28}
        textAnchor="middle"
        fontSize={10}
        fill="var(--muted)"
        fontFamily="var(--font-mono)"
      >
        ? m
      </text>
    </svg>
  );
}
