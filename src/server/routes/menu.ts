import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { ensureTodaysPost } from '../core/post';

export const menu = new Hono();

/** Moderator-only fallback (restricted by `forUserType` in devvit.json). */
menu.post('/create-daily', async (c) => {
  try {
    const result = await ensureTodaysPost();
    if (result.status === 'in-progress') {
      return c.json<UiResponse>(
        { showToast: 'A post is already being created. Try again shortly.' },
        200
      );
    }
    if (result.status === 'exists') {
      return c.json<UiResponse>(
        {
          showToast: "Today's post already exists.",
          navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${result.postId}`,
        },
        200
      );
    }
    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${result.postId}`,
      },
      200
    );
  } catch (error) {
    console.error(
      'Manual create failed:',
      error instanceof Error ? error.message : 'unknown'
    );
    return c.json<UiResponse>(
      { showToast: 'Failed to create the daily post' },
      400
    );
  }
});
