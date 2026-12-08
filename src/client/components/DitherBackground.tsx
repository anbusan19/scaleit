import { useEffect, useRef } from 'react';

const CELL = 4; // CSS pixels per dither cell
const FPS = 10;
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const PALETTE_VARS = [
  '--periwinkle',
  '--peach',
  '--sage',
  '--butter',
  '--lavender',
  '--rose',
];

function readPalette(): { rgb: [number, number, number][]; alpha: number } {
  const cs = getComputedStyle(document.documentElement);
  return {
    rgb: PALETTE_VARS.map((v) => hexToRgb(cs.getPropertyValue(v))),
    alpha: Math.round(
      255 * (Number(cs.getPropertyValue('--dither-alpha')) || 0.5)
    ),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [128, 128, 128];
  const n = parseInt(m[1] as string, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Slowly drifting ordered-dither field behind the UI. Flat, two-tone and low
 * contrast; stronger toward the top and bottom edges so content stays calm.
 * Pauses when hidden and renders a single static frame for reduced motion.
 */
export function DitherBackground({
  theme,
  mode,
  intensity = 1,
}: {
  theme: string;
  mode?: string;
  /** 1 = calm (gameplay); higher = denser and more saturated (home). */
  intensity?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    let w = 0;
    let h = 0;
    let img: ImageData | null = null;
    let raf = 0;
    let last = 0;
    let pal = readPalette();

    const resize = () => {
      w = Math.max(1, Math.ceil(window.innerWidth / CELL));
      h = Math.max(1, Math.ceil(window.innerHeight / CELL));
      canvas.width = w;
      canvas.height = h;
      img = ctx.createImageData(w, h);
    };

    const draw = (t: number) => {
      if (!img) return;
      pal = readPalette();
      const alpha = Math.min(255, Math.round(pal.alpha * intensity));
      const bias = Math.max(0.02, 0.26 - 0.14 * (intensity - 1));
      const data = img.data;
      for (let y = 0; y < h; y++) {
        const edge = Math.pow(Math.abs((2 * y) / h - 1), 1.4);
        for (let x = 0; x < w; x++) {
          const v =
            0.5 +
            0.22 * Math.sin(x * 0.05 + t * 0.5) +
            0.22 * Math.sin(y * 0.07 - t * 0.4) +
            0.14 * Math.sin((x + y) * 0.035 + t * 0.3);
          const level = v * (0.25 + 0.75 * edge);
          const on =
            level > ((BAYER[y & 3]![x & 3] as number) + 0.5) / 16 + bias;
          const i = (y * w + x) * 4;
          // Slow drifting color regions pick which pastel each dotted cell uses.
          const c =
            0.5 +
            0.25 * Math.sin(x * 0.022 + t * 0.2) +
            0.25 * Math.sin(y * 0.026 - t * 0.16 + x * 0.01);
          const color = pal.rgb[
            Math.min(
              pal.rgb.length - 1,
              Math.max(0, Math.floor(c * pal.rgb.length))
            )
          ] as [number, number, number];
          data[i] = color[0];
          data[i + 1] = color[1];
          data[i + 2] = color[2];
          data[i + 3] = on ? alpha : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / FPS) return;
      last = now;
      draw(now / 1000);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce || document.hidden) return;
      raf = requestAnimationFrame(loop);
    };

    resize();
    draw(0);
    start();
    const onResize = () => {
      resize();
      draw(performance.now() / 1000);
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', start);
    };
  }, [theme, mode, intensity]);

  return <canvas ref={ref} className="dither-bg" aria-hidden="true" />;
}
