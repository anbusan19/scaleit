import { navigateTo } from '@devvit/web/client';
import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { ABOUT } from '../about.config';

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section
      className="grid gap-3 py-6"
      style={{ borderTop: '1px solid var(--border)' }}
    >
      <h3
        className="mono text-xs"
        style={{
          color: 'var(--muted)',
          fontWeight: 500,
          letterSpacing: '0.06em',
        }}
      >
        {label.toUpperCase()}
      </h3>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

const STEPS = [
  [
    'Compare',
    'Two real objects share a baseline. One is fixed, and its size is shown.',
  ],
  [
    'Resize',
    'Drag the slider until the other looks the right size. You never see its number.',
  ],
  [
    'Lock in',
    'See the true size, your error and a quick fact. Five rounds make a game.',
  ],
] as const;

const MODES = [
  ['Daily', 'The same five rounds for everyone. One ranked attempt a day.'],
  ['Practice', 'Five random rounds. Unranked, play as often as you like.'],
  [
    'Endless',
    'Keep going until a round scores under 50. Best run goes on the board.',
  ],
] as const;

export function AboutScreen() {
  const initial = ABOUT.author.charAt(0).toUpperCase();
  return (
    <div className="flex flex-col fade-in w-full pb-6">
      <div className="pb-6">
        <p className="mono text-xs" style={{ color: 'var(--muted)' }}>
          ABOUT
        </p>
        <h2
          style={{
            fontWeight: 700,
            fontSize: 44,
            letterSpacing: '-0.03em',
            lineHeight: 1.05,
          }}
        >
          scaleit.
        </h2>
        <p
          className="mt-2"
          style={{ color: 'var(--muted)', fontSize: 16, lineHeight: 1.5 }}
        >
          A daily visual size-estimation game for Reddit. Resize the unknown
          object until the proportions look right, then see how close your
          intuition was.
        </p>
      </div>

      <Section label="How it works">
        <ol className="flex flex-col gap-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span
                className="mono flex items-center justify-center"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: [
                    'var(--periwinkle)',
                    'var(--peach)',
                    'var(--sage)',
                  ][i],
                  color: '#292d32',
                  fontWeight: 600,
                }}
              >
                {i + 1}
              </span>
              <span>
                <span className="block" style={{ fontWeight: 600 }}>
                  {title}
                </span>
                <span
                  className="block text-sm"
                  style={{ color: 'var(--muted)' }}
                >
                  {text}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section label="Scoring">
        <dl
          className="mono text-sm flex flex-col gap-2"
          style={{ fontWeight: 500 }}
        >
          <div className="flex justify-between">
            <dt>Within about 2%</dt>
            <dd>100 pts</dd>
          </div>
          <div className="flex justify-between">
            <dt>Twice too big or too small</dt>
            <dd>0 pts</dd>
          </div>
          <div className="flex justify-between">
            <dt>Five rounds</dt>
            <dd>500 pts</dd>
          </div>
        </dl>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Scoring uses ratios, so guessing twice the size costs the same as half
          the size.
        </p>
      </Section>

      <Section label="Modes">
        <dl className="flex flex-col gap-3">
          {MODES.map(([name, text]) => (
            <div key={name}>
              <dt style={{ fontWeight: 600 }}>{name}</dt>
              <dd className="text-sm" style={{ color: 'var(--muted)' }}>
                {text}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section label="Creator">
        <div className="flex items-center gap-4">
          <span
            className="flex items-center justify-center"
            aria-hidden="true"
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'var(--lavender)',
              color: '#292d32',
              fontWeight: 700,
              fontSize: 22,
            }}
          >
            {initial}
          </span>
          <div>
            <p style={{ fontWeight: 600, fontSize: 18 }}>{ABOUT.authorLabel}</p>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Built for the {ABOUT.event}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5">
          {ABOUT.links.map((l) => (
            <button
              key={l.url}
              className="link-btn"
              onClick={() => navigateTo(l.url)}
            >
              {l.label}
              <ExternalLink size={14} aria-hidden="true" />
            </button>
          ))}
        </div>
      </Section>

      <Section label="Credits">
        <ul
          className="text-sm flex flex-col gap-2"
          style={{ color: 'var(--muted)' }}
        >
          <li>
            Inspired by{' '}
            <a
              href={ABOUT.inspiration.url}
              className="underline"
              style={{ color: 'var(--foreground)' }}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(ABOUT.inspiration.url);
              }}
            >
              {ABOUT.inspiration.label}
            </a>
            . ScaleIt is an independent implementation.
          </li>
          <li>Silhouettes are original artwork.</li>
          <li>
            Typography: Google Sans and Geist Mono (SIL Open Font License).
            Icons: Lucide (ISC).
          </li>
          <li>
            Object sizes are typical values from public references, linked on
            each reveal.
          </li>
        </ul>
      </Section>
    </div>
  );
}
