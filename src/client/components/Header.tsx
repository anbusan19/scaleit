import type { ReactNode } from 'react';
import { ThemeToggle } from './ThemeToggle';
import { Trophy } from 'lucide-react';
import { Logo } from './Logo';
import { MenuButton, type MenuTarget } from './MenuButton';
import type { Mode } from '../lib/theme';

export function Header({
  mode,
  onToggleMode,
  onHome,
  onMenu,
  onLeaderboard,
  badge,
  children,
}: {
  mode: Mode;
  onToggleMode: () => void;
  onHome?: (() => void) | undefined;
  onMenu: (t: MenuTarget) => void;
  onLeaderboard: () => void;
  badge?: number;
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
        <button
          type="button"
          className="icon-btn"
          aria-label="Leaderboard"
          onClick={onLeaderboard}
        >
          <Trophy size={20} aria-hidden="true" />
        </button>
        <MenuButton onSelect={onMenu} badge={badge ?? 0} />
      </div>
    </header>
  );
}
