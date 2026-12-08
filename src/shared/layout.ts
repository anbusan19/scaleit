import type { Axis } from './types.ts';

export type ShapeSpec = { w: number; h: number; axis: Axis };
export type Box = { x: number; y: number; w: number; h: number };

export type Layout = {
  /** Pixels per reference-dimension unit; one camera scale for every shape. */
  scale: number;
  baselineY: number;
  reference: Box;
  targets: Box[];
};

/** World extents when the measured axis has length `dim` (reference dimension = 1). */
export function worldSize(
  shape: ShapeSpec,
  dim: number
): { w: number; h: number } {
  return shape.axis === 'height'
    ? { w: (dim * shape.w) / shape.h, h: dim }
    : { w: dim, h: (dim * shape.h) / shape.w };
}

/**
 * Lay out the reference and one or more overlaid target ratios on a common
 * baseline using a single camera scale (never fit shapes independently).
 */
export function computeLayout(opts: {
  reference: ShapeSpec;
  targetShape: ShapeSpec;
  ratios: number[];
  width: number;
  height: number;
  padding?: number;
  gap?: number;
  /** Preferred reference size in px when everything fits. */
  referencePixels?: number;
}): Layout {
  const pad = opts.padding ?? 16;
  const gapPx = opts.gap ?? 24;
  const availW = Math.max(1, opts.width - pad * 2);
  const availH = Math.max(1, opts.height - pad * 2);
  const ref = worldSize(opts.reference, 1);
  const tgts = opts.ratios.map((r) => worldSize(opts.targetShape, r));
  const tgtW = Math.max(...tgts.map((t) => t.w));
  const maxH = Math.max(ref.h, ...tgts.map((t) => t.h));
  const worldW = ref.w + tgtW;
  const fit = Math.min((availW - gapPx) / worldW, availH / maxH);
  const preferred = opts.referencePixels ?? Infinity;
  const scale = Math.max(1e-6, Math.min(fit, preferred / ref.h));

  const totalW = worldW * scale + gapPx;
  const left = pad + (availW - totalW) / 2;
  const baselineY = opts.height - pad;
  const refBox: Box = {
    x: left,
    y: baselineY - ref.h * scale,
    w: ref.w * scale,
    h: ref.h * scale,
  };
  const tx = left + ref.w * scale + gapPx;
  return {
    scale,
    baselineY,
    reference: refBox,
    targets: tgts.map((t) => ({
      x: tx + ((tgtW - t.w) * scale) / 2,
      y: baselineY - t.h * scale,
      w: t.w * scale,
      h: t.h * scale,
    })),
  };
}
