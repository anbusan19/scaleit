import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from './memoryStore.ts';
import { allowRequest } from './rateLimit.ts';

test('allows up to the limit then blocks within a window', async () => {
  const s = createMemoryStore();
  const t = 120_000;
  for (let i = 0; i < 3; i++) assert.ok(await allowRequest(s, 'u', t, 3));
  assert.ok(!(await allowRequest(s, 'u', t, 3)));
});

test('window resets and users are independent', async () => {
  const s = createMemoryStore();
  for (let i = 0; i < 4; i++) await allowRequest(s, 'u', 120_000, 3);
  assert.ok(await allowRequest(s, 'u', 180_000, 3));
  assert.ok(await allowRequest(s, 'other', 120_000, 3));
});
