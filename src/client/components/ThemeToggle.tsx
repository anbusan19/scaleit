import { Moon, Sun } from 'lucide-react';
import type { Mode } from '../lib/theme';

export function ThemeToggle({
  mode,
  onToggle,
}: {
  mode: Mode;
  onToggle: () => void;
}) {
  const next = mode === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={`Switch to ${next} mode`}
      onClick={onToggle}
    >
      {mode === 'dark' ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  );
}
