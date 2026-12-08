import {
  clamp01,
  fill,
  hex,
  mix,
  put,
  ramp,
  type RGB,
  type Renderer,
} from './dither';
import { rng } from './rng';

const BG = hex('#070914');
const HAZE = hex('#10173a');
const STAR_LEVELS = [hex('#454b7a'), hex('#9aa0c8'), hex('#f3f1ea')];
const DISK = ['#fff4cf', '#f4e4a6', '#f5bea8', '#efc5d2'].map(hex);
const BLACK = hex('#000000');
const LENS_TOP = hex('#f5bea8');
const LENS_LOW = hex('#efc5d2');
const PHOTON = hex('#f4e4a6');
const OCEAN: [RGB, RGB] = [hex('#1d3a74'), hex('#3e6fb5')];
const LAND: [RGB, RGB] = [hex('#2c6641'), hex('#5fa06b')];
const AIR = hex('#8db8f0');
const MOON: [RGB, RGB] = [hex('#8e919d'), hex('#d9dbe2')];
const CRATER = hex('#7d808c');

// Shuttle pixel art, nose to the right. W body, g wing/fin, d dark, o/y flame.
const SHUTTLE = [
  '.....gg.............',
  '....ggg.............',
  'yoWWWWWWWWWWWWWWWW..',
  'yoWWWWWWWWWWWWWddWWW',
  '..gWWWWWWWWWWWWWWWW.',
  '...ggggggggg.WWW....',
  '......gggggg........',
];
const SHUTTLE_COLORS: Record<string, RGB> = {
  W: hex('#f4f4f6'),
  g: hex('#c9ccd6'),
  d: hex('#292d32'),
  o: hex('#f5bea8'),
  y: hex('#f4e4a6'),
};

type Star = {
  x: number;
  y: number;
  phase: number;
  speed: number;
  plus: boolean;
};

/** Night: stars, a black hole, Earth with its moon and a passing shuttle. */
export function createSpaceRenderer(): Renderer {
  let stars: Star[] = [];

  function blackHole(
    d: Uint8ClampedArray,
    w: number,
    h: number,
    t: number,
    cx: number,
    cy: number,
    R: number
  ) {
    const th = (-14 * Math.PI) / 180;
    const cs = Math.cos(th);
    const sn = Math.sin(th);
    const a = 2.9 * R;
    const b = 0.62 * R;
    const s0 = (1.1 * R) / a;
    for (let y = Math.floor(cy - 2.2 * R); y <= cy + 2.2 * R; y++) {
      for (let x = Math.floor(cx - 3.4 * R); x <= cx + 3.4 * R; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const qx = dx * cs + dy * sn;
        const qy = -dx * sn + dy * cs;
        const e = (qx / a) ** 2 + (qy / b) ** 2;
        const r = Math.hypot(dx, dy);
        const inHole = r < R;
        const inDisk = e <= 1 && e >= s0 * s0;
        if (inDisk && (qy > 0 || !inHole)) {
          const ang = Math.atan2(qy / b, qx / a);
          const flow = 0.5 + 0.5 * Math.sin(ang * 3 - t * 1.6);
          const tone = (Math.sqrt(e) - s0) / (1 - s0) + (flow - 0.5) * 0.4;
          put(d, w, h, x, y, ramp(DISK, tone, x, y));
        } else if (inHole) {
          put(d, w, h, x, y, BLACK);
        } else if (r < R + 1.5) {
          put(d, w, h, x, y, PHOTON);
        } else if (r > 1.2 * R && r < 1.34 * R) {
          const upper = dy < 0;
          const level = upper ? 0.95 : 0.45;
          if (level > ((x * 7 + y * 13) & 3) / 4 + 0.12)
            put(d, w, h, x, y, upper ? LENS_TOP : LENS_LOW);
        }
      }
    }
  }

  function earth(
    d: Uint8ClampedArray,
    w: number,
    h: number,
    t: number,
    cx: number,
    cy: number,
    R: number
  ) {
    const lx = -0.5;
    const ly = -0.55;
    const lz = 0.67;
    for (let y = Math.max(0, Math.floor(cy - R * 1.06)); y < h; y++) {
      for (
        let x = Math.max(0, Math.floor(cx - R * 1.06));
        x < w && x <= cx + R * 1.06;
        x++
      ) {
        const nx = (x - cx) / R;
        const ny = (y - cy) / R;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1.1) continue;
        if (r2 > 1) {
          // faint atmosphere haze just outside the limb
          const k = (1.05 - Math.sqrt(r2)) / 0.05;
          if (k > 0 && k * 0.6 > ((x * 5 + y * 3) & 3) / 4 + 0.15)
            put(d, w, h, x, y, AIR);
          continue;
        }
        const z = Math.sqrt(1 - r2);
        const shade = Math.max(0, nx * lx + ny * ly + z * lz);
        const lon = Math.atan2(nx, z) + t * 0.025;
        const lat = Math.asin(ny);
        const f =
          Math.sin(lon * 2 + 1.3) * Math.cos(lat * 2.4) +
          0.6 * Math.sin(lon * 4.7 + lat * 3 + 0.5) +
          0.4 * Math.sin(lon * 7 + 2) * Math.cos(lat * 5);
        const land = f > 0.5;
        const pair = land ? LAND : OCEAN;
        let c = mix(pair[0], pair[1], Math.pow(shade, 0.8), x, y);
        const rim = (Math.sqrt(r2) - 0.93) / 0.07;
        if (rim > 0 && rim * 0.9 > ((x + y * 2) & 3) / 4 + 0.1) c = AIR;
        put(d, w, h, x, y, c);
      }
    }
  }

  return {
    resize(w, h) {
      const r = rng(5);
      const count = Math.max(30, Math.round((w * h) / 700));
      stars = [];
      while (stars.length < count) {
        const x = Math.floor(r() * w);
        const y = Math.floor(r() * h);
        const u = x / w;
        const v = y / h;
        // keep the middle clear so the title and buttons stay clean
        if (u > 0.33 && u < 0.67 && v > 0.36 && v < 0.66) continue;
        stars.push({
          x,
          y,
          phase: r() * 6.28,
          speed: 0.8 + r() * 2,
          plus: r() < 0.08,
        });
      }
    },

    draw(d, w, h, t) {
      fill(d, BG);
      // faint dithered haze
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const n =
            0.5 +
            0.25 * Math.sin(x * 0.045 + t * 0.12) +
            0.25 * Math.sin(y * 0.06 - t * 0.1 + x * 0.01);
          const tone = clamp01((n - 0.55) * 0.9);
          if (tone > 0 && mix(BG, HAZE, tone, x, y) === HAZE)
            put(d, w, h, x, y, HAZE);
        }
      }

      for (const s of stars) {
        const tw = 0.5 + 0.5 * Math.sin(t * s.speed + s.phase);
        const c = STAR_LEVELS[tw > 0.66 ? 2 : tw > 0.33 ? 1 : 0] as RGB;
        put(d, w, h, s.x, s.y, c);
        if (s.plus && tw > 0.4) {
          put(d, w, h, s.x - 1, s.y, c);
          put(d, w, h, s.x + 1, s.y, c);
          put(d, w, h, s.x, s.y - 1, c);
          put(d, w, h, s.x, s.y + 1, c);
        }
      }

      const m = Math.min(w, h);
      // Emerges from the top-left corner: only part of it is on screen.
      const Rb = Math.max(10, m * 0.17);
      blackHole(d, w, h, t, Rb * 0.3, Rb * 0.28, Rb);

      const Re = m * 0.34;
      earth(d, w, h, t, w * 0.82, h + Re * 0.15, Re);

      // Moon, drifting slowly
      const mx = w * 0.88 + Math.sin(t * 0.1) * 3;
      const my = h * 0.16 + Math.cos(t * 0.08) * 2;
      const mr = Math.max(3, m * 0.036);
      for (let y = Math.floor(my - mr); y <= my + mr; y++) {
        for (let x = Math.floor(mx - mr); x <= mx + mr; x++) {
          const nx = (x - mx) / mr;
          const ny = (y - my) / mr;
          if (nx * nx + ny * ny > 1) continue;
          const crater =
            (nx + 0.3) ** 2 + (ny + 0.25) ** 2 < 0.05 ||
            (nx - 0.3) ** 2 + (ny - 0.2) ** 2 < 0.09 ||
            (nx + 0.05) ** 2 + (ny - 0.55) ** 2 < 0.025;
          put(
            d,
            w,
            h,
            x,
            y,
            crater
              ? CRATER
              : mix(MOON[0], MOON[1], clamp01(0.55 - nx * 0.5 - ny * 0.2), x, y)
          );
        }
      }

      // Shuttle crossing from lower left to upper right
      const sc = Math.max(1, Math.round(m / 130));
      const sw = SHUTTLE[0]!.length * sc;
      const p = ((t + 12) / 46) % 1;
      const sx = Math.round(-sw + p * (w + 2 * sw));
      const sy = Math.round(h * 0.84 - p * h * 0.76);
      const flick = Math.floor(t * 8) % 2 === 0;
      for (let row = 0; row < SHUTTLE.length; row++) {
        const line = SHUTTLE[row] as string;
        for (let col = 0; col < line.length; col++) {
          const ch = line[col] as string;
          if (ch === '.') continue;
          if ((ch === 'o' || ch === 'y') && !flick && col === 0) continue;
          const c = SHUTTLE_COLORS[ch];
          if (!c) continue;
          const lift = Math.round(col * 0.23 * sc);
          for (let j = 0; j < sc; j++)
            for (let i = 0; i < sc; i++)
              put(d, w, h, sx + col * sc + i, sy + row * sc + j - lift, c);
        }
      }
    },
  };
}
