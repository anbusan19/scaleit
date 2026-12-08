import { Hono } from 'hono';
import { ensureTodaysPost } from '../core/post';

export const scheduler = new Hono();

scheduler.post('/daily-post', async (c) => {
  try {
    const result = await ensureTodaysPost();
    return c.json({ status: 'success', result }, 200);
  } catch (error) {
    console.error(
      'Daily post failed:',
      error instanceof Error ? error.message : 'unknown'
    );
    return c.json(
      { status: 'error', message: 'Failed to create daily post' },
      500
    );
  }
});
