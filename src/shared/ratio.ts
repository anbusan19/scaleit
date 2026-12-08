export const SLIDER_MAX = 1000;

export function sliderToRatio(
  slider: number,
  minRatio: number,
  maxRatio: number
): number {
  return minRatio * Math.pow(maxRatio / minRatio, slider / SLIDER_MAX);
}

export function ratioToSlider(
  ratio: number,
  minRatio: number,
  maxRatio: number
): number {
  return (
    (SLIDER_MAX * Math.log(ratio / minRatio)) / Math.log(maxRatio / minRatio)
  );
}
