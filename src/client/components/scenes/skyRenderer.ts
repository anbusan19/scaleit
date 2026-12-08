import {
  bayer,
  clamp01,
  hex,
  mix,
  put,
  ramp,
  type RGB,
  type Renderer,
} from './dither';
import { rng } from './rng';

const SKY = [hex('#1668c9'), hex('#4aa4ec'), hex('#b4e4ff')];
const FAR_LIT = hex('#9fb3e6');
const FAR_SHADE = hex('#6f84c4');
const NEAR_LIT = hex('#7389cf');
const NEAR_SHADE = hex('#38478f');
const SNOW_SHADE = hex('#b4c6ec');
const SNOW = hex('#f4f8ff');
const PINE = [hex('#14502a'), hex('#1f6a35')];
const WATER: [RGB, RGB] = [hex('#1f6fc9'), hex('#6cc0f4')];
const GLINT = hex('#ffffff');
const BIRD = hex('#34456b');
const WING = ['#f5bea8', '#d5c5ec', '#f4e4a6'].map(hex);
const SUN = hex('#f8e7a0');
const WHITE = hex('#ffffff');
const CLOUD_SHADE = hex('#d3e6f5');
const FAR: [RGB, RGB] = [hex('#a8e68a'), hex('#74cb5a')];
const MID: [RGB, RGB] = [hex('#52b84a'), hex('#2f9440')];
const FRONT: [RGB, RGB] = [hex('#26903a'), hex('#146b2c')];
const STEM = hex('#1d5f2f');
const BLOOMS = ['#f5bea8', '#efc5d2', '#f4e4a6', '#d5c5ec', '#ffffff'].map(hex);
const BLOOM_EYE = hex('#f4e4a6');

type CloudSpec = { u: number; y: number; s: number; speed: number };
const CLOUDS: CloudSpec[] = [
  { u: 0.12, y: 0.12, s: 0.065, speed: 0.011 },
  { u: 0.58, y: 0.25, s: 0.042, speed: 0.008 },
  { u: 0.82, y: 0.16, s: 0.055, speed: 0.01 },
  { u: 0.36, y: 0.37, s: 0.033, speed: 0.0065 },
];

/** 1D midpoint-displacement noise in 0..1, 2^k+1 samples. */
function fractal(k: number, rough: number, seed: number): Float32Array {
  const n = (1 << k) + 1;
  const a = new Float32Array(n);
  const r = rng(seed);
  a[0] = r();
  a[n - 1] = r();
  let amp = 0.5;
  for (let step = n - 1; step > 1; step >>= 1) {
    const half = step >> 1;
    for (let i = half; i < n; i += step)
      a[i] =
        ((a[i - half] as number) + (a[i + half] as number)) / 2 +
        (r() - 0.5) * amp;
    amp *= rough;
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of a) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let i = 0; i < n; i++) a[i] = ((a[i] as number) - lo) / (hi - lo || 1);
  return a;
}

function sample(a: Float32Array, u: number): number {
  const f = u * (a.length - 1);
  const i = Math.min(a.length - 2, Math.floor(f));
  return (a[i] as number) * (1 - (f - i)) + (a[i + 1] as number) * (f - i);
}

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
  let ridge = new Int16Array(0);
  let ridgeFar = new Int16Array(0);
  let snowNoise = new Float32Array(0);
  let trees: { x: number; round: boolean; s: number }[] = [];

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
      ridge = new Int16Array(w);
      ridgeFar = new Int16Array(w);
      snowNoise = new Float32Array(w);
      const fn = fractal(8, 0.72, 3);
      const ff = fractal(8, 0.68, 8);
      const sn = fractal(8, 0.7, 4);
      for (let x = 0; x < w; x++) {
        const u = x / w;
        // keep the middle lower so the title stays readable
        const calm = 0.5 + 0.95 * Math.abs(u - 0.5) * 2;
        const near = Math.pow(sample(fn, u), 1.25);
        const far = Math.pow(sample(ff, u), 1.1);
        ridge[x] = Math.round((0.68 - 0.3 * near * calm) * h);
        ridgeFar[x] = Math.round((0.64 - 0.16 * far * (0.6 + calm * 0.5)) * h);
        snowNoise[x] = sample(sn, u);
      }
      const tr = rng(21);
      trees = Array.from({ length: Math.max(14, Math.round(w / 9)) }, () => ({
        x: Math.floor(tr() * w),
        round: tr() < 0.4,
        s: 4 + Math.floor(tr() * 4),
      }));
      const r = rng(11);
      const count = Math.max(18, Math.round(w / 3.2));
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
      const riverTop = Math.round(h * 0.67);
      const riverX = (y: number) => {
        const k = (y - riverTop) / (h - riverTop);
        return w * (0.5 + 0.14 * Math.sin(k * 4.2 + 0.4) * (0.3 + k));
      };
      const riverW = (y: number) =>
        1 + ((y - riverTop) / (h - riverTop)) * w * 0.05;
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
          else if (y >= (ridge[x] as number)) {
            const rv = ridge[x] as number;
            const xl = Math.max(0, x - 2);
            const xr = Math.min(w - 1, x + 2);
            // faces that rise toward the right look at the sun on the left
            const lit = (ridge[xr] as number) < (ridge[xl] as number);
            const depth = (y - rv) / (h * 0.3);
            const gully =
              Math.sin(x * 0.55 + (y - rv) * (lit ? -0.9 : 0.9)) > 0.8;
            const tone = clamp01(
              (lit ? 0.7 : 0.25) - depth * 0.3 - (gully ? 0.25 : 0)
            );
            const cap =
              h *
              0.05 *
              (0.4 + (snowNoise[x] as number)) *
              clamp01((h * 0.52 - rv) / (h * 0.1));
            if (y - rv < cap + ((x * 5 + y * 3) & 1))
              c = lit ? SNOW : SNOW_SHADE;
            else c = mix(NEAR_SHADE, NEAR_LIT, tone, x, y);
          } else if (y >= (ridgeFar[x] as number)) {
            const rv = ridgeFar[x] as number;
            const xl = Math.max(0, x - 2);
            const xr = Math.min(w - 1, x + 2);
            const lit = (ridgeFar[xr] as number) < (ridgeFar[xl] as number);
            const depth = (y - rv) / (h * 0.25);
            const cap = h * 0.03 * (0.3 + (snowNoise[x] as number));
            if (y - rv < cap) c = lit ? SNOW : SNOW_SHADE;
            else
              c = mix(
                FAR_SHADE,
                FAR_LIT,
                clamp01((lit ? 0.75 : 0.35) - depth * 0.3),
                x,
                y
              );
          } else c = ramp(SKY, y / skyEnd, x, y);
          if (y >= riverTop) {
            const dxr = Math.abs(x - riverX(y));
            const wd = riverW(y);
            if (dxr <= wd) {
              const ripple = Math.sin(x * 0.8 - y * 1.4 + t * 2.4);
              c =
                ripple > 0.93 || (dxr < wd * 0.3 && ripple > 0.8)
                  ? GLINT
                  : mix(WATER[0], WATER[1], 0.25 + 0.5 * (1 - dxr / wd), x, y);
            } else if (dxr <= wd + 1.2) c = WATER[0];
          }
          const i = (y * w + x) * 4;
          d[i] = c[0];
          d[i + 1] = c[1];
          d[i + 2] = c[2];
          d[i + 3] = 255;
        }
      }

      // Sun halo
      {
        const hx = w * 0.11;
        const hy = h * 0.17;
        const hr = Math.max(4, Math.min(w, h) * 0.05) * 3.4;
        for (
          let y = Math.max(0, Math.floor(hy - hr));
          y < hy + hr && y < h;
          y++
        )
          for (
            let x = Math.max(0, Math.floor(hx - hr));
            x < hx + hr && x < w;
            x++
          ) {
            const k = 1 - Math.hypot(x - hx, y - hy) / hr;
            if (k > 0 && k * k * 0.8 > bayer(x, y))
              put(d, w, h, x, y, hex('#fff6c4'));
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

      // Trees on the far and middle hills
      for (const tr of trees) {
        const onFar = tr.x % 2 === 0;
        const base = (onFar ? h1 : h2)[tr.x] as number;
        const sz = onFar ? tr.s : tr.s + 2;
        if (Math.abs(tr.x - riverX(base)) < riverW(base) + 3) continue;
        if (tr.round) {
          for (let dy = -sz; dy <= 0; dy++)
            for (let dx = -Math.floor(sz / 2); dx <= Math.floor(sz / 2); dx++)
              if (dx * dx + (dy + sz / 2) ** 2 <= (sz / 2) ** 2 + 1)
                put(
                  d,
                  w,
                  h,
                  tr.x + dx,
                  base + dy,
                  PINE[dy + sz / 2 < 0 ? 1 : 0] as RGB
                );
          put(d, w, h, tr.x, base + 1, hex('#7a5a3a'));
        } else {
          for (let row = 0; row < sz; row++) {
            const half = Math.floor(row * 0.55 + 0.5);
            for (let dx = -half; dx <= half; dx++)
              put(
                d,
                w,
                h,
                tr.x + dx,
                base - sz + row,
                PINE[dx < 0 ? 1 : 0] as RGB
              );
          }
          put(d, w, h, tr.x, base, hex('#7a5a3a'));
        }
      }

      // Birds crossing the sky
      for (let i = 0; i < 5; i++) {
        const bx = Math.round((((i * 0.23 + t * 0.012) % 1.2) - 0.1) * w);
        const by = Math.round(h * (0.1 + 0.05 * i) + Math.sin(t * 0.8 + i) * 2);
        const up = Math.floor(t * 3 + i) % 2 === 0;
        for (const dx of [-2, -1, 1, 2])
          put(
            d,
            w,
            h,
            bx + dx,
            by + (up ? -Math.abs(dx) + 2 : Math.abs(dx) - 2),
            BIRD
          );
        put(d, w, h, bx, by, BIRD);
      }

      // Butterflies above the flowers
      for (let i = 0; i < 3; i++) {
        const bx = Math.round(
          w * (0.2 + 0.3 * i) + Math.sin(t * 0.6 + i * 2) * w * 0.05
        );
        const by = Math.round(h * 0.88 + Math.sin(t * 1.1 + i * 3) * 4);
        const c = WING[i] as RGB;
        const open = Math.floor(t * 4 + i) % 2 === 0;
        put(d, w, h, bx, by, BIRD);
        put(d, w, h, bx - 1, by - 1, c);
        put(d, w, h, bx + 1, by - 1, c);
        if (open) {
          put(d, w, h, bx - 2, by - 1, c);
          put(d, w, h, bx + 2, by - 1, c);
        }
      }

      // Flowers sway: the bloom shifts a cell and the stem leans with it.
      for (const f of flowers) {
        const fx = Math.floor(f.u * w);
        const fy = Math.floor(f.v * h);
        if (Math.abs(fx - riverX(fy)) < riverW(fy) + 2) continue;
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
