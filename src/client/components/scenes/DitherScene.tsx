import { useEffect, useRef } from 'react';
import type { Renderer } from './dither';
import { createSkyRenderer } from './skyRenderer';
import { createSpaceRenderer } from './spaceRenderer';

const cellSize = () => (window.innerWidth < 900 ? 3 : 4); // CSS px per dither cell
const FPS = 12;

/**
 * Full-screen scene drawn as ordered-dither pixel art: the same look as the
 * app's background, but composed into a picture. Pauses when hidden and holds
 * a single still frame for reduced motion.
 */
export function DitherScene({ mode }: { mode: 'light' | 'dark' }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const renderer: Renderer =
      mode === 'dark' ? createSpaceRenderer() : createSkyRenderer();
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    let w = 0;
    let h = 0;
    let img: ImageData | null = null;
    let raf = 0;
    let last = 0;
    const t0 = performance.now();

    const resize = () => {
      w = Math.max(1, Math.ceil(window.innerWidth / cellSize()));
      h = Math.max(1, Math.ceil(window.innerHeight / cellSize()));
      canvas.width = w;
      canvas.height = h;
      img = ctx.createImageData(w, h);
      renderer.resize(w, h);
    };
    const draw = (t: number) => {
      if (!img) return;
      renderer.draw(img.data, w, h, t);
      ctx.putImageData(img, 0, 0);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / FPS) return;
      last = now;
      draw((now - t0) / 1000);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce || document.hidden) return;
      raf = requestAnimationFrame(loop);
    };

    resize();
    draw(reduce ? 6 : 0);
    start();
    const onResize = () => {
      resize();
      draw(reduce ? 6 : (performance.now() - t0) / 1000);
    };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', start);
    };
  }, [mode]);

  return <canvas ref={ref} className="scene-canvas" aria-hidden="true" />;
}
