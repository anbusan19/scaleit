import type { ReactNode } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { DitherPref, ThemeId } from '../../shared/theme';
import type { Mode } from '../lib/theme';
import { ThemePicker } from '../components/ThemePicker';

export type SettingsProps = {
  modePref: Mode | 'system';
  onSetMode: (m: Mode | 'system') => void;
  theme: ThemeId;
  daily: ThemeId;
  themeIsDaily: boolean;
  onPickTheme: (t: ThemeId) => void;
  onDailyTheme: () => void;
  dither: DitherPref;
  onSetDither: (d: DitherPref) => void;
  onReset: () => void;
};

function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section
      className="flex flex-col gap-3 py-5"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <div>
        <h3 style={{ fontWeight: 600, fontSize: 18 }}>{title}</h3>
        {hint ? (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            {hint}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

const DITHER_OPTIONS: { value: DitherPref; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'off', label: 'Off' },
  { value: 'calm', label: 'Calm' },
  { value: 'vivid', label: 'Vivid' },
];

export function SettingsScreen(p: SettingsProps) {
  return (
    <div className="flex flex-col fade-in w-full pb-6">
      <div className="pb-5">
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          PREFERENCES
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 28, letterSpacing: '-0.02em' }}>
          Settings
        </h2>
      </div>

      <Group title="Mode" hint="Light or dark. System follows your device.">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Color mode"
        >
          <button
            className="tab"
            aria-pressed={p.modePref === 'system'}
            onClick={() => p.onSetMode('system')}
          >
            <Monitor
              size={16}
              aria-hidden="true"
              style={{
                display: 'inline',
                marginRight: 6,
                verticalAlign: '-2px',
              }}
            />
            System
          </button>
          <button
            className="tab"
            aria-pressed={p.modePref === 'light'}
            onClick={() => p.onSetMode('light')}
          >
            <Sun
              size={16}
              aria-hidden="true"
              style={{
                display: 'inline',
                marginRight: 6,
                verticalAlign: '-2px',
              }}
            />
            Light
          </button>
          <button
            className="tab"
            aria-pressed={p.modePref === 'dark'}
            onClick={() => p.onSetMode('dark')}
          >
            <Moon
              size={16}
              aria-hidden="true"
              style={{
                display: 'inline',
                marginRight: 6,
                verticalAlign: '-2px',
              }}
            />
            Dark
          </button>
        </div>
      </Group>

      <Group title="Palette" hint="Daily gives each challenge its own look.">
        <ThemePicker
          theme={p.theme}
          daily={p.daily}
          isDaily={p.themeIsDaily}
          onPick={p.onPickTheme}
          onDaily={p.onDailyTheme}
        />
      </Group>

      <Group
        title="Background"
        hint="The animated pastel dither. Turn it off for a plain background; it is also paused automatically if your device asks for reduced motion."
      >
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Background dither"
        >
          {DITHER_OPTIONS.map((o) => (
            <button
              key={o.value}
              className="tab"
              aria-pressed={p.dither === o.value}
              onClick={() => p.onSetDither(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </Group>

      <Group
        title="Reset"
        hint="Restore system mode, the daily palette and the automatic background."
      >
        <div>
          <button
            className="btn secondary"
            style={{ padding: '0 20px' }}
            onClick={p.onReset}
          >
            Reset to defaults
          </button>
        </div>
      </Group>

      <p className="text-xs" style={{ color: 'var(--muted)' }}>
        Preferences are saved on this device when your browser allows it.
      </p>
    </div>
  );
}
