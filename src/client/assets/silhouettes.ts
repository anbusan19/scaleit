/**
 * Original ScaleIt silhouettes. Each shape fills its viewBox so the measured
 * axis (height or width) spans the full viewBox edge. `evenodd` shapes use
 * holes for detail. Contains no dimensions.
 */
export type Silhouette = { w: number; h: number; d: string };

export const SILHOUETTES: Record<string, Silhouette> = {
  human: {
    w: 40,
    h: 100,
    d: 'M12 8a8 8 0 1 0 16 0a8 8 0 1 0 -16 0Z M11 19 L29 19 L36 24 L38 52 L33 53 L31 32 L30 52 L30 100 L22 100 L20 62 L18 100 L10 100 L10 52 L9 32 L7 53 L2 52 L4 24Z',
  },
  giraffe: {
    w: 70,
    h: 100,
    d: 'M44 0 L50 0 L52 6 L62 12 L60 16 L52 15 L48 38 L62 44 L64 60 L60 64 L58 100 L54 100 L52 70 L40 68 L38 100 L34 100 L32 70 L14 68 L12 100 L8 100 L6 64 L10 44 L38 38 L42 12 L40 4Z',
  },
  elephant: {
    w: 100,
    h: 80,
    d: 'M18 14 Q30 0 55 0 Q80 0 88 18 L92 42 L90 58 L92 80 L80 80 L78 58 L60 58 L58 80 L46 80 L44 58 L30 58 L28 80 L16 80 L14 56 Q8 52 8 44 Q0 50 2 66 Q4 74 10 70 Q6 58 14 48Z',
  },
  door: {
    w: 40,
    h: 100,
    d: 'M0 0 H40 V100 H0Z M31 50 a3 3 0 1 0 0.01 0Z',
  },
  doubledecker: {
    w: 100,
    h: 36,
    d: 'M0 3 Q0 0 3 0 H96 Q100 0 100 5 V30 H86 a7 6 0 0 0 -14 0 H28 a7 6 0 0 0 -14 0 H0Z M14 36 a7 7 0 0 1 14 0Z M72 36 a7 7 0 0 1 14 0Z',
  },
  liberty: {
    w: 40,
    h: 100,
    d: 'M24 0 L28 0 L27 10 L25 12 L24 30 L30 34 L30 55 L34 100 H6 L10 55 L14 36 L22 30Z',
  },
  eiffel: {
    w: 40,
    h: 100,
    d: 'M20 0 L23 20 L26 22 L28 40 L33 60 L40 100 L32 100 L28 80 H12 L8 100 H0 L7 60 L12 40 L14 22 L17 20Z',
  },
  empire: {
    w: 30,
    h: 100,
    d: 'M15 0 L16 14 H18 V22 H21 V30 H24 V40 H27 V100 H3 V40 H6 V30 H9 V22 H12 V14 H14Z',
  },
  burj: {
    w: 24,
    h: 100,
    d: 'M12 0 L13 20 H15 V30 H17 V45 H19 V60 H21 V75 H24 V100 H0 V75 H3 V60 H5 V45 H7 V30 H9 V20 H11Z',
  },
  bigben: {
    w: 24,
    h: 100,
    d: 'M12 0 L16 14 H18 V30 H20 V100 H4 V30 H6 V14 L8 14Z',
  },
  pyramid: { w: 100, h: 60, d: 'M50 0 L100 60 H0Z' },
  plane747: {
    w: 100,
    h: 28,
    d: 'M2 20 Q8 14 24 14 H78 L90 0 H96 L94 14 L100 20 L96 24 H24 Q8 24 2 20Z M40 24 H50 V28 H40Z',
  },
  whale: {
    w: 100,
    h: 25,
    d: 'M0 14 Q20 2 50 6 Q80 10 92 4 L100 0 L98 10 L100 20 L92 14 Q80 24 50 22 Q20 24 0 14Z',
  },
  goal: { w: 100, h: 33, d: 'M0 0 H100 V33 H97 V3 H3 V33 H0Z' },
  tennisnet: {
    w: 100,
    h: 30,
    d: 'M0 0 H4 V30 H0Z M96 0 H100 V30 H96Z M4 4 H96 V9 H4Z',
  },
  bottle: {
    w: 25,
    h: 100,
    d: 'M10 0 H15 V30 Q25 40 25 55 V100 H0 V55 Q0 40 10 30Z',
  },
  can: { w: 54, h: 100, d: 'M3 0 H51 L54 8 V92 L51 100 H3 L0 92 V8Z' },
  basketball: {
    w: 100,
    h: 100,
    d: 'M0 50a50 50 0 1 0 100 0a50 50 0 1 0 -100 0Z M48 0H52V100H48Z M0 48H100V52H0Z',
  },
  soccerball: {
    w: 100,
    h: 100,
    d: 'M0 50a50 50 0 1 0 100 0a50 50 0 1 0 -100 0Z M50 30 L69 44 L62 66 H38 L31 44Z',
  },
  bowlingpin: {
    w: 38,
    h: 100,
    d: 'M19 0 Q27 0 27 10 Q27 18 23 24 Q35 40 37 65 Q38 85 33 100 H5 Q0 85 1 65 Q3 40 15 24 Q11 18 11 10 Q11 0 19 0Z',
  },
  pencil: { w: 100, h: 8, d: 'M0 4 L8 0 H100 V8 H8Z' },
  washington: { w: 12, h: 100, d: 'M6 0 L10 8 L11 100 H1 L2 8Z' },
  opera: {
    w: 100,
    h: 54,
    d: 'M0 54 L10 30 Q20 10 32 0 Q36 20 34 54Z M36 54 Q38 25 50 14 Q60 10 72 18 Q70 40 66 54Z M70 54 Q72 30 82 22 Q92 24 100 36 L100 54Z',
  },
};

export function getSilhouette(assetId: string): Silhouette {
  const s = SILHOUETTES[assetId];
  if (!s) throw new Error(`Missing silhouette: ${assetId}`);
  return s;
}
