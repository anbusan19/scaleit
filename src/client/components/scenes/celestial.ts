import { clamp01, hex, mix, put, ramp, type RGB } from './dither';

type Buf = Uint8ClampedArray;

const BLACK = hex('#000000');

const HALO = ['#4a2512', '#b55a24', '#ee9a3a', '#fbd28a', '#fff6dc'].map(hex);
const RING_BLUE = hex('#3c4d78');
const HOT = hex('#fffaf0');

/**
 * A full black hole in the style of the film render: a dark sphere hugged by
 * a white-hot photon ring, a lensed halo that arcs thickly over the top and
 * more thinly under the bottom, a faint blue outer ring, and a flat tilted
 * disk that sweeps across the front and tapers to points on both sides.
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
  const tilt = (-7 * Math.PI) / 180;
  const cs = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const a = 4.6 * R;
  const b0 = 0.42 * R;
  const drop = 0.28 * R; // disk plane sits slightly below the center
  const x0 = Math.max(0, Math.floor(cx - a - 2));
  const x1 = Math.min(w - 1, Math.ceil(cx + a + 2));
  const y0 = Math.max(0, Math.floor(cy - 2.2 * R));
  const y1 = Math.min(h - 1, Math.ceil(cy + 2.2 * R));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      if (r < R) {
        put(d, w, h, x, y, BLACK);
        continue;
      }
      const up = dy < 0;
      const flow =
        0.5 + 0.5 * Math.sin(r * 2.1 - t * 0.7 + (dx / (r || 1)) * 2);
      if (r < R * 1.07) {
        put(d, w, h, x, y, HOT);
      } else if (r < R * (up ? 1.65 : 1.42)) {
        const reach = R * (up ? 0.58 : 0.35);
        const k = (r - R * 1.07) / reach;
        const side = 0.8 + 0.2 * (dx / (r || 1));
        const tone = (1 - k) * (0.9 + 0.1 * flow) * side * (up ? 1 : 0.8);
        if (tone > 0.06) put(d, w, h, x, y, ramp(HALO, tone * 1.1, x, y));
      } else if (r > R * 1.78 && r < R * 1.93) {
        const k = (r - R * 1.78) / (R * 0.15);
        if (0.55 * Math.sin(k * Math.PI) > ((x * 3 + y * 7) & 3) / 4 + 0.05)
          put(d, w, h, x, y, RING_BLUE);
      }
    }
  }
  // Flat disk, drawn over everything else.
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const qx = dx * cs + dy * sn;
      const qy = -dx * sn + dy * cs - drop;
      const e = Math.abs(qx) / a;
      if (e > 1) continue;
      // pointed tips: thickness falls to zero at the ends
      const thick =
        b0 * Math.pow(1 - e, 0.85) * (0.55 + 0.45 * Math.min(1, e * 4)) + 0.4;
      const v = qy / thick;
      if (Math.abs(v) > 1) continue;
      const near = clamp01(1 - e * 1.05);
      const streak =
        0.5 + 0.5 * Math.sin(Math.abs(qx) * 0.8 + qy * 3.4 - t * 0.8);
      const core = 1 - Math.abs(v);
      const tone =
        near * (0.55 + 0.45 * core) * (0.8 + 0.2 * streak) +
        (qy > 0 ? -0.08 : 0.06);
      if (tone < 0.1) continue;
      put(d, w, h, x, y, ramp(HALO, tone * 1.15, x, y));
    }
  }
}

const GAL = ['#161a44', '#4a54a8', '#9aa8ec', '#e2eaff', '#ffffff'].map(hex);

/** Andromeda: a tilted spiral galaxy with a bright core and two companions. */
export function andromeda(
  d: Buf,
  w: number,
  h: number,
  t: number,
  cx: number,
  cy: number,
  a: number
): void {
  const tilt = (-32 * Math.PI) / 180;
  const cs = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const b = a * 0.36;
  const box = Math.ceil(a * 1.05);
  for (let y = Math.floor(cy - box); y <= cy + box; y++) {
    for (let x = Math.floor(cx - box); x <= cx + box; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const qx = dx * cs + dy * sn;
      const qy = -dx * sn + dy * cs;
      const e = Math.hypot(qx / a, qy / b);
      if (e > 1) continue;
      const phi = Math.atan2(qy / b, qx / a);
      const arms = 0.5 + 0.5 * Math.cos(2 * phi - 7 * e + t * 0.08);
      const dust =
        Math.sin(e * 22 + phi) > 0.85 && e > 0.3 && e < 0.8 ? 0.7 : 1;
      const tone =
        (Math.pow(1 - e, 1.4) * (0.45 + 0.75 * arms) + Math.exp(-e * 9) * 0.9) *
        dust;
      if (tone < 0.08) continue;
      put(d, w, h, x, y, ramp(GAL, tone, x, y));
    }
  }
  for (const [ox, oy, r] of [
    [0.55, -0.62, 0.09],
    [-0.5, 0.7, 0.06],
  ] as const) {
    const px = cx + ox * a;
    const py = cy + oy * a * 0.5;
    for (let y = -3; y <= 3; y++)
      for (let x = -3; x <= 3; x++) {
        const k = 1 - Math.hypot(x, y) / (r * a * 0.5 + 1.5);
        if (k > 0.1 && k > ((((x + 9) * 3 + (y + 9) * 5) & 3) / 4) * 0.6)
          put(d, w, h, Math.round(px + x), Math.round(py + y), GAL[2] as RGB);
      }
  }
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
