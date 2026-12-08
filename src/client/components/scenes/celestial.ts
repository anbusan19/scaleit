import { clamp01, hex, mix, put, ramp, type RGB } from './dither';

type Buf = Uint8ClampedArray;

const GLOW = ['#3a1a10', '#a4491f', '#e8892f', '#f6c067', '#fff1c4'].map(hex);
const BLACK = hex('#000000');

/**
 * A large "Gargantua"-style black hole: a dark sphere, a thick lensed halo
 * arcing over and under it, and a bright flat disk sweeping across the front
 * with fine concentric streaks that slowly flow.
 */
export function gargantua(
  d: Buf,
  w: number,
  h: number,
  t: number,
  cx: number,
  cy: number,
  R: number
): void {
  const tilt = (-5 * Math.PI) / 180;
  const cs = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const a = 4.6 * R;
  const b = 0.5 * R;
  const x0 = Math.max(0, Math.floor(cx - 2.2 * R));
  const x1 = Math.min(w - 1, Math.ceil(cx + a + 2));
  const y0 = Math.max(0, Math.floor(cy - 2.2 * R));
  const y1 = Math.min(h - 1, Math.ceil(cy + 2.2 * R));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      // lensed halo, brightest on the upper right
      if (r >= R && r < R * 1.55) {
        const k = (r - R) / (R * 0.55);
        const side =
          0.55 + 0.45 * ((dx / (r || 1)) * 0.6 - (dy / (r || 1)) * 0.8);
        const streak = 0.5 + 0.5 * Math.sin(r * 1.7 - t * 0.6);
        const tone = (1 - k) * side * (0.85 + 0.15 * streak);
        if (tone > 0.08) put(d, w, h, x, y, ramp(GLOW, tone * 1.05, x, y));
      }
      if (r < R) put(d, w, h, x, y, BLACK);
    }
  }
  // flat disk drawn over the hole
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const qx = dx * cs + dy * sn;
      const qy = -dx * sn + dy * cs;
      if (qx < -2.4 * R) continue;
      const e = (qx / a) ** 2;
      if (e > 1) continue;
      // band thickness narrows toward the outer rim
      const thick = b * (1 - 0.65 * Math.sqrt(e)) + 0.5;
      const v = Math.abs(qy) / thick;
      if (v > 1) continue;
      const rad = Math.abs(qx) / a;
      const rings =
        0.5 +
        0.5 * Math.sin(Math.abs(qx) * 0.9 - t * 0.9 + Math.sign(qx) * 0.5);
      const heat = clamp01(1 - rad * 0.95) * (1 - v * 0.55);
      const tone = heat * (0.78 + 0.22 * rings) + (qx < 0 ? -0.1 : 0);
      if (tone < 0.12) continue;
      put(d, w, h, x, y, ramp(GLOW, tone * 1.1, x, y));
    }
  }
}

const PULSE = hex('#d6e4ff');
const PULSE_EDGE = hex('#8fb0f0');
const WHITE = hex('#ffffff');

/** A pulsar: a bright core with two narrow beams that sweep around. */
export function pulsar(
  d: Buf,
  w: number,
  h: number,
  t: number,
  cx: number,
  cy: number,
  len: number
): void {
  const ang = t * 0.9;
  for (const dir of [0, Math.PI]) {
    const ux = Math.cos(ang + dir);
    const uy = Math.sin(ang + dir);
    for (let s = 2; s < len; s++) {
      const tone = 1 - s / len;
      const px = Math.round(cx + ux * s);
      const py = Math.round(cy + uy * s);
      // dither fades the beam out along its length
      if (tone > ((px * 3 + py * 5) & 3) / 4 + 0.05) {
        put(d, w, h, px, py, PULSE);
        if (s < len * 0.5) put(d, w, h, px + 1, py, PULSE_EDGE);
      }
    }
  }
  const pulse = Math.sin(t * 5.4) > 0.2;
  const ring = pulse ? PULSE : PULSE_EDGE;
  for (let i = -2; i <= 2; i++) {
    put(d, w, h, cx + i, cy, ring);
    put(d, w, h, cx, cy + i, ring);
  }
  put(d, w, h, cx - 1, cy - 1, ring);
  put(d, w, h, cx + 1, cy - 1, ring);
  put(d, w, h, cx - 1, cy + 1, ring);
  put(d, w, h, cx + 1, cy + 1, ring);
  put(d, w, h, cx, cy, WHITE);
}

/** A dithered, lit sphere. `color(nx, ny, shade)` picks each pixel. */
export function sphere(
  d: Buf,
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number,
  color: (nx: number, ny: number, shade: number, x: number, y: number) => RGB
): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const nx = (x - cx) / r;
      const ny = (y - cy) / r;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      const shade = clamp01(nx * -0.5 + ny * -0.5 + z * 0.7);
      put(d, w, h, x, y, color(nx, ny, shade, x, y));
    }
  }
}

const BAND_A: [RGB, RGB] = [hex('#6a5aa8'), hex('#d5c5ec')];
const BAND_B: [RGB, RGB] = [hex('#8e7cc4'), hex('#efe6fa')];

/** Banded gas giant. */
export function gasGiant(
  d: Buf,
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number
): void {
  sphere(d, w, h, cx, cy, r, (_nx, ny, shade, x, y) => {
    const band = Math.sin(ny * 9 + Math.sin(ny * 3) * 1.2) > 0;
    const p = band ? BAND_A : BAND_B;
    return mix(p[0], p[1], Math.pow(shade, 0.9), x, y);
  });
}

const RUST: [RGB, RGB] = [hex('#7a3b2c'), hex('#e8997f')];

/** Small rust-colored planet. */
export function rustPlanet(
  d: Buf,
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number
): void {
  sphere(d, w, h, cx, cy, r, (nx, ny, shade, x, y) => {
    const spot = (nx - 0.2) ** 2 + (ny + 0.1) ** 2 < 0.06;
    return mix(RUST[0], RUST[1], clamp01(shade - (spot ? 0.3 : 0)), x, y);
  });
}

const GOLD: [RGB, RGB] = [hex('#a8743a'), hex('#f4e4a6')];
const RING_IN = hex('#f4e4a6');
const RING_OUT = hex('#d9b878');

/** Ringed planet, ring tilted, back half hidden behind the globe. */
export function ringedPlanet(
  d: Buf,
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number
): void {
  const tilt = (-18 * Math.PI) / 180;
  const cs = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const ringAt = (x: number, y: number): RGB | null => {
    const dx = x - cx;
    const dy = y - cy;
    const qx = dx * cs + dy * sn;
    const qy = -dx * sn + dy * cs;
    const e = Math.hypot(qx / (r * 2.1), qy / (r * 0.55));
    if (e > 1 || e < 0.62) return null;
    return e > 0.86 ? RING_OUT : RING_IN;
  };
  const box = Math.ceil(r * 2.3);
  const behind = (x: number, y: number) => {
    const dx = x - cx;
    const dy = y - cy;
    return -dx * sn + dy * cs < 0;
  };
  for (let y = Math.floor(cy - box); y <= cy + box; y++)
    for (let x = Math.floor(cx - box); x <= cx + box; x++) {
      const c = ringAt(x, y);
      if (c && behind(x, y) && (x - cx) ** 2 + (y - cy) ** 2 > r * r)
        put(d, w, h, x, y, c);
    }
  sphere(d, w, h, cx, cy, r, (_nx, ny, shade, x, y) => {
    const band = Math.sin(ny * 6) > 0.3 ? 0.12 : 0;
    return mix(GOLD[0], GOLD[1], clamp01(shade - band), x, y);
  });
  for (let y = Math.floor(cy - box); y <= cy + box; y++)
    for (let x = Math.floor(cx - box); x <= cx + box; x++) {
      const c = ringAt(x, y);
      if (c && !behind(x, y)) put(d, w, h, x, y, c);
    }
}

const ROCK: [RGB, RGB] = [hex('#0a0d1a'), hex('#46506f')];

/** Small dark planet with a thin lit rim, like the one beside the hole. */
export function darkPlanet(
  d: Buf,
  w: number,
  h: number,
  cx: number,
  cy: number,
  r: number
): void {
  sphere(d, w, h, cx, cy, r, (_nx, _ny, shade, x, y) =>
    mix(ROCK[0], ROCK[1], shade * shade, x, y)
  );
}
