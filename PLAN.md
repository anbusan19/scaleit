# ScaleIt Implementation Plan

Derived from README sections 6, 9, 10 and 14. Each task is one micro-commit (or a few). Order matters: every phase leaves the app in a working, uploadable state.

**Time risk:** the README lists the deadline as Dec 8, 2026, 6 PM PST. Phases 0–3 are the must-have core; phases 4–6 are cut-able in that order.

## Status
Done and committed: phases 0, 1, 3 (server), 4 (persistence, stats, leaderboard, streaks), 5 (scheduler, mod menu), the client UI, and ASSET_LICENSES.md. Deviation: the client was built directly against the real API instead of fixtures. Remaining: upload and playtest on Reddit (needs `devvit login`), two-account / mobile checks, rate limiting, TTL deletion path, expanded catalog, README accuracy pass, Devpost materials.

## Phase 0 - Scaffold (get a custom post live first)
1. Generate the Devvit React template (`npm create devvit@latest --template=react`) in a temp dir, copy into repo root (keep README/PLAN).
2. Add `.gitignore`; commit scaffold untouched.
3. Verify `npm run build`, `npx devvit playtest`; record scaffold's SDK imports and `devvit.json` layout.
4. Adapt README section 6 paths to the scaffold; note deviations in PLAN.md.

## Phase 1 - Shared core (pure, testable)
1. `shared/types.ts`: public types (PublicRound, GuessRequest/Response, Session). No catalog imports.
2. `server/services/scoring.ts` + unit tests (exact = 100, reciprocal symmetry, clamp to 0, invalid input throws, total <= 500).
3. `shared/validation.ts`: ratio, roundIndex, challengeId, requestId validators + tests.
4. Ratio <-> slider log mapping helper (shared) + tests.

## Phase 2 - Client with fixtures (no server)
1. `ScaleCanvas`: SVG rendering with common camera scale, baseline alignment, tests for ratio preservation and no clipping at limits.
2. `RatioSlider`: logarithmic slider, +/- fine steps, reset to 1, keyboard/touch, ARIA labels.
3. Screens: Intro, Round, Reveal (dashed guess vs solid actual overlay), Results; 5-segment progress and running score.
4. Wire a fixture-driven state machine in `App.tsx`; light/dark theme and reduced-motion CSS.
5. Placeholder original SVG silhouettes (simple geometric shapes) so the loop is playable.

## Phase 3 - Catalog + authoritative server
1. `server/catalog/objects.ts`: ObjectRecord data (start with ~12, grow to 30-50) with sources and licenses; `ASSET_LICENSES.md`.
2. `server/catalog/puzzles.ts`: curated pairs with ranges; validation test that each answer fits its range and sources are present.
3. `services/daily.ts`: deterministic versioned UTC-date selection; persist snapshot at `daily:{date}` on first creation.
4. `services/session.ts`: sequential rounds, idempotent locked guesses, atomic transitions (verify Redis transaction API in installed SDK).
5. `routes/game.ts`: `GET /api/game`, `POST /api/game/start`, `POST /api/game/guess` with identity from Devvit context and 400/401/403/409 errors.
6. Client `lib/api.ts`; replace fixtures. Check network payloads and bundle contain no unrevealed answers.

## Phase 4 - Persistence and community
1. Completion: write once, idempotent leaderboard (`leaderboard:{date}`), streaks from distinct dates (`profile:{userId}`).
2. `GET /api/game/results`, `/api/leaderboard` (capped pages, only after completion), `/api/profile`.
3. Results screen: average, player count, distribution, percentile, empty state.
4. Resume after refresh; handle midnight rollover (previous date closes, saved results shown).

## Phase 5 - Daily posting
1. `services/posts.ts`: `submitCustomPost` with postData holding challenge ID and schema version only.
2. Scheduler task in `devvit.json` and `/internal/scheduler/daily-post` with atomic claim on `post:{date}` and reconcile.
3. Moderator menu `/internal/menu/create-daily` fallback.
4. Test duplicate invocation yields one post.

## Phase 6 - Polish and submission
1. Share text (spoiler-free), copy and navigate-to-discussion actions.
2. Accessibility pass: focus, touch targets, non-color accuracy cues.
3. Retention/TTL policy and a data deletion path.
4. Rate limiting and input caps.
5. Expand catalog toward 7 validated daily sets; finalize `ASSET_LICENSES.md`.
6. Update README to match what is actually implemented; `devvit upload` + playtest on a public subreddit (never `devvit publish`).
7. Devpost description, screenshots, optional demo video.

## Conventions
- Micro-commits: one logical change each, imperative message, tests alongside the code they cover.
- No co-author trailers in commit messages (user preference).
- Answer catalog stays server-only; shared types never import it.
