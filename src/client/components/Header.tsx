import type { ReactNode } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { Logo } from './Logo';
import type { Mode } from '../lib/theme';

export function Header({
  mode,
  onToggleMode,
  onHome,
  children,
}: {
  mode: Mode;
  onToggleMode: () => void;
  onHome?: (() => void) | undefined;
  children?: ReactNode;
}) {
  return (
    <header
      className="flex items-center justify-between border-b pb-1"
      style={{ borderColor: 'var(--border)' }}
    >
      {onHome ? (
        <button
          type="button"
          onClick={onHome}
          aria-label="scaleit, back to home"
          style={{
            background: 'none',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            minHeight: 44,
          }}
        >
          <Logo />
        </button>
      ) : (
        <h1 style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>
          <Logo />
        </h1>
      )}
      <div className="flex">
        {children}
        <ThemeToggle mode={mode} onToggle={onToggleMode} />
      </div>
    </header>
  );
}
