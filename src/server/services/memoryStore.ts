import type { Store } from './store.ts';

/** In-memory Store for unit tests. */
export function createMemoryStore(): Store {
  const strings = new Map<string, string>();
  const hashes = new Map<string, Map<string, string>>();
  const zsets = new Map<string, Map<string, number>>();
  const h = (k: string) => {
    let m = hashes.get(k);
    if (!m) hashes.set(k, (m = new Map()));
    return m;
  };
  const z = (k: string) => {
    let m = zsets.get(k);
    if (!m) zsets.set(k, (m = new Map()));
    return m;
  };
  return {
    async get(k) {
      return strings.get(k);
    },
    async set(k, v, opts) {
      if (opts?.nx && strings.has(k)) return '';
      strings.set(k, v);
      return 'OK';
    },
    async hGet(k, f) {
      return hashes.get(k)?.get(f);
    },
    async hGetAll(k) {
      return Object.fromEntries(hashes.get(k) ?? []);
    },
    async hSetNX(k, f, v) {
      const m = h(k);
      if (m.has(f)) return 0;
      m.set(f, v);
      return 1;
    },
    async hSet(k, fields) {
      const m = h(k);
      for (const [f, v] of Object.entries(fields)) m.set(f, v);
      return Object.keys(fields).length;
    },
    async hDel(k, fields) {
      const m = hashes.get(k);
      let n = 0;
      for (const f of fields) if (m?.delete(f)) n++;
      return n;
    },
    async zAdd(k, { member, score }) {
      z(k).set(member, score);
      return 1;
    },
    async zScore(k, m) {
      return zsets.get(k)?.get(m);
    },
    async zCard(k) {
      return zsets.get(k)?.size ?? 0;
    },
    async zRangeDesc(k, start, stop) {
      const all = [...(zsets.get(k) ?? [])]
        .map(([member, score]) => ({ member, score }))
        .sort((a, b) => b.score - a.score || a.member.localeCompare(b.member));
      return all.slice(start, stop < 0 ? undefined : stop + 1);
    },
    async expire() {
      return undefined;
    },
    async incrBy(k, n) {
      const v = Number(strings.get(k) ?? 0) + n;
      strings.set(k, String(v));
      return v;
    },
  };
}
