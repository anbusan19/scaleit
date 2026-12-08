import { keys, type Store } from './store.ts';

const CLAIM_TIMEOUT_MS = 5 * 60 * 1000;

export type EnsureResult =
  | { status: 'created'; postId: string }
  | { status: 'exists'; postId: string }
  | { status: 'in-progress' };

/**
 * At most one daily post per date. The claim is an atomic hSetNX; a failed or
 * stale claim may be retried. Duplicate scheduler runs return `exists`.
 */
export async function ensureDailyPost(
  store: Store,
  date: string,
  createPost: () => Promise<string>,
  now: number = Date.now()
): Promise<EnsureResult> {
  const key = keys.post(date);
  const claimed = await store.hSetNX(key, 'state', 'creating');
  if (claimed) {
    await store.hSet(key, { claimedAt: String(now) });
  } else {
    const cur = await store.hGetAll(key);
    if (cur.state === 'done' && cur.postId)
      return { status: 'exists', postId: cur.postId };
    const stale = now - Number(cur.claimedAt ?? 0) > CLAIM_TIMEOUT_MS;
    if (cur.state === 'creating' && !stale) return { status: 'in-progress' };
    await store.hSet(key, { state: 'creating', claimedAt: String(now) });
  }
  try {
    const postId = await createPost();
    await store.hSet(key, { state: 'done', postId });
    return { status: 'created', postId };
  } catch (error) {
    await store.hSet(key, { state: 'failed' });
    throw error;
  }
}
