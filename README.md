# ScaleIt

**How big is your world?**

ScaleIt is a daily visual size-estimation game that runs inside Reddit posts, built with Devvit Web. Two real-world objects stand on a shared baseline. One is fixed; you drag a slider until the other looks the right size, lock in, and see how close you were. Five rounds, 500 points, and a new challenge every day.

![ScaleIt: space on one side, nature on the other](marketing/banners/banner-strip-5x1.png)

Built for Reddit's Game of the Day Hackathon 2026. App name: `scaleit-daily`.

## Status

Implemented and unit-tested (77 tests): scoring, daily selection, sessions, leaderboards, streaks, rate limiting, daily-post claim logic, practice and endless runs, friends, rooms, duels and live duels.

Verified on Reddit in a private playtest subreddit: the daily post, round flow and home screen. **Not yet verified on Reddit:** scheduler timing, two-account play and realtime duels, and mobile. Planned and not built: archives and weekly boards.

## Gameplay

1. Open the daily post and tap Play.
2. See a fixed reference object and an adjustable target, both on the same baseline.
3. Drag the slider (or use the +/- controls) to resize the target. The reference never changes.
4. Lock in. The game reveals the real size, your percentage error, a short fact with its source, and a score out of 100.
5. After five rounds you get a score out of 500 and your rank.

Example: a 1.8 m adult human next to a giraffe with a representative height of 5.5 m. The correct ratio is about 3.06. The target starts at a neutral size, never at its real size.

Everyone gets the same five rounds each day. There is no timer, no lives and no AI, and nothing forces you to be social. A first-time player can finish the whole game alone.

### Modes

| Mode | What it is |
|---|---|
| Daily | The same five rounds for everyone, one ranked attempt a day |
| Practice | Five random rounds, unranked, replayable |
| Endless | Keeps going until a round scores under 50; best run goes on an all-time board |
| Rooms | Share a code and play the same five rounds with friends, with a room board |
| Duels | Challenge a friend to the same five rounds; there is also a live version on a shared clock |

The home screen offers Play, Leaderboard and Friends. The in-app hub lists every mode, with the leaderboard and a menu (Friends, About, Settings) in the header.

![Modes](marketing/images/03-modes.png)

## Scoring

```ts
export function scoreRound(guess: number, actual: number): number {
  if (!Number.isFinite(guess) || guess <= 0 || actual <= 0) throw new Error('Invalid ratio');
  const error = Math.abs(Math.log(guess / actual));
  const tolerance = Math.log(1.02);
  return Math.max(0, Math.min(100,
    Math.round(100 * (1 - Math.max(0, error - tolerance) / Math.log(2)))));
}
```

A guess within about 2% earns 100. Over- and underestimates by reciprocal factors score the same, and being off by 2x scores 0. Grades: 80 and up is Excellent (within about 17%), 50 to 79 is Close (within about 44%), under 50 is Way off. All scoring happens on the server. Equal totals share a rank, and there is no speed tiebreaker (live duels are the one exception, described below).

The slider is logarithmic so it stays precise across size ranges:

```ts
const ratio = minRatio * Math.pow(maxRatio / minRatio, sliderValue / 1000);
```

![Reveal](marketing/images/05-reveal.png)

## Design

A flat, editorial look: warm neutral background, pastel category colors, a periwinkle reference object and a peach adjustable one. No gradients or glow. Four themes rotate daily (Sunday Morning, Botanical, Soft Retro, Daydream), plus a light/dark switch. The home screens are ordered-dither (Bayer 4x4) pixel scenes: a valley with snow mountains by day, and a black hole, Andromeda and planets by night. Typography is Google Sans and Geist Mono, bundled locally (SIL OFL). Icons are Lucide.

Silhouettes are rendered with one common camera scale for both objects, so the ratio between them is always true. In the reveal, your guess is a dashed outline over the real size.

## Architecture

```mermaid
flowchart TD
  A[Reddit post] --> B[React webview]
  B -->|same-origin /api| C[Devvit server / Hono]
  C --> D[Server-only catalog and scoring]
  C --> E[Devvit Redis]
  F[Devvit Scheduler] --> C
  C --> G[Reddit API: custom posts]
  C -. realtime nudges .-> B
```

| Layer | Technology |
|---|---|
| Client | React 19, TypeScript, Vite, Tailwind CSS 4, SVG and canvas |
| Server | Devvit Web, Hono JSON routes under `/api` |
| Persistence | Devvit Redis |
| Daily posts | Devvit Scheduler (daily 00:00 UTC) and Reddit custom posts |
| Identity | Authenticated Devvit server context, never client-supplied |
| Hosting | Reddit Developer Platform |

The answer catalog lives only in the server bundle. Answers reach the client only after a round is locked. The app makes no external requests.

![Architecture](marketing/images/07-architecture.png)

### Repository layout

```text
devvit.json            app config: entrypoints, scheduler, menu, permissions
assets/icon.png        app icon
src/client/            React app (game.html, splash.html, board.html, rooms.html)
  screens/             Daily, Play, Round, Results, Leaderboard, Friends, Rooms, LiveDuel, About, Settings
  components/          ScaleCanvas, RatioSlider, dither scenes, header, theme controls
src/server/
  catalog/             23 objects and 77 curated puzzles (server only)
  services/            daily, session, scoring, leaderboard, runs, friends, rooms, live, posts, rate limit
  routes/              api, scheduler, menu, triggers
src/shared/            types, validation, ratio math, layout, themes
marketing/             submission images, banners, icon source
```

## Content

Each object has an ID, name, silhouette, measured axis (height or width), representative dimension in meters, a source URL and a note on which value was used. Dimensions are typical values; animals and people vary, and building heights depend on whether spires count. Each puzzle states the value it used, and links its source on the reveal. Silhouettes are original vector artwork. See `ASSET_LICENSES.md`.

The daily puzzle is chosen deterministically from the curated pairs by UTC date, and the five-round snapshot is stored on first creation so a deploy cannot change a puzzle in progress.

## API

All public routes live under `/api`. Identity and post context come from Devvit, never from the request body.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/game` | Current challenge, public round data and saved progress |
| POST | `/api/game/start` | Create or resume the ranked session |
| POST | `/api/game/guess` | Validate and lock one round; returns the reveal |
| GET | `/api/game/results` | Completed session and community stats |
| GET | `/api/leaderboard?board=daily\|endless&scope=all\|friends` | Rankings (scores only); `friends` limits to you and your friends |
| GET | `/api/friends` | Friends, incoming and outgoing requests |
| POST | `/api/friends/{request\|accept\|decline\|cancel\|remove}` | Manage friends by Reddit username (limits: 100 friends, 50 incoming, 30 outgoing) |
| GET | `/api/rooms` | Your rooms and pending duel invites |
| POST | `/api/rooms` | Create a room or a duel with a friend |
| GET | `/api/rooms/{code}` | Room lobby; other players' scores stay hidden until you finish |
| POST | `/api/rooms/{code}/join` | Join by code, or accept a duel invite |
| POST | `/api/rooms/{code}/decline` | Decline a duel invite |
| POST | `/api/rooms/{code}/guess` | Lock a round in a room (server-scored, in order, idempotent) |
| GET | `/api/rooms/{code}/live` | Live duel state: phase, shared clock, finished-round results |
| POST | `/api/rooms/{code}/ready` | Mark yourself ready; the duel starts 4 s after both are ready |
| POST | `/api/rooms/{code}/live-guess` | Lock a round in a live duel (server-timed and idempotent) |
| GET | `/api/run/:mode` | Current practice or endless run |
| POST | `/api/run/:mode/start` | Start a run |
| POST | `/api/run/:mode/guess` | Lock one round of a run |
| GET | `/api/profile` | Streak and summary |
| POST | `/internal/scheduler/daily-post` | Scheduled post creation (not a client endpoint) |
| POST | `/internal/menu/create-daily` | Moderator menu action to create or recover the daily post |

Guess request: `{ "challengeId": "2026-12-08", "roundIndex": 0, "ratio": 3.1, "requestId": "unique-id" }`. The response carries the accepted guess, actual ratio and dimension, score, fact, source URL and completion state, and never any future answer. A repeated submission returns the saved reveal rather than changing the score. Out-of-order rounds, invalid ratios and expired challenges are rejected.

## Redis model

| Key pattern | Value |
|---|---|
| `daily:{date}` | Immutable puzzle snapshot |
| `post:{date}` | Daily post ID and creation state |
| `session:{date}:{userId}` | Round progress and accepted guesses |
| `friends:{userId}`, `friends:in:{userId}`, `friends:out:{userId}` | Friends, incoming and outgoing requests |
| `room:{code}` and `room:{code}:*` | Room settings, members, scores, per-player rounds, live-duel state (7-day expiry) |
| `rooms:{userId}`, `rooms:in:{userId}` | A player's rooms and pending duel invites |
| `leaderboard:{date}` | Sorted set of completed totals |
| `profile:{userId}` | Last completed date, current and best streak |

Redis is isolated per subreddit installation, so leaderboards are scoped to the community, not all of Reddit. Answers are never stored client-side.

## Fair play and privacy

- Server-only scoring, sequential round validation, one ranked session per user per day.
- Rate limiting on requests, and input validation everywhere.
- No personal data beyond the Reddit identity and game progress. No tracking, no external requests, no payments.
- Players can still look up real sizes or share answers outside the game; there is no claim of perfect anti-cheat.

## Getting started

Requires Node.js 24 or newer.

```bash
npm install
npm run dev          # devvit playtest on your test subreddit
npm run build
npm run test:types   # type-check
npm run lint
npm run test:unit    # 77 tests
```

Backend features (Redis, the scheduler, realtime and posts) must be tested on Reddit, not only in a local browser. To publish, run `npx devvit publish` (add `--public` for a public listing); Reddit reviews apps that create custom posts before they go live.

## Credits

- Silhouettes: original artwork.
- Typography: Google Sans and Geist Mono (SIL Open Font License). Icons: Lucide (ISC).
- Scaffold: the official Reddit Devvit React template (BSD-3-Clause).
- Object sizes: typical values from public references, linked on each reveal. See `ASSET_LICENSES.md`.

## Live duels

A live duel is a duel with `live: true`. Both friends play the same five rounds on one clock: 20 s to answer, then a 7 s reveal. A round closes early when both have answered; an unanswered round scores 0. The server owns all timing: the schedule is derived from the start time and the recorded, timestamped answers (`computeTimeline` in `src/server/services/live.ts`), so no timers or background jobs are needed. A 1 s grace covers an answer sent at the buzzer without moving the schedule. Opponent answers stay hidden until a round closes. Clients correct for clock offset using the server time returned with every state. Realtime messages on the `duel_{code}` channel carry no game data and only tell the other screen to refresh; a 4 s poll is the fallback. Requires `permissions.realtime` in `devvit.json`.
