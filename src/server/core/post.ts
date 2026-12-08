import { reddit } from '@devvit/web/server';
import { SCHEMA_VERSION } from '../../shared/types.ts';
import { challengeNumber, utcDate } from '../services/daily.ts';
import { devvitStore } from '../services/devvitStore.ts';
import { ensureDailyPost, type EnsureResult } from '../services/posts.ts';

/** postData is visible to clients: challenge ID and schema version only, never answers. */
export async function createDailyPost(date: string): Promise<string> {
  const number = String(challengeNumber(date)).padStart(3, '0');
  const post = await reddit.submitCustomPost({
    title: `ScaleIt — Daily Challenge #${number}`,
    postData: { challengeId: date, v: SCHEMA_VERSION },
  });
  return post.id;
}

export function ensureTodaysPost(): Promise<EnsureResult> {
  const date = utcDate();
  return ensureDailyPost(devvitStore, date, () => createDailyPost(date));
}
