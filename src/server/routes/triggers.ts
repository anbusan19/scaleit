import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { ensureTodaysPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const result = await ensureTodaysPost();
    return c.json<TriggerResponse>(
      { status: 'success', message: `Daily post: ${result.status}` },
      200
    );
  } catch (error) {
    console.error(
      'Install post failed:',
      error instanceof Error ? error.message : 'unknown'
    );
    return c.json<TriggerResponse>(
      { status: 'error', message: 'Failed to create post' },
      400
    );
  }
});
