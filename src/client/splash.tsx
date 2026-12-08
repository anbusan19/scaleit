import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => (
  <main className="flex flex-col items-center justify-center min-h-screen gap-4 p-6 text-center">
    <h1 className="text-4xl font-extrabold">ScaleIt</h1>
    <p className="max-w-xs" style={{ color: 'var(--muted)' }}>
      How well do you know the size of the world? Resize the mystery object,
      five rounds, 500 points.
    </p>
    <button
      className="btn"
      onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
    >
      Play today&apos;s challenge
    </button>
  </main>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
