import { redis } from '@devvit/web/server';
import type { Store } from './store.ts';

/** Adapts Devvit's Redis client to the narrow Store interface. */
export const devvitStore: Store = {
  get: (k) => redis.get(k),
  set: (k, v, opts) => redis.set(k, v, opts?.nx ? { nx: true } : undefined),
  hGet: (k, f) => redis.hGet(k, f),
  hGetAll: (k) => redis.hGetAll(k),
  hSetNX: (k, f, v) => redis.hSetNX(k, f, v),
  hSet: (k, fields) => redis.hSet(k, fields),
  hDel: (k, fields) => redis.hDel(k, fields),
  zAdd: (k, m) => redis.zAdd(k, m),
  zScore: (k, m) => redis.zScore(k, m),
  zCard: (k) => redis.zCard(k),
  zRangeDesc: (k, start, stop) =>
    redis.zRange(k, start, stop, { by: 'rank', reverse: true }),
  expire: (k, s) => redis.expire(k, s),
  incrBy: (k, n) => redis.incrBy(k, n),
};
