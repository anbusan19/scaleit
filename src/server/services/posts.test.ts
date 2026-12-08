import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import { ensureDailyPost } from './posts.ts';

test('duplicate invocations create exactly one post', async () => {
  const store = createMemoryStore();
  let calls = 0;
  const create = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 5));
    return `t3_post${calls}`;
  };
  const results = await Promise.all([
    ensureDailyPost(store, '2026-12-08', create),
    ensureDailyPost(store, '2026-12-08', create),
  ]);
  assert.equal(calls, 1);
  assert.deepEqual(results.map((r) => r.status).sort(), [
    'created',
    'in-progress',
  ]);
  const again = await ensureDailyPost(store, '2026-12-08', create);
  assert.deepEqual(again, { status: 'exists', postId: 't3_post1' });
  assert.equal(calls, 1);
});

test('failed creation can be retried', async () => {
  const store = createMemoryStore();
  await assert.rejects(
    ensureDailyPost(store, '2026-12-09', async () => {
      throw new Error('boom');
    })
  );
  const r = await ensureDailyPost(store, '2026-12-09', async () => 't3_ok');
  assert.deepEqual(r, { status: 'created', postId: 't3_ok' });
});

test('stale in-progress claim is retried, fresh one is not', async () => {
  const store = createMemoryStore();
  const t0 = 1_000_000;
  await store.hSetNX('post:2026-12-10', 'state', 'creating');
  await store.hSet('post:2026-12-10', { claimedAt: String(t0) });
  assert.equal(
    (await ensureDailyPost(store, '2026-12-10', async () => 'x', t0 + 1000))
      .status,
    'in-progress'
  );
  assert.equal(
    (
      await ensureDailyPost(
        store,
        '2026-12-10',
        async () => 't3_new',
        t0 + 10 * 60 * 1000
      )
    ).status,
    'created'
  );
});
