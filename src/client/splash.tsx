import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { ArrowRight } from 'lucide-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => (
  <main className="flex flex-col items-center justify-center min-h-screen gap-4 p-6 text-center">
    <h1 className="h-wordmark">scaleit.</h1>
    <div>
      <p style={{ fontWeight: 600, fontSize: 24 }}>Scale it up.</p>
      <p style={{ fontWeight: 600, fontSize: 24 }}>How big is your world?</p>
    </div>
    <p className="text-sm" style={{ color: 'var(--muted)' }}>
      Estimate the size. Trust your intuition.
    </p>
    <button
      className="btn"
      onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
    >
      Play today&apos;s challenge
      <ArrowRight size={16} aria-hidden="true" />
    </button>
  </main>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
