/** Narrow Redis surface used by game services (lets tests use an in-memory fake). */
export interface Store {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string, opts?: { nx?: boolean }): Promise<unknown>;
  hGet(key: string, field: string): Promise<string | undefined>;
  hGetAll(key: string): Promise<Record<string, string>>;
  /** Returns 1 if the field was newly written, 0 if it already existed. */
  hSetNX(key: string, field: string, value: string): Promise<number>;
  hSet(key: string, fields: Record<string, string>): Promise<unknown>;
  hDel(key: string, fields: string[]): Promise<unknown>;
  zAdd(
    key: string,
    member: { member: string; score: number }
  ): Promise<unknown>;
  zScore(key: string, member: string): Promise<number | undefined>;
  zCard(key: string): Promise<number>;
  /** Rank-based range, highest score first. */
  zRangeDesc(
    key: string,
    start: number,
    stop: number
  ): Promise<{ member: string; score: number }[]>;
  expire(key: string, seconds: number): Promise<unknown>;
  incrBy(key: string, by: number): Promise<number>;
}

export const RETENTION_SECONDS = 90 * 24 * 60 * 60;

export const keys = {
  daily: (date: string) => `daily:${date}`,
  post: (date: string) => `post:${date}`,
  session: (date: string, userId: string) => `session:${date}:${userId}`,
  leaderboard: (date: string) => `leaderboard:${date}`,
  names: (date: string) => `names:${date}`,
  profile: (userId: string) => `profile:${userId}`,
  friends: (userId: string) => `friends:${userId}`,
  friendsIn: (userId: string) => `friends:in:${userId}`,
  friendsOut: (userId: string) => `friends:out:${userId}`,
  rate: (userId: string, window: number) => `rate:${userId}:${window}`,
};
