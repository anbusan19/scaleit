import { useEffect, useRef, useState } from 'react';
import { Info, Menu, Settings, X } from 'lucide-react';

export type MenuTarget = 'about' | 'settings';

/** Three-bar menu: About and Settings. Closes on outside click or Escape. */
export function MenuButton({
  onSelect,
}: {
  onSelect: (t: MenuTarget) => void;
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
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? (
          <X size={20} aria-hidden="true" />
        ) : (
          <Menu size={20} aria-hidden="true" />
        )}
      </button>
      {open ? (
        <div className="menu-panel fade-in" role="menu">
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
