/** scaleit wordmark (text only). */
export function Logo({ wordSize = 22 }: { wordSize?: number }) {
  return (
    <span
      style={{ fontWeight: 700, fontSize: wordSize, letterSpacing: '-0.02em' }}
    >
      scaleit.
    </span>
  );
}
