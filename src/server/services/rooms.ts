import { PUZZLES } from '../catalog/puzzles.ts';
import { keys, type Store } from './store.ts';
import {
  GameError,
  buildReveal,
  publicRound,
  puzzleFor,
  type Identity,
} from './session.ts';
import { totalScore } from './scoring.ts';
import {
  ROUND_COUNT,
  isRatio,
  isRequestId,
  isRoundIndex,
} from '../../shared/validation.ts';
import {
  ROOM_CODE_RE,
  ROOM_LIMITS,
  isUsername,
  type PlayState,
  type RoomKind,
  type RoomPlayer,
  type RoomsList,
  type RoomSummary,
  type RoomView,
  type RoundReveal,
} from '../../shared/types.ts';

export const ROOM_TTL = 7 * 24 * 60 * 60;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const rk = {
  room: (c: string) => `room:${c}`,
  players: (c: string) => `room:${c}:players`,
  scores: (c: string) => `room:${c}:scores`,
  play: (c: string, u: string) => `room:${c}:play:${u}`,
  ready: (c: string) => `room:${c}:ready`,
  live: (c: string, u: string) => `room:${c}:live:${u}`,
  mine: (u: string) => `rooms:${u}`,
  invites: (u: string) => `rooms:in:${u}`,
};

export function normalizeCode(v: unknown): string {
  const code = typeof v === 'string' ? v.trim().toUpperCase() : '';
  if (!ROOM_CODE_RE.test(code)) {
    throw new GameError(400, 'Room codes are five letters or numbers.');
  }
  return code;
}

function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

const newCode = (rand: () => number) =>
  Array.from(
    { length: 5 },
    () => CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)]
  ).join('');

async function expireRoom(store: Store, code: string, userIds: string[]) {
  await Promise.all([
    store.expire(rk.room(code), ROOM_TTL),
    store.expire(rk.players(code), ROOM_TTL),
    store.expire(rk.scores(code), ROOM_TTL),
    ...userIds.map((u) => store.expire(rk.play(code, u), ROOM_TTL)),
  ]);
}

export async function loadRoom(store: Store, code: string) {
  const room = await store.hGetAll(rk.room(code));
  if (!room.kind) throw new GameError(404, 'No room with that code.');
  return room;
}

export function puzzleIds(room: Record<string, string>): string[] {
  const ids: string[] = [];
  for (let i = 0; room[`p${i}`]; i++) ids.push(room[`p${i}`] as string);
  return ids;
}

function parsePlay(hash: Record<string, string>): RoundReveal[] {
  const out: RoundReveal[] = [];
  for (let i = 0; hash[`r${i}`]; i++)
    out.push(JSON.parse(hash[`r${i}`] as string) as RoundReveal);
  return out;
}

function toPlayState(
  code: string,
  room: Record<string, string>,
  reveals: RoundReveal[]
): PlayState {
  return {
    id: code,
    mode: 'room',
    rounds: puzzleIds(room).map((id, i) => publicRound(id, i)),
    reveals,
    complete: reveals.length >= ROUND_COUNT,
    totalScore: totalScore(reveals.map((r) => r.score)),
    maxRounds: ROUND_COUNT,
  };
}

export async function createRoom(
  store: Store,
  who: Identity,
  req: unknown,
  rand: () => number = Math.random
): Promise<RoomView> {
  const r = (typeof req === 'object' && req !== null ? req : {}) as {
    kind?: unknown;
    invite?: unknown;
    live?: unknown;
  };
  if (r.kind !== 'room' && r.kind !== 'duel')
    throw new GameError(400, 'Choose a room or a duel.');
  const kind: RoomKind = r.kind;

  const mine = await store.hGetAll(rk.mine(who.userId));
  if (Object.keys(mine).length >= ROOM_LIMITS.perUser)
    throw new GameError(
      409,
      'You have too many open rooms. They expire after 7 days.'
    );

  let invitee: [string, string] | null = null;
  if (kind === 'duel') {
    if (!isUsername(r.invite))
      throw new GameError(400, 'Pick a friend to duel.');
    const invite = r.invite.toLowerCase();
    const friends = await store.hGetAll(keys.friends(who.userId));
    invitee =
      Object.entries(friends).find(([, n]) => n.toLowerCase() === invite) ??
      null;
    if (!invitee)
      throw new GameError(400, 'Duels are with friends. Add them first.');
    const inbox = await store.hGetAll(rk.invites(invitee[0]));
    if (Object.keys(inbox).length >= ROOM_LIMITS.inbox)
      throw new GameError(409, 'That player has too many pending duels.');
  }

  let code = '';
  for (let i = 0; i < 8 && !code; i++) {
    const candidate = newCode(rand);
    if ((await store.hSetNX(rk.room(candidate), 'kind', kind)) === 1)
      code = candidate;
  }
  if (!code) throw new GameError(409, 'Could not create a room. Try again.');

  const fields: Record<string, string> = {
    host: who.userId,
    hostName: who.username,
    created: String(Date.now()),
    max: String(kind === 'duel' ? 2 : ROOM_LIMITS.players),
  };
  shuffle(PUZZLES, rand)
    .slice(0, ROUND_COUNT)
    .forEach((p, i) => (fields[`p${i}`] = p.id));
  if (kind === 'duel' && r.live === true) fields.live = '1';
  if (invitee) {
    fields.invitee = invitee[0];
    fields.inviteeName = invitee[1];
  }
  await store.hSet(rk.room(code), fields);
  await store.hSet(rk.players(code), { [who.userId]: who.username });
  await store.hSet(rk.mine(who.userId), { [code]: kind });
  if (invitee)
    await store.hSet(rk.invites(invitee[0]), { [code]: who.username });
  await expireRoom(store, code, [who.userId]);
  await store.expire(rk.mine(who.userId), ROOM_TTL);
  if (invitee) await store.expire(rk.invites(invitee[0]), ROOM_TTL);
  return getRoom(store, who, code);
}

export async function joinRoom(
  store: Store,
  who: Identity,
  rawCode: unknown
): Promise<RoomView> {
  const code = normalizeCode(rawCode);
  const room = await loadRoom(store, code);
  const players = await store.hGetAll(rk.players(code));
  if (players[who.userId]) return getRoom(store, who, code);
  if (room.kind === 'duel') {
    if (room.invitee !== who.userId)
      throw new GameError(403, 'This duel is between two friends.');
    if (room.declined) throw new GameError(409, 'This duel was declined.');
  }
  if (Object.keys(players).length >= Number(room.max))
    throw new GameError(409, 'That room is full.');
  const mine = await store.hGetAll(rk.mine(who.userId));
  if (Object.keys(mine).length >= ROOM_LIMITS.perUser)
    throw new GameError(
      409,
      'You have too many open rooms. They expire after 7 days.'
    );
  await store.hSet(rk.players(code), { [who.userId]: who.username });
  await store.hSet(rk.mine(who.userId), { [code]: room.kind as string });
  await store.expire(rk.mine(who.userId), ROOM_TTL);
  await store.hDel(rk.invites(who.userId), [code]);
  return getRoom(store, who, code);
}

export async function declineDuel(
  store: Store,
  who: Identity,
  rawCode: unknown
): Promise<RoomsList> {
  const code = normalizeCode(rawCode);
  const room = await loadRoom(store, code);
  const players = await store.hGetAll(rk.players(code));
  if (
    room.kind === 'duel' &&
    room.invitee === who.userId &&
    !players[who.userId]
  ) {
    await store.hSet(rk.room(code), { declined: '1' });
  }
  await store.hDel(rk.invites(who.userId), [code]);
  return getMyRooms(store, who);
}

export async function getRoom(
  store: Store,
  who: Identity,
  rawCode: unknown
): Promise<RoomView> {
  const code = normalizeCode(rawCode);
  const room = await loadRoom(store, code);
  const players = await store.hGetAll(rk.players(code));
  const joined = Boolean(players[who.userId]);
  const max = Number(room.max);
  const kind = room.kind as RoomKind;
  const invitedMe = kind === 'duel' && room.invitee === who.userId;
  const base = {
    code,
    kind,
    live: room.live === '1',
    host: room.hostName ?? 'unknown',
    hostIsMe: room.host === who.userId,
    playerCount: Object.keys(players).length,
    max,
    joined,
    declined: Boolean(room.declined),
  };
  if (!joined) {
    return {
      ...base,
      players: [],
      canJoin:
        !room.declined &&
        base.playerCount < max &&
        (kind === 'room' || invitedMe),
      you: null,
      outcome: null,
    };
  }

  const scores = await store.zRangeDesc(rk.scores(code), 0, 99);
  const scoreOf = new Map(scores.map((s) => [s.member, s.score]));
  const myDone = scoreOf.has(who.userId);
  const plays = await Promise.all(
    Object.keys(players).map(async (id) => ({
      id,
      reveals: parsePlay(await store.hGetAll(rk.play(code, id))),
    }))
  );
  const list: RoomPlayer[] = plays.map(({ id, reveals }) => ({
    username: players[id] as string,
    isMe: id === who.userId,
    status: scoreOf.has(id) ? 'finished' : 'playing',
    rounds: reveals.length,
    score: myDone || id === who.userId ? (scoreOf.get(id) ?? null) : null,
  }));
  if (kind === 'duel' && room.invitee && !players[room.invitee]) {
    list.push({
      username: room.inviteeName ?? 'friend',
      isMe: false,
      status: 'invited',
      rounds: 0,
      score: null,
    });
  }
  list.sort(
    (a, b) =>
      (b.score ?? -1) - (a.score ?? -1) || a.username.localeCompare(b.username)
  );

  const myReveals = plays.find((p) => p.id === who.userId)?.reveals ?? [];
  let outcome: RoomView['outcome'] = null;
  if (kind === 'duel' && myDone && scoreOf.size >= 2) {
    const mine = scoreOf.get(who.userId) ?? 0;
    const theirs = [...scoreOf].find(([id]) => id !== who.userId)?.[1] ?? 0;
    outcome = mine > theirs ? 'win' : mine < theirs ? 'lose' : 'tie';
  }
  return {
    ...base,
    players: list,
    canJoin: false,
    you: toPlayState(code, room, myReveals),
    outcome,
  };
}

export async function submitRoomGuess(
  store: Store,
  who: Identity,
  rawCode: unknown,
  req: unknown
): Promise<{ reveal: RoundReveal; state: PlayState }> {
  const code = normalizeCode(rawCode);
  const r = (typeof req === 'object' && req !== null ? req : {}) as {
    roundIndex?: unknown;
    ratio?: unknown;
    requestId?: unknown;
  };
  if (!isRoundIndex(r.roundIndex)) throw new GameError(400, 'Invalid round');
  if (!isRequestId(r.requestId)) throw new GameError(400, 'Invalid request id');

  const room = await loadRoom(store, code);
  if (!(await store.hGet(rk.players(code), who.userId)))
    throw new GameError(403, 'Join the room first.');

  const key = rk.play(code, who.userId);
  const idx = r.roundIndex;
  const round = puzzleFor(puzzleIds(room)[idx] as string);
  const existing = await store.hGetAll(key);
  if (!existing[`r${idx}`]) {
    if (idx > 0 && !existing[`r${idx - 1}`])
      throw new GameError(409, 'Rounds must be played in order');
    if (!isRatio(r.ratio, round.minRatio, round.maxRatio))
      throw new GameError(400, 'Ratio out of range');
    await store.hSetNX(
      key,
      `r${idx}`,
      JSON.stringify(buildReveal(round, idx, r.ratio))
    );
  }
  const reveals = parsePlay(await store.hGetAll(key));
  const reveal = reveals[idx];
  if (!reveal) throw new GameError(409, 'Rounds must be played in order');
  const state = toPlayState(code, room, reveals);
  if (state.complete) {
    await store.zAdd(rk.scores(code), {
      member: who.userId,
      score: state.totalScore,
    });
    await expireRoom(store, code, [who.userId]);
  }
  return { reveal, state };
}

export async function getMyRooms(
  store: Store,
  who: Identity
): Promise<RoomsList> {
  const [mine, inbox] = await Promise.all([
    store.hGetAll(rk.mine(who.userId)),
    store.hGetAll(rk.invites(who.userId)),
  ]);
  const rooms: RoomSummary[] = [];
  for (const [code, kind] of Object.entries(mine)) {
    const room = await store.hGetAll(rk.room(code));
    if (!room.kind) continue; // expired
    const [players, mineScore] = await Promise.all([
      store.hGetAll(rk.players(code)),
      store.zScore(rk.scores(code), who.userId),
    ]);
    rooms.push({
      code,
      kind: kind === 'duel' ? 'duel' : 'room',
      live: room.live === '1',
      host: room.hostName ?? 'unknown',
      hostIsMe: room.host === who.userId,
      playerCount: Object.keys(players).length,
      done: mineScore !== undefined,
    });
  }
  rooms.sort((a, b) => a.code.localeCompare(b.code));
  const invites: RoomsList['invites'] = [];
  for (const [code, from] of Object.entries(inbox)) {
    const room = await store.hGetAll(rk.room(code));
    if (room.kind === 'duel' && !room.declined)
      invites.push({ code, from, live: room.live === '1' });
  }
  return { rooms, invites };
}
