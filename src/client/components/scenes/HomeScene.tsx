import { SkyScene } from './SkyScene';
import { SpaceScene } from './SpaceScene';

/** Day is a meadow under a blue sky; night is deep space. */
export function HomeScene({ mode }: { mode: 'light' | 'dark' }) {
  return mode === 'dark' ? <SpaceScene /> : <SkyScene />;
}
