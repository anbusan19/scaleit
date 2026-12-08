/**
 * scaleit logo mark: a small reference bar (cool) beside a taller adjustable
 * bar (warm) on a shared baseline, the same semantics as the game.
 */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <line
        x1={2}
        x2={38}
        y1={35}
        y2={35}
        stroke="var(--muted)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <rect
        x={6}
        y={19}
        width={11}
        height={16}
        rx={3}
        fill="var(--reference)"
        stroke="var(--reference-stroke)"
        strokeWidth={1.5}
      />
      <rect
        x={21}
        y={5}
        width={13}
        height={30}
        rx={3}
        fill="var(--adjustable)"
        stroke="var(--adjustable-stroke)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

export function Logo({
  size = 24,
  wordSize = 22,
}: {
  size?: number;
  wordSize?: number;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span
        style={{
          fontWeight: 700,
          fontSize: wordSize,
          letterSpacing: '-0.02em',
        }}
      >
        scaleit.
      </span>
    </span>
  );
}
