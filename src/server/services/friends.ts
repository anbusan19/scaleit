import { keys, type Store } from './store.ts';
import {
  FRIEND_LIMITS,
  isUsername,
  type FriendsState,
} from '../../shared/types.ts';
import { GameError, type Identity } from './session.ts';

/** Looks up a Reddit account by username; null when it does not exist. */
export type ResolveUser = (
  username: string
) => Promise<{ userId: string; username: string } | null>;

const lower = (s: string) => s.toLowerCase();

function findByName(
  hash: Record<string, string>,
  username: string
): [string, string] | null {
  const hit = Object.entries(hash).find(
    ([, n]) => lower(n) === lower(username)
  );
  return hit ?? null;
}

const names = (h: Record<string, string>) =>
  Object.values(h).sort((a, b) => lower(a).localeCompare(lower(b)));

export async function getFriends(
  store: Store,
  userId: string
): Promise<FriendsState> {
  const [f, i, o] = await Promise.all([
    store.hGetAll(keys.friends(userId)),
    store.hGetAll(keys.friendsIn(userId)),
    store.hGetAll(keys.friendsOut(userId)),
  ]);
  return { friends: names(f), incoming: names(i), outgoing: names(o) };
}

/** Ids of the caller's friends plus the caller, for the friends boards. */
export async function friendIds(
  store: Store,
  userId: string
): Promise<Set<string>> {
  const f = await store.hGetAll(keys.friends(userId));
  return new Set([userId, ...Object.keys(f)]);
}

async function link(
  store: Store,
  a: Identity,
  b: { userId: string; username: string }
) {
  await Promise.all([
    store.hSet(keys.friends(a.userId), { [b.userId]: b.username }),
    store.hSet(keys.friends(b.userId), { [a.userId]: a.username }),
    store.hDel(keys.friendsIn(a.userId), [b.userId]),
    store.hDel(keys.friendsOut(a.userId), [b.userId]),
    store.hDel(keys.friendsIn(b.userId), [a.userId]),
    store.hDel(keys.friendsOut(b.userId), [a.userId]),
  ]);
}

function validName(username: unknown): string {
  if (!isUsername(username))
    throw new GameError(400, 'Enter a valid Reddit username.');
  return username;
}

export async function sendRequest(
  store: Store,
  resolve: ResolveUser,
  me: Identity,
  rawName: unknown
): Promise<FriendsState> {
  const username = validName(rawName);
  if (lower(username) === lower(me.username)) {
    throw new GameError(400, 'You cannot add yourself.');
  }
  const target = await resolve(username);
  if (!target) throw new GameError(400, 'No Reddit user with that name.');
  if (target.userId === me.userId)
    throw new GameError(400, 'You cannot add yourself.');

  const mine = await store.hGetAll(keys.friends(me.userId));
  if (mine[target.userId]) return getFriends(store, me.userId);

  // They already asked me: asking back accepts.
  const incoming = await store.hGetAll(keys.friendsIn(me.userId));
  if (incoming[target.userId]) {
    if (Object.keys(mine).length >= FRIEND_LIMITS.friends) {
      throw new GameError(409, 'Your friends list is full.');
    }
    await link(store, me, target);
    return getFriends(store, me.userId);
  }

  const outgoing = await store.hGetAll(keys.friendsOut(me.userId));
  if (outgoing[target.userId]) return getFriends(store, me.userId);
  if (Object.keys(outgoing).length >= FRIEND_LIMITS.outgoing) {
    throw new GameError(
      409,
      'Too many pending requests. Wait for answers first.'
    );
  }
  const theirIncoming = await store.hGetAll(keys.friendsIn(target.userId));
  if (Object.keys(theirIncoming).length >= FRIEND_LIMITS.incoming) {
    throw new GameError(409, 'That player has too many pending requests.');
  }
  await Promise.all([
    store.hSet(keys.friendsOut(me.userId), {
      [target.userId]: target.username,
    }),
    store.hSet(keys.friendsIn(target.userId), { [me.userId]: me.username }),
  ]);
  return getFriends(store, me.userId);
}

export async function answerRequest(
  store: Store,
  me: Identity,
  rawName: unknown,
  accept: boolean
): Promise<FriendsState> {
  const username = validName(rawName);
  const incoming = await store.hGetAll(keys.friendsIn(me.userId));
  const hit = findByName(incoming, username);
  if (!hit) return getFriends(store, me.userId);
  const [id, name] = hit;
  if (accept) {
    const mine = await store.hGetAll(keys.friends(me.userId));
    if (Object.keys(mine).length >= FRIEND_LIMITS.friends) {
      throw new GameError(409, 'Your friends list is full.');
    }
    await link(store, me, { userId: id, username: name });
  } else {
    await Promise.all([
      store.hDel(keys.friendsIn(me.userId), [id]),
      store.hDel(keys.friendsOut(id), [me.userId]),
    ]);
  }
  return getFriends(store, me.userId);
}

export async function cancelRequest(
  store: Store,
  me: Identity,
  rawName: unknown
): Promise<FriendsState> {
  const username = validName(rawName);
  const hit = findByName(
    await store.hGetAll(keys.friendsOut(me.userId)),
    username
  );
  if (hit) {
    await Promise.all([
      store.hDel(keys.friendsOut(me.userId), [hit[0]]),
      store.hDel(keys.friendsIn(hit[0]), [me.userId]),
    ]);
  }
  return getFriends(store, me.userId);
}

export async function removeFriend(
  store: Store,
  me: Identity,
  rawName: unknown
): Promise<FriendsState> {
  const username = validName(rawName);
  const hit = findByName(
    await store.hGetAll(keys.friends(me.userId)),
    username
  );
  if (hit) {
    await Promise.all([
      store.hDel(keys.friends(me.userId), [hit[0]]),
      store.hDel(keys.friends(hit[0]), [me.userId]),
    ]);
  }
  return getFriends(store, me.userId);
}
