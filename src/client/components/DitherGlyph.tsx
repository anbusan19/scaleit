import { useEffect, useRef } from 'react';

export type Glyph = 'sun' | 'target' | 'infinity' | 'duo' | 'versus';

const CELL = 4;
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** 0..1 ink coverage of a glyph at normalised coords (x, y in -1..1). */
function coverage(glyph: Glyph, x: number, y: number): number {
  const r = Math.hypot(x, y);
  if (glyph === 'sun') {
    // Soft disc plus a ring of rays.
    const disc = r < 0.5 ? 1 - r / 0.62 : 0;
    const a = Math.atan2(y, x);
    const ray = r > 0.62 && r < 0.95 && Math.cos(a * 12) > 0.55 ? 0.8 : 0;
    return Math.max(disc, ray);
  }
  if (glyph === 'target') {
    // Concentric rings that fade toward the outside.
    const ring = Math.abs(((r * 4) % 1) - 0.5) < 0.2 ? 1 : 0;
    return r < 0.98 ? ring * (1 - r * 0.45) : 0;
  }
  if (glyph === 'versus') {
    // Two facing rings.
    const ring = (cx: number) => {
      const d = Math.hypot(x - cx, y);
      return Math.abs(d - 0.38) < 0.13 ? 1 : 0;
    };
    return Math.max(ring(-0.5), ring(0.5));
  }
  if (glyph === 'duo') {
    // Two overlapping soft discs.
    const d1 = Math.hypot(x + 0.38, y);
    const d2 = Math.hypot(x - 0.38, y);
    return Math.max(0, 1 - Math.min(d1, d2) / 0.6) * 1.1;
  }
  // Lemniscate band: points where (x²+y²)² ≈ 2a²(x²−y²).
  const px = x * 1.15;
  const py = y * 1.15;
  const a2 = 0.5;
  const f = Math.abs((px * px + py * py) ** 2 - 2 * a2 * (px * px - py * py));
  return Math.max(0, 1 - f * 5.5);
}

/**
 * Static ordered-dither pictogram that sits behind a tile's text, drawn in a
 * single ink color at low opacity. Redrawn when the tile resizes.
 */
export function DitherGlyph({ glyph }: { glyph: Glyph }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const draw = () => {
      const w = Math.max(1, Math.ceil(host.clientWidth / CELL));
      const h = Math.max(1, Math.ceil(host.clientHeight / CELL));
      canvas.width = w;
      canvas.height = h;
      const img = ctx.createImageData(w, h);
      const size = Math.min(w, h) * 0.9;
      const cx = w - size / 2 - w * 0.04;
      const cy = h * 0.5;
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const v = coverage(
            glyph,
            (i - cx) / (size / 2),
            (j - cy) / (size / 2)
          );
          const on = v > (BAYER[j & 3]![i & 3]! + 0.5) / 16;
          const k = (j * w + i) * 4;
          img.data[k] = 41;
          img.data[k + 1] = 45;
          img.data[k + 2] = 50;
          img.data[k + 3] = on ? 255 : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(host);
    return () => ro.disconnect();
  }, [glyph]);

  return <canvas ref={ref} className="tile-glyph" aria-hidden="true" />;
}
