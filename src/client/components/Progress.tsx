export function Progress({
  current,
  total = 5,
}: {
  current: number;
  total?: number;
}) {
  return (
    <div
      className="flex gap-2"
      role="img"
      aria-label={`Round ${Math.min(current + 1, total)} of ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className="h-1 flex-1 rounded-full"
          style={{
            background: i <= current ? 'var(--foreground)' : 'var(--border)',
          }}
        />
      ))}
    </div>
  );
}
