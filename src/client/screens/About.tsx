import { navigateTo } from '@devvit/web/client';
import type { ReactNode } from 'react';
import { ExternalLink, Moon, Sun } from 'lucide-react';
import type { Mode } from '../lib/theme';
import type { ThemeId } from '../../shared/theme';
import { ThemePicker } from '../components/ThemePicker';
import { ABOUT } from '../about.config';

type Props = {
  mode: Mode;
  onSetMode: (m: Mode) => void;
  theme: ThemeId;
  daily: ThemeId;
  onPickTheme: (t: ThemeId) => void;
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 style={{ fontWeight: 600, fontSize: 18 }}>{title}</h3>
      {children}
    </section>
  );
}

export function AboutScreen({
  mode,
  onSetMode,
  theme,
  daily,
  onPickTheme,
}: Props) {
  return (
    <div className="flex flex-col gap-6 fade-in pb-6">
      <div>
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          ABOUT
        </p>
        <h2 style={{ fontWeight: 600, fontSize: 24 }}>scaleit.</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
          A daily visual size-estimation game. Compare two real-world objects,
          resize the unknown one until the proportions look right, and see how
          close your intuition is.
        </p>
      </div>

      <Section title="Appearance">
        <div
          className="flex gap-2"
          role="group"
          aria-label="Light or dark mode"
        >
          <button
            className="tab"
            aria-pressed={mode === 'light'}
            onClick={() => onSetMode('light')}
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
            aria-pressed={mode === 'dark'}
            onClick={() => onSetMode('dark')}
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
        <ThemePicker theme={theme} daily={daily} onPick={onPickTheme} />
      </Section>

      <Section title="How scoring works">
        <p className="text-sm">
          Each round is worth 100 points. Within about 2% of the real ratio
          scores 100; the score falls off with the size of your multiplicative
          error, so guessing twice too big costs the same as half the size. Five
          rounds make 500.
        </p>
      </Section>

      <Section title="Modes">
        <ul
          className="text-sm flex flex-col gap-1"
          style={{ listStyle: 'disc', paddingLeft: 18 }}
        >
          <li>
            Daily: the same five rounds for everyone, one ranked attempt a day.
          </li>
          <li>Practice: five random rounds, unranked, as often as you like.</li>
          <li>
            Endless: keep going until a round scores under 50. Your best run
            goes on the Endless board.
          </li>
        </ul>
      </Section>

      <Section title="Creator">
        <p className="text-sm">
          Made by <span style={{ fontWeight: 600 }}>{ABOUT.authorLabel}</span>{' '}
          for the {ABOUT.event}.
        </p>
        <div className="flex flex-col gap-2">
          {ABOUT.links.map((l) => (
            <button
              key={l.url}
              className="row"
              style={{ minHeight: 48 }}
              onClick={() => navigateTo(l.url)}
            >
              <span
                className="flex-1 text-left text-sm"
                style={{ fontWeight: 600 }}
              >
                {l.label}
              </span>
              <ExternalLink size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </Section>

      <Section title="Credits">
        <p className="text-sm">
          Inspired by the size-estimation gameplay of{' '}
          <a
            href={ABOUT.inspiration.url}
            className="underline"
            onClick={(e) => {
              e.preventDefault();
              navigateTo(ABOUT.inspiration.url);
            }}
          >
            {ABOUT.inspiration.label}
          </a>
          ; ScaleIt is an independent implementation. Silhouettes are original
          artwork. Typography: Google Sans and Geist Mono (SIL Open Font
          License). Icons: Lucide (ISC). Object dimensions are typical values
          from public reference pages, listed on each reveal.
        </p>
      </Section>
    </div>
  );
}
