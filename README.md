# ScaleIt

**How well do you know the size of the world?**

ScaleIt is a daily visual estimation game built for Reddit using Devvit Web. Compare two real-world objects, resize the unknown object until its proportions look right, and discover how close your intuition is to reality. Five rounds. One daily challenge. 500 possible points.

> Status: work in progress for Reddit’s Game of the Day Hackathon 2026. Implemented and unit-tested: scoring, daily selection, sessions, leaderboards, streaks, rate limiting, daily-post claim logic, run modes and the game UI. Playtested on a private test subreddit: the daily post, round flow and the home screen. Not yet verified on Reddit: scheduler timing, two-account and mobile playtests. Planned items below (archives, weekly boards) are not built. Design: flat pastel UI with four daily-rotating themes, a light/dark switch, an ordered-dither animated background in the gameplay pastels, bundled Google Sans and Geist Mono (SIL OFL) and Lucide icons.

## 1. Gameplay

1. Open the daily interactive Reddit post and tap Play.
2. View a fixed reference object and an adjustable target object, both aligned to a common baseline.
3. Drag the slider (or use +/- controls) to resize the target. The reference remains unchanged in world-space dimensions.
4. Lock in your estimate. The game reveals the actual relative size, your percentage error, a short fact and a score out of 100.
5. Continue through five rounds. Receive a score out of 500, compare it with the subreddit and optionally share a spoiler-free result in the comments.
6. Return tomorrow for a new challenge.

Example: a 1.8 m reference human and a giraffe with a curated representative height of 5.5 m. The correct ratio is approximately 3.056. The target starts at a neutral size, not its actual size. The player adjusts the silhouette without seeing its true dimension until submission.

All players in the same installation receive the same five rounds. No timer, lives, AI, matchmaking or mandatory social interaction. A first-time player can complete the entire game alone.

## 2. Product scope

### MVP

- Daily five-round challenge with one ranked attempt per Reddit account.
- Responsive SVG silhouettes, logarithmic size slider, keyboard and touch controls.
- Server-validated guesses, immediate actual-size overlay and round score.
- Resume unfinished games after closing or refreshing the post.
- Final score, daily leaderboard, community accuracy and streaks.
- Spoiler-free share text and navigation to the daily discussion.
- Automatic daily interactive posts and moderator-only manual creation fallback.
- Bundled, sourced object catalog and original or licensed silhouettes.

### Modes

- **Daily:** the same five rounds for everyone, one ranked attempt a day.
- **Practice:** five random rounds, unranked, replayable.
- **Endless:** continues until a round scores under 50; each player's best run goes on an all-time Endless board.

The home screen offers Play and Leaderboard; the in-game hub lists all modes as tiles, with a leaderboard button and a menu (Friends, About, Settings) in the header.

### Later enhancements

Archives, weekly leaderboards, community object suggestions with moderator approval, optional achievement flair, themed challenges and a banana-for-scale special round. Do not block the MVP on these features.

## 3. Visual design and interaction

Use a clean editorial game aesthetic: warm neutral background, contrasting reference and target colors, large silhouettes, subtle baseline and restrained motion. Create original branding and layouts. Support Reddit light/dark themes and reduced-motion preferences. Do not use color alone to convey accuracy.

Screen flow: splash → round → reveal → next round → final results. Show progress as five small segments and a running score. Keep controls within reach on narrow mobile screens. Provide descriptive labels, accessible slider controls, visible focus and sufficiently large touch targets. Do not show a numerical target-size estimate while guessing; the challenge is visual. Reference dimension may be displayed consistently.

### Rendering model

Each SVG is normalized to a tight viewBox, with its baseline and measured axis recorded. Preserve aspect ratio. For height rounds, render the reference at `referencePixels` and target at `referencePixels * guessedRatio`. If either exceeds the viewport, apply one common camera scale to both objects; never independently fit the two silhouettes. Recompute horizontal placement and common scale to prevent overlap or clipping. In reveal mode, overlay the guessed target as a dashed outline and the correct target as a solid silhouette, using the same camera scale for all three shapes. Width rounds use the same approach on the horizontal measurement axis.

Use a logarithmic slider for precision across size ranges:

```ts
const ratio = minRatio * Math.pow(maxRatio / minRatio, sliderValue / 1000);
```

Use a fixed range shared by a class of puzzles (e.g. 0.1–10), not a range centered on the hidden answer. Validate that every curated puzzle fits its range. Add fine-step controls and reset to ratio 1. Do not expose actual dimensions in SVG filenames, metadata or pre-reveal API responses.

## 4. Scoring

The following is an independently proposed scoring rule, not a verified copy of the reference game's algorithm.

```ts
export function scoreRound(guess: number, actual: number): number {
  if (!Number.isFinite(guess) || guess <= 0 || actual <= 0) throw new Error('Invalid ratio');
  const error = Math.abs(Math.log(guess / actual));
  const tolerance = Math.log(1.02);
  return Math.max(0, Math.min(100,
    Math.round(100 * (1 - Math.max(0, error - tolerance) / Math.log(2)))));
}
```

A guess within approximately 2% multiplicative tolerance earns 100. Overestimation and underestimation by reciprocal factors receive equal scores. Display signed percentage error separately: `100 * (guess / actual - 1)`. Total score is the sum of five round scores. Use server-side calculations only. Equal totals share the same rank; no speed-based tiebreaker.

## 5. Architecture

```mermaid
flowchart TD
  A[Reddit interactive post] --> B[React webview / SVG game]
  B -->|Same-origin API| C[Devvit server / Hono]
  C --> D[Server-only object catalog and scoring]
  C --> E[Devvit Redis]
  F[Devvit Scheduler] --> C
  C --> G[Reddit API / custom posts]
```

| Layer | Technology |
|---|---|
| Client | React, TypeScript, Vite, SVG, CSS/Tailwind |
| Server | Devvit Web, template-provided Hono or Express adapter |
| Persistence | Devvit Redis |
| Daily posts | Devvit Scheduler and Reddit custom-post API |
| Identity | Authenticated Devvit server context |
| Hosting | Reddit Developer Platform |

Use the current official React scaffold as the source of truth for SDK imports and build scripts. Current Devvit Web examples use `@devvit/web/server` and `@devvit/web/client`; do not mix deprecated Blocks APIs into the app. No external requests, separate hosting, OAuth flow, database or secrets are required for the MVP.

## 6. Suggested repository structure

```text
README.md
devvit.json
package.json
src/
  client/
    App.tsx
    components/ScaleCanvas.tsx
    components/RatioSlider.tsx
    screens/Intro.tsx
    screens/Round.tsx
    screens/Reveal.tsx
    screens/Results.tsx
    lib/api.ts
    assets/objects/*.svg
  server/
    index.ts
    catalog/objects.ts
    catalog/puzzles.ts
    services/daily.ts
    services/session.ts
    services/scoring.ts
    services/leaderboard.ts
    services/posts.ts
    routes/game.ts
    routes/stats.ts
  shared/
    types.ts
    validation.ts
 tests/
 ASSET_LICENSES.md
```

Adapt paths to the generated scaffold. Keep the answer catalog in the server bundle only. Shared types must not import the catalog.

## 7. Content and daily generation

Each object has an ID, display name, asset ID, measured axis, representative dimension in meters, source URL, source note, asset license and attribution. Distinguish typical values from exact specifications; animals and humans vary. Avoid ambiguous comparisons such as height versus length. Curate compatible pairs, verify dimensions and avoid repeated pairs over a rolling window. Use a minimum launch catalog of 30–50 objects and at least seven validated daily sets if time permits.

```ts
interface ObjectRecord {
  id: string;
  name: string;
  assetId: string;
  axis: 'height' | 'width';
  dimensionM: number;
  sourceUrl: string;
  sourceNote: string;
  license: string;
  attribution: string;
}
interface PuzzleRound {
  id: string;
  referenceId: string;
  targetId: string;
  minRatio: number;
  maxRatio: number;
  fact: string;
}
```

Prefer official manufacturer specifications, museum or scientific references and appropriately licensed artwork. Example sources to investigate: https://commons.wikimedia.org/ and https://www.si.edu/openaccess. Verify the individual asset license and record modifications. Do not assume every asset on a repository has the same license.

Use UTC dates (`YYYY-MM-DD`) and a versioned, deterministic server-side selection from curated pairs. Persist the chosen five-round snapshot on first creation so deployments cannot change an active puzzle. Use a mix of categories and difficulty. A public date seed is not a security mechanism; never ship the full answer catalog to the client.

## 8. Reddit integration

### Interactive posts

Create one daily custom post per installation, with a title such as `ScaleIt — Daily Challenge #001`. Attach only a challenge ID and schema version in postData. Never attach answers; postData is visible to clients. Provide text fallback and an obvious Play entry point. Use expanded mode if the game requires more space; test the inline experience too.

### Scheduler

Declare a daily task in `devvit.json` with a matching `/internal/` server route. The handler determines the UTC date, ensures the challenge exists and creates the custom post using `reddit.submitCustomPost`. Use an atomic claim and persist the resulting post ID. If creation succeeds but persistence fails, reconcile existing posts before retrying; avoid duplicate posts. Provide a moderator-only manual create/recover action.

Example configuration fragment (merge with generated config, do not replace it):

```json
{
  "permissions": {"redis": true, "reddit": {"enable": true}},
  "scheduler": {"tasks": {"daily-post": {
    "endpoint": "/internal/scheduler/daily-post",
    "cron": "0 0 * * *"
  }}}
}
```

Verify scheduler timing in playtest. Retain the scaffold's existing post entrypoints and server build paths. Internal routes are not public client endpoints.

### Community features

After completing the game, show the subreddit average, player count, score distribution and personal percentile. Use real submitted scores only; show an empty state when no comparison data exists. Reveal per-round community guesses only after that round is locked. Do not show solutions to unplayed rounds. Leaderboards are scoped to the subreddit installation, not all Reddit.

Example share text:

```text
ScaleIt #001 — 432/500
🟩 🟩 🟨 🟩 🟨
How well do you know the size of the world?
```

Use a user-initiated copy/share or navigate-to-discussion action supported by the current client SDK. Do not automatically post comments or request write-as-user permissions for the MVP.

## 9. API contract

All public routes use `/api/`. Obtain identity, installation and post context from Devvit, never from a client-supplied user ID. Validate challenge ID against the post and server clock.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/game` | Current challenge, public round data and saved progress |
| POST | `/api/game/start` | Create or resume ranked session |
| POST | `/api/game/guess` | Validate and lock one round; return reveal |
| GET | `/api/game/results` | Completed session and community stats |
| GET | `/api/leaderboard?board=daily\|endless&scope=all\|friends` | Paginated rankings (scores only; no answers); `friends` limits to you and your friends |
| GET | `/api/friends` | Your friends, incoming and outgoing requests (usernames only) |
| POST | `/api/friends/{request\|accept\|decline\|cancel\|remove}` | Manage friends by Reddit username; limits: 100 friends, 50 incoming, 30 outgoing requests |
| GET | `/api/rooms` | Your rooms and pending duel invites |
| POST | `/api/rooms` | Create a room (`{kind:'room'}`) or a duel with a friend (`{kind:'duel', invite}`) |
| GET | `/api/rooms/{code}` | Room lobby; other players' scores stay hidden until you finish |
| POST | `/api/rooms/{code}/join` | Join a room by code, or accept a duel invite |
| POST | `/api/rooms/{code}/decline` | Decline a duel invite |
| POST | `/api/rooms/{code}/guess` | Lock a round in a room (server-scored, in order, idempotent) |
| GET | `/api/rooms/{code}/live` | Live duel state: phase, shared clock, results of finished rounds (opponent answers hidden until a round closes) |
| POST | `/api/rooms/{code}/ready` | Mark yourself ready; the duel starts 4 s after both players are ready |
| POST | `/api/rooms/{code}/live-guess` | Lock a round in a live duel (server-timed, scored and idempotent) |
| GET | `/api/run/:mode` | Current practice/endless run, if any |
| POST | `/api/run/:mode/start` | Start a new practice/endless run |
| POST | `/api/run/:mode/guess` | Lock one round of a run |
| GET | `/api/profile` | Personal streak and summary |
| POST | `/internal/scheduler/daily-post` | Scheduled post creation |
| POST | `/internal/menu/create-daily` | Moderator fallback |

Guess request: `{ "challengeId": "2026-12-08", "roundIndex": 0, "ratio": 3.1, "requestId": "unique-id" }`.

Response contains the accepted guess, actual ratio, actual dimension, score, fact, source URL, next round index and completion state. Never return future answers. Repeated submissions for a locked round return the saved reveal rather than changing the score. Reject out-of-order rounds, invalid ratios, expired challenges and unauthorized requests. Use 400/401/403/409 as appropriate and clear retry messages. Treat the server response as authoritative.

## 10. Redis model

| Key pattern | Value |
|---|---|
| `daily:{date}` | Immutable puzzle snapshot |
| `post:{date}` | Daily post ID / creation state |
| `session:{date}:{userId}` | Round progress and accepted guesses |
| `friends:{userId}`, `friends:in:{userId}`, `friends:out:{userId}` | Hashes of userId to username: friends, incoming and outgoing requests |
| `room:{code}`, `room:{code}:players`, `room:{code}:scores`, `room:{code}:play:{userId}` | Room settings and puzzles, members, finished totals, one player's locked rounds (7-day expiry) |
| `room:{code}:ready`, `room:{code}:live:{userId}` | Live duels: ready flags and each player's timestamped answers |
| `rooms:{userId}`, `rooms:in:{userId}` | A player's rooms and pending duel invitations |
| `leaderboard:{date}` | Sorted set of completed user totals |
| `profile:{userId}` | Last completed date, current/best streak |
| `stats:{date}` | Optional derived aggregates |

Redis is isolated per subreddit installation. Do not put answers in client storage. Use the supported Redis atomic transaction or conditional-write primitives for session transitions. Verify exact methods against the installed SDK. A read-then-write sequence alone is not safe against concurrent requests.

Store completion once, then make leaderboard writes idempotent by user ID and recompute streak from distinct completed dates. If secondary updates fail, reconcile from the authoritative completed session. For a small MVP, derive community aggregates from completed results or idempotently maintained summaries rather than incrementing counters on every retry. Retain only necessary data, set a documented retention policy (e.g. 90 days for detailed sessions) and preserve minimal streak state. Provide a deletion path before public launch.

## 11. Fair play, privacy and edge cases

- Server-only scoring and sequential round validation; one ranked session per user/date/installation.
- Require sign-in for ranked play; offer a clearly marked unranked preview if supported.
- No personal data beyond necessary Reddit identity and game progress. Do not log authentication tokens or raw request headers.
- Rate-limit abusive requests; cap leaderboard page sizes and validate all inputs.
- Handle network retries, refreshes, double taps, midnight rollover and unavailable assets.
- At UTC rollover, close ranked submissions for the previous date and show saved results; do not silently move an active player to a new puzzle.
- Do not claim perfect anti-cheat: players can research real-world dimensions or share answers externally.
- No payments, tracking pixels, external fetch domains or unsolicited notifications.

## 12. Getting started

Current official quickstart specifies Node.js 24.18.0 or newer. Use the version required by the generated template if it changes.

```bash
# Create an app using the official React template wizard
npm create devvit@latest --template=react
# Enter the generated project directory
cd <generated-app-directory>
npm install
npm run dev
```

Alternatively start at https://developers.reddit.com/new and follow the generated initialization command. Connect your Reddit account during setup. Open the playtest URL printed by the CLI. Backend integrations must be tested on Reddit, not solely in a local browser.

```bash
npm run build
npx devvit whoami
npx devvit upload
npx devvit playtest r/<your-test-subreddit>
# If needed, install the uploaded version on a subreddit you moderate
npx devvit install r/<your-test-subreddit>
npx devvit logs r/<your-test-subreddit>
```

Check `package.json` for the available type-check and test scripts. Do not run `devvit publish` or `npm run launch` for this hackathon: these can submit the app for review. Upload and playtest instead.

## 13. Testing and acceptance criteria

- Unit: exact match scores 100, reciprocal errors score equally, extreme errors clamp to zero, invalid input rejects, total never exceeds 500.
- Rendering: common scale preserves ratios; no clipping at slider limits; height/width axes correct; reveal overlay aligns.
- Content: every round has valid dimensions, sources, licensed assets and an attainable ratio.
- Integration: start, submit, retry, resume, complete, reload; simultaneous guesses cannot change a locked answer; duplicate completion cannot inflate stats.
- Daily: same date gives same snapshot; next day changes content; duplicate scheduler invocation does not create duplicate posts.
- Reddit: test two accounts, mobile and desktop, light/dark modes, inline/expanded layouts, public demo access and empty leaderboard.
- Security: inspect network payloads and client bundle for unrevealed answers; verify identity comes from context.

## 14. Implementation order

1. Scaffold and deploy a working custom post immediately.
2. Build the SVG canvas, slider, five-round state machine and reveal screen using fixtures.
3. Add curated catalog and server-authoritative scoring.
4. Persist progress and leaderboard; implement retry safety.
5. Add daily post scheduler and moderator fallback.
6. Polish mobile UI, accessibility, sharing and source facts.
7. Upload final version, test public demo and submit.

## 15. Official Reddit / Devvit documentation

### Platform and setup
- Developer portal: https://developers.reddit.com/
- Documentation: https://developers.reddit.com/docs/
- Create app / template wizard: https://developers.reddit.com/new
- Quickstart: https://developers.reddit.com/docs/quickstart
- Devvit Web overview: https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview
- React starter: https://github.com/reddit/devvit-template-react
- Template library: https://developers.reddit.com/docs/examples/template-library
- Configuration: https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_configuration
- Configuration schema: https://developers.reddit.com/schema/config-file.v1.json
- Changelog: https://developers.reddit.com/docs/changelog
- FAQ (storage, API limits, Redis, posts and permissions): https://developers.reddit.com/docs/guides/faq

### Gameplay and backend
- Custom posts: https://developers.reddit.com/docs/capabilities/creating_custom_post
- Scheduler: https://developers.reddit.com/docs/capabilities/server/scheduler
- Redis, Reddit API and postData: follow the current capability links from the official FAQ and Devvit Web overview above; use the version matching your installed SDK.
- PostData reference (versioned example; check current equivalent): https://developers.reddit.com/docs/0.13/capabilities/server/post-data
- Migration examples for Redis and server SDK: https://developers.reddit.com/docs/guides/migrate/public-api/basics
- Legacy configuration migration: https://developers.reddit.com/docs/guides/migrate/devvit-singleton

### Deployment and support
- CLI: https://developers.reddit.com/docs/guides/tools/devvit_cli
- Playtest: https://developers.reddit.com/docs/guides/tools/playtest
- App directory: https://developers.reddit.com/apps
- Devvit community: https://www.reddit.com/r/Devvit/
- Admin access helper: https://developers.reddit.com/apps/devvit-dev-bot
- Reddit policies: https://redditinc.com/policies
- Reddit Privacy Policy: https://www.reddit.com/policies/privacy-policy
- Developer terms and Devvit Rules: follow the current official links in the hackathon rules below.

### Hackathon
- Event: https://redditgameofday2026.devpost.com/
- Official rules: https://redditgameofday2026.devpost.com/rules
- Schedule: https://redditgameofday2026.devpost.com/details/dates

## 16. Submission checklist

- [ ] App uploaded and listing URL recorded: `https://developers.reddit.com/apps/<app-name>`.
- [ ] Public test subreddit (preferably fewer than 200 members) and working demo post linked.
- [ ] Game available without charge throughout judging.
- [ ] Root README accurately updated to reflect implemented features.
- [ ] Original assets and data sources documented in ASSET_LICENSES.md.
- [ ] Devpost description, screenshots and optional public demo video under one minute.
- [ ] No publishing review request submitted during the event.

Deadline: December 8, 2026, 6 PM PST / December 9, 2026, 7:30 AM IST. Target Best Daily Game, subject to eligibility and judging. Reddit discourages straightforward clones, so originality remains a material competitive risk even with an independent implementation.

## 17. Inspiration and rights

Inspired by the visual size-estimation gameplay of Size It Up: https://magnitudle.com/size-it-up. ScaleIt is intended as an independent implementation, not an official port or affiliated product. Do not copy proprietary source code, artwork, branding, text, or datasets without permission. The proposed scoring formula and Reddit community features are independent design decisions. Confirm any third-party licenses and hackathon eligibility before submission. Do not claim the Best Ported Daily Game category without the necessary ownership or authorization and confirmation of its requirements.


## Live duels

A live duel is a duel with `live: true`. Both friends play the same five rounds on one clock: 20 s to answer, then a 7 s reveal. A round closes early when both have answered; an unanswered round scores 0. The server owns all timing: the schedule is derived from the start time and the recorded, timestamped answers (`computeTimeline` in `src/server/services/live.ts`), so no timers or background jobs are needed. A 1 s grace covers an answer sent at the buzzer without moving the schedule. Opponent answers stay hidden until a round closes. Clients correct for clock offset using the server time returned with every state. Realtime messages on the `duel_{code}` channel carry no game data and only tell the other screen to refresh; a 4 s poll is the fallback. Requires `permissions.realtime` in `devvit.json`.
