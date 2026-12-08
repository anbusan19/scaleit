import { useEffect, useRef, useState } from 'react';
import { Info, Menu, Settings, Users, X } from 'lucide-react';

export type MenuTarget = 'friends' | 'about' | 'settings';

/** Three-bar menu: About and Settings. Closes on outside click or Escape. */
export function MenuButton({
  onSelect,
  badge = 0,
}: {
  onSelect: (t: MenuTarget) => void;
  /** Pending friend requests, shown as a dot and on the Friends item. */
  badge?: number;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (
        root.current &&
        e.target instanceof Node &&
        !root.current.contains(e.target)
      )
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pick = (t: MenuTarget) => {
    setOpen(false);
    onSelect(t);
  };

  return (
    <div ref={root} style={{ position: 'relative' }}>
      <button
        type="button"
        className="icon-btn"
        aria-label={
          (open ? 'Close menu' : 'Open menu') +
          (badge > 0
            ? `, ${badge} friend request${badge === 1 ? '' : 's'}`
            : '')
        }
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? (
          <X size={20} aria-hidden="true" />
        ) : (
          <Menu size={20} aria-hidden="true" />
        )}
        {badge > 0 && !open ? (
          <span className="badge-dot" aria-hidden="true" />
        ) : null}
      </button>
      {open ? (
        <div className="menu-panel fade-in" role="menu">
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => pick('friends')}
          >
            <Users size={16} aria-hidden="true" />
            Friends
            {badge > 0 ? (
              <span className="mono badge-count">{badge}</span>
            ) : null}
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => pick('about')}
          >
            <Info size={16} aria-hidden="true" />
            About
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu-item"
            onClick={() => pick('settings')}
          >
            <Settings size={16} aria-hidden="true" />
            Settings
          </button>
        </div>
      ) : null}
    </div>
  );
}
