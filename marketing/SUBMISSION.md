<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/10-home-day-16x9.png" alt="ScaleIt home screen, light mode" width="720"></p>

## Inspiration

We rarely stop to think about how big things really are. Is a giraffe three times as tall as you, or four? Is the Eiffel Tower closer to twice or three times the height of the Statue of Liberty? **ScaleIt** turns that curiosity into a quick daily game that fits naturally into a Reddit feed, with its own design, scoring, content and Reddit features.

## What it does

Each day everyone gets the same five rounds. You see a fixed reference object and an adjustable object on a shared baseline, and you resize the unknown one until the proportions look right. Then you lock in your answer, and ScaleIt reveals the real size, your error, a short fact and a source link.

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/03-modes.png" alt="Five ways to play: Daily, Practice, Endless, Rooms and Duels" width="720"></p>

- **Daily challenge:** five rounds, up to 500 points, one ranked attempt per day
- **Practice:** random rounds, unranked, as many as you like
- **Endless:** keep going until a round scores under 50, and your best run goes on an all-time board
- **Rooms and duels:** play the same five rounds with friends, or challenge one friend head to head, including live duels on a shared clock
- **Leaderboards:** daily and endless rankings, an Everyone and Friends view, streaks and community stats
- **Four daily-rotating themes**, a light/dark switch, and flat dithered pixel-art home scenes

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/04-round.png" alt="Resizing the second object until it looks the right size" width="720"></p>

Players can't see the target's size while guessing. The game is visual, with no calculators needed.

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/05-reveal.png" alt="The reveal: your guess as a dashed outline over the real size" width="720"></p>

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/01-home-night.png" alt="Night home screen with a black hole, Andromeda and planets" width="720"></p>

## How scoring works

Scoring is based on multiplicative error, so guessing twice too big costs the same as guessing half the size. With guess \( g \) and actual ratio \( a \):

$$\text{score}=\operatorname{round}\left(100\left(1-\frac{\max\left(0,\ \left|\ln\frac{g}{a}\right|-\ln 1.02\right)}{\ln 2}\right)\right)$$

clamped to \( [0, 100] \). Anything within about 2% scores a perfect 100, and an error of a factor of two or more scores 0.

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/06-leaderboard.png" alt="Daily leaderboard with a podium and Friends tab" width="720"></p>

## How we built it

ScaleIt is a **Devvit Web** app with a React and TypeScript client and a Hono server running on the Reddit Developer Platform. Game state lives in Devvit Redis, and a scheduler task creates the daily post.

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/07-architecture.png" alt="Architecture: client, server and data on Reddit" width="720"></p>

- **Server-authoritative:** all scoring happens on the server. The answer catalog never ships to the client, and the client bundle was checked for leaked answers.
- **Safe retries:** rounds lock with an atomic write, so refreshes, double taps and simultaneous requests can't change a locked answer or inflate scores. A new run can't be started over an old one by accident.
- **One camera scale:** the reference, your guess and the actual answer are always drawn with a single shared scale. The two objects are never fitted independently, so proportions stay honest even at 50x differences.
- **Logarithmic slider** so small and large ratios are equally precise.
- **Deterministic daily puzzles** chosen by date and saved on first creation, so a deployment can't change an active puzzle.
- **Friends, rooms and live duels:** friend requests, shareable room codes and a server-timed live duel (20 s to answer, 7 s reveal). The server owns all timing, and realtime messages only tell the other screen to refresh.
- **Original artwork:** every silhouette is hand-drawn as a solid-fill outline. Fonts (Google Sans, Geist Mono) and icons (Lucide) are bundled locally, with no external requests.
- **Accessible by design:** keyboard and touch controls, visible focus, reduced-motion support, and results that never rely on color alone.
- **Tested:** 77 unit tests cover scoring, validation, layout, daily selection, sessions, run modes, leaderboards, friends, rooms, live duels, rate limiting and the daily-post claim.

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/08-duels.png" alt="Duels: challenge a friend to the same five rounds" width="720"></p>

<p align="center"><img src="https://raw.githubusercontent.com/anbusan19/scaleit/main/marketing/images/09-friends.png" alt="Friends tab with requests and a friends-only leaderboard" width="720"></p>

## Challenges we ran into

- Keeping size comparisons honest when one object is 50 times bigger than the other, while still fitting both on a phone screen.
- Preventing cheating and double counting without trusting the client at all.
- Making a daily game feel fresh with a small, carefully sourced catalog.
- Designing a calm, flat UI where a moving dither background doesn't hurt readability.

## What we learned

Scoring on log-ratio error feels fair to players in a way that percentage error doesn't, and putting all authority on the server made the retry and concurrency edge cases much easier to reason about.

## What's next

Archives of past challenges, weekly leaderboards, more objects and themed challenge packs, and moderator-approved community suggestions.
