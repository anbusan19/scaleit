import {
  clamp01,
  hex,
  mix,
  put,
  ramp,
  type RGB,
  type Renderer,
} from './dither';
import { rng } from './rng';

const SKY = [hex('#79b3e6'), hex('#a7d2f3'), hex('#d0eafb')];
const SUN = hex('#f8e7a0');
const WHITE = hex('#ffffff');
const CLOUD_SHADE = hex('#d3e6f5');
const FAR: [RGB, RGB] = [hex('#c6e6b8'), hex('#a8d59a')];
const MID: [RGB, RGB] = [hex('#a8d59a'), hex('#86c07a')];
const FRONT: [RGB, RGB] = [hex('#86c07a'), hex('#69ab62')];
const STEM = hex('#4f8a4b');
const BLOOMS = ['#f5bea8', '#efc5d2', '#f4e4a6', '#d5c5ec', '#ffffff'].map(hex);
const BLOOM_EYE = hex('#f4e4a6');

type CloudSpec = { u: number; y: number; s: number; speed: number };
const CLOUDS: CloudSpec[] = [
  { u: 0.12, y: 0.12, s: 0.065, speed: 0.011 },
  { u: 0.58, y: 0.25, s: 0.042, speed: 0.008 },
  { u: 0.82, y: 0.16, s: 0.055, speed: 0.01 },
  { u: 0.36, y: 0.37, s: 0.033, speed: 0.0065 },
];

type Flower = { u: number; v: number; bloom: RGB; phase: number; big: boolean };

function hill(u: number, base: number, a: number, b: number, p: number) {
  return base + a * Math.sin(u * 5 + p) + b * Math.sin(u * 11 + p * 2);
}

/** Daytime: dithered blue sky, drifting clouds, green plains, a few flowers. */
export function createSkyRenderer(): Renderer {
  let hills: [Int16Array, Int16Array, Int16Array] = [
    new Int16Array(0),
    new Int16Array(0),
    new Int16Array(0),
  ];
  let flowers: Flower[] = [];

  return {
    resize(w, h) {
      const mk = (base: number, a: number, b: number, p: number) => {
        const arr = new Int16Array(w);
        for (let x = 0; x < w; x++)
          arr[x] = Math.round(hill(x / w, base, a, b, p) * h);
        return arr;
      };
      hills = [
        mk(0.68, 0.035, 0.015, 1),
        mk(0.78, 0.03, 0.012, 2.4),
        mk(0.9, 0.016, 0.006, 0.6),
      ];
      const r = rng(11);
      const count = Math.max(10, Math.round(w / 6));
      flowers = Array.from({ length: count }, () => {
        const v = 0.915 + r() * 0.07;
        return {
          u: r(),
          v,
          bloom: BLOOMS[Math.floor(r() * BLOOMS.length)] as RGB,
          phase: r() * 6.28,
          big: v > 0.95,
        };
      }).sort((a, b) => a.v - b.v);
    },

    draw(d, w, h, t) {
      const [h1, h2, h3] = hills;
      const span = h * 0.14;
      const skyEnd = h * 0.7;
      for (let x = 0; x < w; x++) {
        const y1 = h1[x] as number;
        const y2 = h2[x] as number;
        const y3 = h3[x] as number;
        for (let y = 0; y < h; y++) {
          let c: RGB;
          if (y >= y3) c = mix(FRONT[0], FRONT[1], (y - y3) / span, x, y);
          else if (y >= y2) c = mix(MID[0], MID[1], (y - y2) / span, x, y);
          else if (y >= y1) c = mix(FAR[0], FAR[1], (y - y1) / span, x, y);
          else c = ramp(SKY, y / skyEnd, x, y);
          const i = (y * w + x) * 4;
          d[i] = c[0];
          d[i + 1] = c[1];
          d[i + 2] = c[2];
          d[i + 3] = 255;
        }
      }

      // Sun
      const m = Math.min(w, h);
      const sx = w * 0.11;
      const sy = h * 0.17;
      const sr = Math.max(4, m * 0.05);
      for (let y = Math.floor(sy - sr); y <= sy + sr; y++)
        for (let x = Math.floor(sx - sr); x <= sx + sr; x++)
          if ((x - sx) ** 2 + (y - sy) ** 2 <= sr * sr) put(d, w, h, x, y, SUN);

      // Clouds drift left to right and wrap.
      for (const c of CLOUDS) {
        const S = Math.max(5, c.s * w);
        const pos = (c.u + t * c.speed) % 1.3;
        const cx = (pos - 0.15) * w;
        const cy = c.y * h;
        const blobs: [number, number, number][] = [
          [-1.0, 0.25, 0.5],
          [-0.35, 0, 0.78],
          [0.4, 0.1, 0.66],
          [1.0, 0.32, 0.5],
          [-1.15, 0.52, 0.28],
          [1.15, 0.52, 0.28],
        ];
        const x0 = Math.max(0, Math.floor(cx - 1.8 * S));
        const x1 = Math.min(w - 1, Math.ceil(cx + 1.8 * S));
        const y0 = Math.max(0, Math.floor(cy - 1.0 * S));
        const y1c = Math.min(h - 1, Math.ceil(cy + 0.9 * S));
        for (let y = y0; y <= y1c; y++) {
          for (let x = x0; x <= x1; x++) {
            let inside =
              Math.abs(x - cx) <= 1.15 * S &&
              y >= cy + 0.24 * S &&
              y <= cy + 0.8 * S;
            if (!inside) {
              for (const [bx, by, br] of blobs) {
                const dx = x - (cx + bx * S);
                const dy = y - (cy + by * S);
                if (dx * dx + dy * dy <= br * br * S * S) {
                  inside = true;
                  break;
                }
              }
            }
            if (inside) {
              const tone = clamp01((y - (cy - 0.5 * S)) / (1.3 * S));
              put(d, w, h, x, y, mix(WHITE, CLOUD_SHADE, tone * tone, x, y));
            }
          }
        }
      }

      // Flowers sway: the bloom shifts a cell and the stem leans with it.
      for (const f of flowers) {
        const fx = Math.floor(f.u * w);
        const fy = Math.floor(f.v * h);
        const len = f.big ? 8 : 5;
        const sway = Math.round(Math.sin(t * 1.3 + f.phase));
        for (let i = 0; i <= len; i++) {
          const off = Math.round((sway * i) / len);
          put(d, w, h, fx + off, fy - i, STEM);
        }
        put(d, w, h, fx + 1, fy - Math.floor(len / 2), STEM);
        const bx = fx + sway;
        const by = fy - len - 1;
        put(d, w, h, bx, by, f.bloom);
        put(d, w, h, bx - 1, by, f.bloom);
        put(d, w, h, bx + 1, by, f.bloom);
        put(d, w, h, bx, by - 1, f.bloom);
        put(d, w, h, bx, by + 1, f.bloom);
        if (f.big) {
          put(d, w, h, bx - 1, by - 1, f.bloom);
          put(d, w, h, bx + 1, by - 1, f.bloom);
          put(d, w, h, bx - 1, by + 1, f.bloom);
          put(d, w, h, bx + 1, by + 1, f.bloom);
        }
        put(
          d,
          w,
          h,
          bx,
          by,
          f.bloom === BLOOMS[2] ? hex('#f5bea8') : BLOOM_EYE
        );
      }
    },
  };
}
