import { DitherScene } from './DitherScene';

/** Day is a dithered meadow under a blue sky; night is dithered deep space. */
export function HomeScene({ mode }: { mode: 'light' | 'dark' }) {
  return <DitherScene mode={mode} />;
}
