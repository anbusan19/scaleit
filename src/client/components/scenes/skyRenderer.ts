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

const SKY = ['#0f55d0', '#2c82e6', '#68b2f1', '#a8d8f8'].map(hex);
const CLOUD_LIT = hex('#fffdf2');
const CLOUD_SHADE = hex('#c4d9f1');
const SNOW = hex('#f6faff');
const SNOW_SHADE = hex('#b9cdf0');
const GROUND = ['#8fca7c', '#62b94b', '#3ea635', '#23862b'].map(hex);
const LEAF = ['#1a5420', '#2c8428', '#57ae2e', '#9bd94b'].map(hex);
const SHRUB = ['#17501f', '#27782a', '#46a035'].map(hex);
const BARK: [RGB, RGB, RGB] = [hex('#4a3320'), hex('#6a4a2a'), hex('#8c6a40')];
const WATER: [RGB, RGB] = [hex('#3f8fe0'), hex('#8ccdf6')];
const GLINT = hex('#ffffff');
const BIRD = hex('#2b3a5e');
const BLADE = ['#1f7a26', '#3f9f2e', '#7ccb3e'].map(hex);
const WHITE = hex('#ffffff');
const YELLOW = hex('#f4e4a6');
const WING = ['#f5bea8', '#d5c5ec', '#f4e4a6'].map(hex);

function hash2(x: number, y: number): number {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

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
      a[i] = (a[i - half]! + a[i + half]!) / 2 + (r() - 0.5) * amp;
    amp *= rough;
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of a) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  for (let i = 0; i < n; i++) a[i] = (a[i]! - lo) / (hi - lo || 1);
  return a;
}

function sample(a: Float32Array, u: number): number {
  const f = clamp01(u) * (a.length - 1);
  const i = Math.min(a.length - 2, Math.floor(f));
  return a[i]! * (1 - (f - i)) + a[i + 1]! * (f - i);
}

type Range = {
  lit: RGB;
  shade: RGB;
  ridge: Int16Array;
  snow: boolean;
  forest: boolean;
};

type Blob3 = [number, number, number];
type Cloud = {
  u: number;
  y: number;
  s: number;
  speed: number;
  blobs: Blob3[];
  /** Half width of the flat underside, in units of S. */
  base: number;
};
const TOWER: Blob3[] = [
  [-1, 0.3, 0.5],
  [-0.4, 0, 0.8],
  [0.1, -0.55, 0.7],
  [0.65, -0.05, 0.7],
  [1.2, 0.3, 0.5],
];
const LONG: Blob3[] = [
  [-2.1, 0.42, 0.32],
  [-1.3, 0.25, 0.5],
  [-0.3, 0.3, 0.55],
  [0.6, 0.22, 0.5],
  [1.5, 0.3, 0.45],
  [2.2, 0.42, 0.3],
];
const PUFF: Blob3[] = [
  [-0.5, 0.2, 0.5],
  [0.2, 0, 0.65],
  [0.8, 0.25, 0.45],
];
const TWIN: Blob3[] = [
  [-1.4, 0.25, 0.55],
  [-0.7, -0.1, 0.7],
  [0.5, 0.1, 0.6],
  [1.2, 0.3, 0.5],
  [1.9, 0.45, 0.3],
];
const CLOUDS: Cloud[] = [
  { u: 0.17, y: 0.15, s: 0.07, speed: 0.006, blobs: TOWER, base: 1.4 },
  { u: 0.68, y: 0.31, s: 0.032, speed: 0.005, blobs: PUFF, base: 0.9 },
  { u: 0.9, y: 0.22, s: 0.045, speed: 0.007, blobs: TWIN, base: 1.9 },
  { u: 0.42, y: 0.08, s: 0.04, speed: 0.004, blobs: LONG, base: 2.2 },
  { u: 0.05, y: 0.34, s: 0.022, speed: 0.003, blobs: PUFF, base: 0.9 },
];
const WISPS = [
  { u: 0.74, y: 0.06, len: 0.14, speed: 0.004 },
  { u: 0.8, y: 0.14, len: 0.12, speed: 0.003 },
  { u: 0.55, y: 0.2, len: 0.07, speed: 0.004 },
];

type Blade = { x: number; y: number; len: number; phase: number; c: RGB };
type Sprig = {
  x: number;
  y: number;
  len: number;
  phase: number;
  gold: boolean;
};

/** Daytime: a wide dithered valley with layered mountains, a river and a big tree. */
export function createSkyRenderer(): Renderer {
  let skyBuf = new Uint8ClampedArray(0);
  let fg = new Uint8ClampedArray(0);
  let glints = new Int32Array(0);
  let blades: Blade[] = [];
  let sprigs: Sprig[] = [];

  return {
    resize(w, h) {
      const sc = w / 300;
      skyBuf = new Uint8ClampedArray(w * h * 4);
      fg = new Uint8ClampedArray(w * h * 4);
      const horizon = h * 0.66;

      // Sky
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
          put(skyBuf, w, h, x, y, ramp(SKY, y / (h * 0.62), x, y));

      // Mountain ranges, back to front.
      const noise = fractal(8, 0.7, 4);
      const mk = (
        seed: number,
        base: number,
        amp: number,
        rough: number,
        pw: number,
        calmMid: boolean,
        bump: number
      ): Int16Array => {
        const f = fractal(8, rough, seed);
        const out = new Int16Array(w);
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const calm = calmMid ? 0.55 + 0.9 * Math.abs(u - 0.5) * 2 : 1;
          const peak = bump * Math.exp(-(((u - 0.68) / 0.07) ** 2));
          out[x] = Math.round(
            (base - amp * Math.pow(sample(f, u), pw) * calm - peak) * h
          );
        }
        return out;
      };
      const ranges: Range[] = [
        {
          lit: hex('#a3c5f2'),
          shade: hex('#8cb4ee'),
          ridge: mk(5, 0.55, 0.2, 0.72, 1.2, true, 0),
          snow: false,
          forest: false,
        },
        {
          lit: hex('#7aa9ee'),
          shade: hex('#4f82d2'),
          ridge: mk(9, 0.6, 0.3, 0.74, 1.35, true, 0.16),
          snow: true,
          forest: false,
        },
        {
          lit: hex('#3f93c8'),
          shade: hex('#2a7a86'),
          ridge: mk(12, 0.625, 0.08, 0.55, 1, false, 0),
          snow: false,
          forest: true,
        },
        {
          lit: hex('#58b244'),
          shade: hex('#37983a'),
          ridge: mk(15, 0.665, 0.045, 0.5, 1, false, 0),
          snow: false,
          forest: true,
        },
      ];
      for (const rg of ranges) {
        for (let x = 0; x < w; x++) {
          const rv = rg.ridge[x]!;
          for (let y = Math.max(0, rv); y < h; y++) {
            // sample the ridge slope further along as we go down, so spurs lean
            const sh = Math.round((y - rv) * 0.55);
            const xa = Math.min(w - 1, Math.max(0, x + 5 + sh));
            const xb = Math.min(w - 1, Math.max(0, x - 5 + sh));
            const side = Math.max(
              -1,
              Math.min(1, -(rg.ridge[xa]! - rg.ridge[xb]!) / 5)
            );
            const depth = (y - rv) / (h * 0.3);
            const rib =
              Math.sin(x * 0.45 + (y - rv) * (side >= 0 ? -0.8 : 0.8)) > 0.75;
            let tone =
              0.5 + side * 0.28 - depth * 0.22 - (rib && !rg.forest ? 0.2 : 0);
            tone += (hash2(x, y) - 0.5) * (rg.forest ? 0.4 : 0.16);
            const cap =
              h *
              0.06 *
              (0.35 + sample(noise, x / w)) *
              clamp01((h * 0.46 - rv) / (h * 0.05));
            if (rg.snow && y - rv < cap + ((x * 5 + y * 3) & 1))
              put(fg, w, h, x, y, side >= 0 ? SNOW : SNOW_SHADE);
            else
              put(fg, w, h, x, y, mix(rg.shade, rg.lit, clamp01(tone), x, y));
          }
        }
      }

      // Valley floor: field patches in perspective, lighter and hazier far away.
      const near = ranges[3]!.ridge;
      for (let x = 0; x < w; x++) {
        for (let y = near[x]!; y < h; y++) {
          const depth = y - horizon + 6;
          const cx = Math.floor(((x - w / 2) / depth) * 2.4);
          const cy = Math.floor(60 / depth);
          let tone =
            clamp01((y - horizon) / (h - horizon)) +
            (hash2(cx, cy) - 0.5) * 0.4;
          const sp = hash2(x, y);
          if (sp < 0.1) tone -= 0.18;
          else if (sp > 0.95) tone += 0.2;
          put(fg, w, h, x, y, ramp(GROUND, tone, x, y));
        }
      }

      // River bending through the middle distance.
      const riverY = (x: number) =>
        h * 0.745 +
        h * 0.02 * Math.sin((x / w) * 9) +
        (x / w - 0.56) * h * 0.08;
      const pts: number[] = [];
      for (let x = Math.floor(w * 0.56); x < w; x++) {
        const k = (x - w * 0.56) / (w * 0.44);
        const half = (0.8 + k * 1.6) * Math.max(1, sc);
        const yc = riverY(x);
        for (let y = Math.floor(yc - half); y <= yc + half; y++) {
          const e = Math.abs(y - yc) / half;
          put(
            fg,
            w,
            h,
            x,
            y,
            e > 0.7 ? WATER[0] : mix(WATER[0], WATER[1], 1 - e, x, y)
          );
          if (e < 0.6) pts.push(x, y);
        }
      }
      glints = Int32Array.from(pts);

      // Hedgerows of shrubs across the meadow.
      const sr = rng(31);
      const shrub = (cx: number, cy: number, s: number) => {
        for (let y = Math.floor(cy - s); y <= cy + s * 0.55; y++)
          for (let x = Math.floor(cx - s * 1.15); x <= cx + s * 1.15; x++) {
            const nx = (x - cx) / (s * 1.15);
            const ny = (y - cy) / s;
            if (nx * nx + ny * ny > 1) continue;
            const tone = clamp01(
              0.5 - nx * 0.35 - ny * 0.45 + (hash2(x, y) - 0.5) * 0.7
            );
            put(fg, w, h, x, y, ramp(SHRUB, tone * 2, x, y));
          }
      };
      for (const row of [0.7, 0.735, 0.79, 0.86]) {
        let x = sr() * w * 0.3;
        while (x < w) {
          const len = (8 + sr() * 30) * sc;
          const s = (1.6 + (row - 0.68) * 20) * Math.max(1, sc * 0.9);
          for (let a = 0; a < len; a += s * 1.5) {
            const sx = x + a;
            const sy = row * h + (sr() - 0.5) * 2;
            if (sx > w * 0.54 && Math.abs(sy - riverY(sx)) < s + 3) continue;
            shrub(sx, sy, s * (0.8 + sr() * 0.5));
          }
          x += len + (14 + sr() * 50) * sc;
        }
      }

      // Big tree on the left: trunk, branches and a leafy canopy.
      const trunkX = (k: number) =>
        w * (0.03 + 0.04 * k + 0.01 * Math.sin(k * 5));
      for (let y = h; y >= h * 0.36; y--) {
        const k = (h - y) / (h * 0.64);
        const half = Math.max(1.2, (3.6 - 2.4 * k) * Math.max(1, sc));
        const cx = trunkX(k);
        for (let x = Math.floor(cx - half); x <= cx + half; x++) {
          const e = (x - cx) / half;
          put(
            fg,
            w,
            h,
            x,
            y,
            e < -0.3 ? BARK[2] : e > 0.45 ? BARK[0] : BARK[1]
          );
        }
      }
      const branch = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        th: number
      ) => {
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
        for (let i = 0; i <= n; i++) {
          const px = Math.round(x0 + ((x1 - x0) * i) / n);
          const py = Math.round(y0 + ((y1 - y0) * i) / n);
          for (let j = 0; j < th; j++) put(fg, w, h, px + j, py, BARK[1]);
        }
      };
      for (const [k, tx, ty, th] of [
        [0.5, 0.15, 0.3, 3],
        [0.62, 0.21, 0.22, 2],
        [0.78, 0.07, 0.09, 3],
        [0.7, 0.18, 0.12, 2],
      ] as const) {
        const y = h - k * h * 0.64;
        branch(trunkX(k), y, w * tx, h * ty, Math.max(1, Math.round(th * sc)));
      }
      const tr = rng(77);
      const blobs: { x: number; y: number; r: number; tone: number }[] = [];
      for (let i = 0; i < 520; i++) {
        const ang = tr() * 6.283;
        const rad = Math.sqrt(tr());
        // two overlapping lobes: the main crown and a lower arm to the right
        const lobe = tr() < 0.72;
        const cx = lobe ? 0.09 : 0.18;
        const cy = lobe ? 0.2 : 0.3;
        const rx = lobe ? 0.17 : 0.1;
        const ry = lobe ? 0.3 : 0.14;
        const x = (cx + Math.cos(ang) * rad * rx) * w;
        const y = (cy + Math.sin(ang) * rad * ry) * h;
        const tone = clamp01(
          0.55 -
            ((x / w - cx) / rx) * 0.25 -
            ((y / h - cy) / ry) * 0.35 +
            (tr() - 0.5) * 0.4
        );
        blobs.push({ x, y, r: (2 + tr() * 2.6) * Math.max(1, sc * 0.9), tone });
      }
      blobs.sort((a, b) => a.y - b.y);
      for (const b of blobs)
        for (let y = Math.floor(b.y - b.r); y <= b.y + b.r; y++)
          for (let x = Math.floor(b.x - b.r); x <= b.x + b.r; x++) {
            if ((x - b.x) ** 2 + (y - b.y) ** 2 > b.r * b.r) continue;
            const t2 =
              b.tone + (hash2(x, y) - 0.5) * 0.55 - ((y - b.y) / b.r) * 0.12;
            put(fg, w, h, x, y, ramp(LEAF, t2 * 1.15, x, y));
          }
      shrub(w * 0.1, h * 0.82, 9 * Math.max(1, sc * 0.9));
      shrub(w * 0.18, h * 0.86, 6 * Math.max(1, sc * 0.9));

      // Rocks
      const rock = (cx: number, cy: number, rx: number, ry: number) => {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
          for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
            const nx = (x - cx) / rx;
            const ny = (y - cy) / ry;
            if (nx * nx + ny * ny > 1) continue;
            const tone = clamp01(
              0.55 - nx * 0.4 - ny * 0.5 + (hash2(x, y) - 0.5) * 0.3
            );
            put(
              fg,
              w,
              h,
              x,
              y,
              mix(hex('#6f7179'), hex('#cfd0d4'), tone, x, y)
            );
          }
      };
      rock(w * 0.07, h * 0.915, 9 * Math.max(1, sc), 5 * Math.max(1, sc));
      rock(w * 0.17, h * 0.975, 6 * Math.max(1, sc), 3 * Math.max(1, sc));
      rock(w * 0.23, h * 0.96, 4 * Math.max(1, sc), 2.4 * Math.max(1, sc));

      // Foreground grass blades and white wildflower sprigs.
      const gr = rng(55);
      blades = Array.from({ length: Math.round(w * 1.6) }, () => {
        const y = h * (0.9 + gr() * 0.1);
        return {
          x: Math.floor(gr() * w),
          y: Math.floor(y),
          len: Math.round((3 + gr() * 5) * Math.max(1, sc * 0.9)),
          phase: gr() * 6.28,
          c: BLADE[Math.floor(gr() * 3)]!,
        };
      });
      sprigs = Array.from({ length: Math.round(w / 12) }, () => {
        const left = gr() < 0.55;
        return {
          x: Math.floor((left ? gr() * 0.36 : gr()) * w),
          y: Math.floor(h * (0.9 + gr() * 0.09)),
          len: Math.round((6 + gr() * 7) * Math.max(1, sc * 0.9)),
          phase: gr() * 6.28,
          gold: gr() < 0.15,
        };
      });
    },

    draw(d, w, h, t) {
      d.set(skyBuf);

      // Cumulus drifting behind the mountains.
      for (const c of CLOUDS) {
        const S = Math.max(5, c.s * w);
        const pos = (c.u + t * c.speed) % 1.3;
        const cx = (pos - 0.15) * w;
        const cy = c.y * h;
        const blobs = c.blobs;
        const x0 = Math.max(0, Math.floor(cx - 2.8 * S));
        const x1 = Math.min(w - 1, Math.ceil(cx + 2.8 * S));
        const y0 = Math.max(0, Math.floor(cy - 1.1 * S));
        const y1 = Math.min(h - 1, Math.ceil(cy + 0.9 * S));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            let inside =
              Math.abs(x - cx) <= c.base * S &&
              y >= cy + 0.3 * S &&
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
              const tone = clamp01((y - (cy - 0.6 * S)) / (1.5 * S));
              put(
                d,
                w,
                h,
                x,
                y,
                mix(CLOUD_LIT, CLOUD_SHADE, tone * tone, x, y)
              );
            }
          }
        }
      }
      // Thin streaks of cloud, sparse so they read as wisps.
      for (const wp of WISPS) {
        const len = wp.len * w;
        const sx = ((wp.u + t * wp.speed) % 1.3) * w - 0.15 * w;
        const sy = wp.y * h;
        for (let i = 0; i < len; i++) {
          const k = i / len;
          const px = Math.round(sx + i);
          const py = Math.round(sy - i * 0.28);
          const th = 1 + Math.sin(k * Math.PI) * 1.6;
          for (let j = -2; j <= 2; j++) {
            const e = Math.abs(j) / th;
            if (
              e < 1 &&
              (1 - e) * Math.sin(k * Math.PI) > hash2(px, py + j) * 0.9
            )
              put(d, w, h, px, py + j, CLOUD_LIT);
          }
        }
      }

      // Land, mountains and tree over the sky.
      for (let i = 0; i < fg.length; i += 4) {
        if (fg[i + 3]) {
          d[i] = fg[i]!;
          d[i + 1] = fg[i + 1]!;
          d[i + 2] = fg[i + 2]!;
        }
      }

      for (let i = 0; i < glints.length; i += 2) {
        const x = glints[i]!;
        const y = glints[i + 1]!;
        if (Math.sin(x * 0.9 + y * 1.7 + t * 2.2) > 0.93)
          put(d, w, h, x, y, GLINT);
      }

      // Birds
      for (let i = 0; i < 4; i++) {
        const bx = Math.round((((i * 0.27 + t * 0.012) % 1.2) - 0.1) * w);
        const by = Math.round(
          h * (0.12 + 0.06 * i) + Math.sin(t * 0.8 + i) * 2
        );
        const up = Math.floor(t * 3 + i) % 2 === 0;
        for (const dx of [-2, -1, 1, 2])
          put(
            d,
            w,
            h,
            bx + dx,
            by + (up ? 2 - Math.abs(dx) : Math.abs(dx) - 2),
            BIRD
          );
        put(d, w, h, bx, by, BIRD);
      }

      // Grass blades lean in the breeze.
      for (const b of blades) {
        const sway = Math.sin(t * 1.4 + b.phase + b.x * 0.05) * 1.6;
        for (let i = 0; i <= b.len; i++)
          put(d, w, h, b.x + Math.round((sway * i) / b.len), b.y - i, b.c);
      }

      // White umbels and a few yellow ones.
      for (const s of sprigs) {
        const sway = Math.round(Math.sin(t * 1.2 + s.phase));
        for (let i = 0; i <= s.len; i++)
          put(
            d,
            w,
            h,
            s.x + Math.round((sway * i) / s.len),
            s.y - i,
            BLADE[1]!
          );
        const tx = s.x + sway;
        const ty = s.y - s.len;
        const c = s.gold ? YELLOW : WHITE;
        for (const [ox, oy] of [
          [0, 0],
          [-2, 1],
          [2, 1],
          [-1, -1],
          [1, -1],
          [0, -2],
          [-3, 2],
          [3, 2],
          [0, 2],
        ] as const)
          put(d, w, h, tx + ox, ty + oy, c);
      }

      // Butterflies
      for (let i = 0; i < 2; i++) {
        const bx = Math.round(
          w * (0.35 + 0.3 * i) + Math.sin(t * 0.6 + i * 2) * w * 0.05
        );
        const by = Math.round(h * 0.86 + Math.sin(t * 1.1 + i * 3) * 4);
        const c = WING[i]!;
        const open = Math.floor(t * 4 + i) % 2 === 0;
        put(d, w, h, bx, by, BIRD);
        put(d, w, h, bx - 1, by - 1, c);
        put(d, w, h, bx + 1, by - 1, c);
        if (open) {
          put(d, w, h, bx - 2, by - 1, c);
          put(d, w, h, bx + 2, by - 1, c);
        }
      }
    },
  };
}
