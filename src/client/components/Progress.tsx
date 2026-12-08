export function Progress({
  current,
  total = 5,
  score,
}: {
  current: number;
  total?: number;
  score: number;
}) {
  return (
    <div
      className="flex items-center gap-3 w-full"
      aria-label={`Round ${Math.min(current + 1, total)} of ${total}, score so far ${score}`}
    >
      <div className="flex gap-1 flex-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <div
            key={i}
            className="h-2 flex-1 rounded-full"
            style={{
              background:
                i < current
                  ? 'var(--accent)'
                  : i === current
                    ? 'var(--muted)'
                    : 'var(--line)',
            }}
          />
        ))}
      </div>
      <span className="text-sm font-semibold tabular-nums">{score} pts</span>
    </div>
  );
}
