import { THEMES, THEME_LABELS, type ThemeId } from '../../shared/theme';

const SWATCH: Record<ThemeId, [string, string, string]> = {
  'sunday-morning': ['#f8f7f2', '#b8c9ef', '#f5bea8'],
  botanical: ['#f0f4e8', '#b7d9c3', '#efb89c'],
  'soft-retro': ['#f6ecdd', '#a9d0cc', '#f0b27a'],
  daydream: ['#f3f0fa', '#cdbff0', '#f4bfd0'],
};

/** Palette choice: follow the daily rotation or pin one palette. */
export function ThemePicker({
  theme,
  daily,
  isDaily,
  onPick,
  onDaily,
}: {
  theme: ThemeId;
  daily: ThemeId;
  isDaily: boolean;
  onPick: (t: ThemeId) => void;
  onDaily: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Palette">
        <button
          type="button"
          className="tab"
          aria-pressed={isDaily}
          onClick={onDaily}
        >
          Daily
        </button>
        {THEMES.map((t) => (
          <button
            key={t}
            type="button"
            className="swatch"
            aria-label={`${THEME_LABELS[t]} palette`}
            aria-pressed={!isDaily && t === theme}
            onClick={() => onPick(t)}
            style={{ background: SWATCH[t][0] }}
          >
            <svg
              viewBox="0 0 24 24"
              width="100%"
              height="100%"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="6"
                width="9"
                height="16"
                rx="2"
                fill={SWATCH[t][1]}
              />
              <rect
                x="13"
                y="2"
                width="9"
                height="20"
                rx="2"
                fill={SWATCH[t][2]}
              />
            </svg>
          </button>
        ))}
      </div>
      <p className="text-xs" style={{ color: 'var(--muted)' }}>
        {isDaily
          ? `Rotates every day. Today: ${THEME_LABELS[daily]}.`
          : `Pinned: ${THEME_LABELS[theme]}.`}
      </p>
    </div>
  );
}
