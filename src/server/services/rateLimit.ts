import { keys, type Store } from './store.ts';

export const LIMIT_PER_MINUTE = 60;

/** Fixed-window limiter. Returns true if the request is allowed. */
export async function allowRequest(
  store: Store,
  userId: string,
  now: number = Date.now(),
  limit: number = LIMIT_PER_MINUTE
): Promise<boolean> {
  const window = Math.floor(now / 60_000);
  const key = keys.rate(userId, window);
  const count = await store.incrBy(key, 1);
  if (count === 1) await store.expire(key, 120);
  return count <= limit;
}
