/** Helpers for drawing scenes as ordered-dither pixel art on a low-res canvas. */
export type RGB = readonly [number, number, number];

export type Renderer = {
  resize(w: number, h: number): void;
  /** Paint one frame (opaque) into `d`, a w*h RGBA buffer. */
  draw(d: Uint8ClampedArray, w: number, h: number, t: number): void;
};

export function hex(h: string): RGB {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** 4x4 Bayer threshold in (0,1) for a cell. */
export const bayer = (x: number, y: number): number =>
  ((B4[((y & 3) << 2) | (x & 3)] as number) + 0.5) / 16;

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Tone 0 gives `a`, tone 1 gives `b`, in between is a dither pattern. */
export function mix(a: RGB, b: RGB, tone: number, x: number, y: number): RGB {
  return tone > bayer(x, y) ? b : a;
}

/** Dithered blend across several colors. */
export function ramp(
  stops: readonly RGB[],
  tone: number,
  x: number,
  y: number
): RGB {
  const t = clamp01(tone) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(t));
  return mix(stops[i] as RGB, stops[i + 1] as RGB, t - i, x, y);
}

export function put(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  c: RGB
): void {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const i = (y * w + x) * 4;
  d[i] = c[0];
  d[i + 1] = c[1];
  d[i + 2] = c[2];
  d[i + 3] = 255;
}

export function fill(d: Uint8ClampedArray, c: RGB): void {
  for (let i = 0; i < d.length; i += 4) {
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  }
}
