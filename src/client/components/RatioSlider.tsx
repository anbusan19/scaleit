import { Minus, Plus, RotateCcw } from 'lucide-react';
import { SLIDER_MAX, ratioToSlider } from '../../shared/ratio';

type Props = {
  value: number;
  minRatio: number;
  maxRatio: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  targetName: string;
};

const FINE = 5;

export function RatioSlider({
  value,
  minRatio,
  maxRatio,
  onChange,
  disabled,
  targetName,
}: Props) {
  const clamp = (v: number) => Math.max(0, Math.min(SLIDER_MAX, Math.round(v)));
  const oneAt = clamp(ratioToSlider(1, minRatio, maxRatio));
  const pct = Math.round((value / SLIDER_MAX) * 100);
  return (
    <div className="flex items-center gap-2 w-full">
      <button
        type="button"
        className="btn secondary"
        aria-label={`Make the ${targetName} slightly smaller`}
        disabled={disabled}
        onClick={() => onChange(clamp(value - FINE))}
      >
        <Minus size={18} aria-hidden="true" />
      </button>
      <input
        type="range"
        min={0}
        max={SLIDER_MAX}
        step={1}
        value={value}
        disabled={disabled}
        aria-label={`Size of the ${targetName}`}
        aria-valuetext={`Slider at ${pct} percent, from smallest to largest`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <button
        type="button"
        className="btn secondary"
        aria-label={`Make the ${targetName} slightly larger`}
        disabled={disabled}
        onClick={() => onChange(clamp(value + FINE))}
      >
        <Plus size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="btn secondary"
        aria-label="Reset to the same size as the reference"
        disabled={disabled}
        onClick={() => onChange(oneAt)}
      >
        <RotateCcw size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
