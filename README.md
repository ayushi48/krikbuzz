# Krikbuzz Live

A real-time cricket match centre. Every ball reaches every fan in well under a second, a fan who loses network gets every missed ball in order, and the AI can never show a number that is not in the data.

**Live link:** _add your link here_

The match (`demo`) is made by our own simulator. It never stops. All teams and players are made up.

## Test logins

| Role | Email | Password |
|---|---|---|
| Fan | `fan@krikbuzz.live` | `KrikFan2026` |
| Admin | `admin@krikbuzz.live` | `KrikAdmin2026` |

Or press **Menu, Log in or join, Try as a fan**. An admin gets **Match controls** in the menu: bowl a six, take a wicket, change speed, pause. A pause ends by itself after 1 minute, so the demo stays live.

## Run it on your computer

You need Node 20+ and MongoDB (local, or a free MongoDB Atlas database).

```bash
cp .env.example .env      # Windows: copy .env.example .env   then fill it in
npm run build             # installs everything and builds the website
npm start                 # open http://localhost:4000
```

For development use two terminals: `npm run dev:server` and `npm run dev:client` (then open http://localhost:5173).

Two servers with Redis, in one command: `docker compose up --build`, then open ports 4001 and 4002.

## Google sign-in

1. In Google Cloud Console, open Google Auth Platform and create an OAuth client of type **Web application**.
2. Under **Authorized JavaScript origins** add `http://localhost`, `http://localhost:4000`, `http://localhost:5173` and your live link (only the address, with no `/` at the end).
3. Put the client ID in `GOOGLE_CLIENT_ID` and restart. No client secret is needed.
4. Publish the app (Audience page), so people other than your test users can sign in.

## Live Match Centre (/matches)

A second part of the site, next to the real live match on `/live`. It runs 20 demo matches in your browser:
12 international, 8 domestic, in Test, ODI, T20, T10 and the 100-ball format. Every player, stadium, league and
sponsor is made up, and every logo is drawn in code as SVG.

| Page | What it shows |
|---|---|
| `/scores` | Current matches: Live, Recent and Upcoming, grouped by series, with links to each scorecard, commentary and highlights |
| `/schedule` | Matches still to come, day by day, in IST and GMT |
| `/teams`, `/teams/:id` | All 32 teams, and each team's squad and matches |
| `/rankings` | Demo rankings of teams, batters, bowlers and all-rounders, by format |
| `/matches` | Live ticker, match cards (live score, countdown or result), filters, search, matches grouped by day |
| `/match/:id` | The 3D stadium, slow-motion replays, highlights, and tabs for commentary, scorecard, squads, graphs and match info |
| `/stats` | Stats Corner: podium, sortable table, 18 categories, filters, shuffle button |
| `/points` | Points tables (P, W, L, NR, Pts, NRR) that update when a match ends |
| `/series` | Every series, its title sponsor, its matches and its table |

- **Rules:** the engine (`client/src/centre/engine/matchEngine.js`) covers wides, no-balls, free hits, strike changes, bowler limits, powerplays, chases, super overs, Test follow-on and draws, and a rare rain delay with a revised target.
- **Pace:** one ball every 8 s. You can raise this with **Demo speed** at the bottom of the page. **Restart all matches** starts everything again.
- **3D view:** while you watch, the 3D view asks for each next ball, so the picture, score bar and commentary always match.
- **Any computer:** the stadium has High, Medium and Low graphics and a Simple 2D version that needs no graphics card (`client/src/features/match3d/quality.js`). It starts from what the browser reports, steps down by itself when it is slow or the 3D fails, and can be set by hand under the gear, **Graphics**.
- **Saving:** matches are saved in localStorage and pick up where they were after a reload.

Folders: `client/src/centre/{data,engine,store,pages,components,three}`. The 3D stadium in `client/src/features/match3d` is shared with `/live`.

## Tests

```bash
npm test                                                  # unit tests, no database needed
npm run test:contract                                     # checks the full API contract on localhost:4000
BASE_URL=https://your-app.example npm run test:contract   # the same on the live link
npm run load -- https://your-app.example 50 30            # 50 fans for 30 s, then all reconnect at once
```

On Windows CMD, set the address first: `set BASE_URL=https://your-app.example` and then `npm run test:contract`.

Results on a 2-core Linux machine, two servers joined by Redis, everything on the same machine (no internet delay):

| Fans | Balls missed | Out of order | Slowest delivery | Wrong replays after reconnect |
|---|---|---|---|---|
| 50 | 0 | 0 | 14 ms | 0 of 50 |
| 1000 | 0 | 0 | 38 ms | 0 of 1000 |

Measured on 25 Dec 2026, one server on a Windows laptop (`npm run load -- http://localhost:4000 50 20`): 50 fans, 0 balls missed, 0 out of order, delay p50 48 ms, p99 72 ms, 0 of 50 wrong replays after reconnect. Contract tests: 9 of 9 pass.

**Two servers with Redis are tested on every push** by GitHub Actions ([ci.yml](.github/workflows/ci.yml)): real MongoDB and Redis, two servers on ports 4001 and 4002, the contract tests on server 2, and 50 fans split across both servers. A fan on server 2 only gets balls if Redis carries them from the server that runs the match.

_Live link results: add the output of `npm run load -- <live link> 50 30` here._

### Before submitting

1. Deploy (Render: **New, Blueprint**, pick this repo, `render.yaml` does the rest). Fill in `MONGO_URL`, `ADMIN_PASSWORD`, `FAN_PASSWORD` and at least one working AI key.
2. Put the live link at the top of this README.
3. `BASE_URL=<live link> npm run test:contract` and `npm run load -- <live link> 50 30`, and paste the numbers above.
4. Open **Menu, System status** on the live link. Every AI provider should say "N of N worked". "Key or quota problem" means that key has no free quota left: replace it or add another provider (`LLM3_*`, any OpenAI-compatible API).

## Feature status

| | Feature | Status |
|---|---|---|
| M1 | Sign up, log in, Google sign-in, fan and admin roles checked on the server | Done |
| M2 | Every ball stored with a sequence number, full scorecard, legal balls only in overs | Done |
| M3 | WebSocket to every fan, missed balls replayed in order before live ones | Done |
| M4 | Predictions: locked at over start, one per fan per over, 10 / 3 points, live leaderboard | Done |
| M5 | Live chat, 5 messages per 10 s (429), word filter + AI moderation (422) | Done |
| M6 | AI commentary for every ball, "Ask the match" with refusals | Done |
| M7 | Mobile first, loading / empty / error states, keyboard and screen reader support | Done |
| G1 | Several servers with Redis pub/sub, automatic takeover if one dies | Done |
| G2 | Innings summary with 3 highlights | Done |
| Bonus | Wicket push alerts, offline scorecard (PWA), voice questions | Done |
| Extra | Commentary in English, Hindi and Hinglish; win chance; graphs; replay of any ball; live delay on screen; emoji reactions; system status; admin controls | Done |
| Extra | 3D view of the live match with video controls, commentator voice, fans counter (see below) | Done |

### Hidden problems and how they are handled

| Problem | Fix |
|---|---|
| AI free limits: one ball every 8 s is about 10,800 balls a day | AI writes lines only while at least one fan is watching. Otherwise hand-written lines in 3 languages are used. A provider that fails is rested (5 s up to 10 min) and the next one is tried. |
| Looping match: over 1 comes back every loop | Every prediction stores the loop number. The unique database index is `matchId + loop + innings + over + userId`. |
| Sleeping free server | The server visits its own public link (`/api/health`) every 10 minutes, so a free host such as Render never sees 15 quiet minutes. On Render the link is found by itself (`RENDER_EXTERNAL_URL`). Elsewhere set `KEEP_AWAKE_URL`. The status page shows the last visit. One always-on free service uses about 744 of Render's 750 free hours in January, so keep only this one free service running. |

### 3D view of the live match

On the match page, under the scoreboard and graphs. It plays the **same balls** as the ball-by-ball feed, from the same records.

- **What always matches the feed:** runs, extras, wicket type, the fielder who took the catch or ran the batter out, the batter and the bowler.
- **Shot direction:** when the commentary names a direction ("through the covers", "over midwicket"), the shot goes there. A new ball waits up to 1.5 s for its AI commentary line, so the shot can follow it.
- **Same every time:** each ball's animation is seeded from its sequence number, so a replay looks exactly as it did live.
- **Video controls, like YouTube:**
  - a timeline of the whole match, with wickets, sixes and fours marked
  - back 10 s (4 balls), replay the last ball, forward 10 s
  - speed 1x, 2x or 4x when watching from the past
  - **GO LIVE** to jump back to the newest ball
  - keys: K or Space to pause, J and L to move 10 s, G to go live, 1–5 for the cameras
- **Commentator voice (optional):** speaks only the big moments, using the AI line for boundaries and wickets. It also calls milestones, no-balls and the end of each over, and adds a short word on about 1 quiet ball in 5. Big moments are spoken higher and with more energy, so they stand out.
- **Code:** `client/src/features/match3d/`, built with three.js and `@react-three/fiber`. Every model is built from simple shapes, and nothing is downloaded, so the site's strict CSP still works.
- **Fans tile:** the scoreboard counts the fans who are logged in right now. It changes live on every open page: one more after a log in, one less after a log out (or about 2.5 minutes after a fan closes the site).
- **Fan chat per match:** the main match starts a fresh chat with every new match, and each of the 20 demo matches has its own room.
- **Light and dark colours:** dark is the default. The sun / moon button in the top bar switches every page, and the choice is remembered.

Voice questions need a browser with speech recognition, such as Chrome. On iPhone, push alerts need the site added to the Home Screen first.

## API

| Endpoint | Notes |
|---|---|
| `GET /api/health` | `{ "status": "ok" }` |
| `POST /api/auth/signup`, `/login` | `{ token, user }`. Send the token as `Authorization: Bearer ...` |
| `POST /api/auth/google` | `{ credential }` from Google's button gives `{ token, user }` |
| `GET /api/matches`, `/api/matches/:id` | List, and full state with scorecard |
| `GET /api/matches/:id/balls?since=<seq>` | `{ balls: [...] }` |
| `WS /ws?matchId=<id>&since=<seq>` | Ball messages have `"type": "ball"` and `seq`. Other message types can be ignored |
| `POST /api/matches/:id/predictions` | `{ innings, over, bucket }`. `over` starts at 1, the same as `over` in a ball message |
| `GET /api/matches/:id/leaderboard` | `?scope=match` for the current match only |
| `POST /api/matches/:id/chat` | `{ text }`. 422 = blocked, 429 = too fast |
| `POST /api/matches/:id/ask` | `{ question }` gives `{ answer, refused, evidence, ... }` |
| `POST /api/matches/:id/simulate` | Admin only. `{}` bowls a ball. Also `{ event }`, or `{ action: "pause" / "resume" / "speed", ms }` |

`over` 1 is the first over. `overText` "0.1" is its first ball.

## AI usage log

**AI inside the product**

| Where | What the AI does | What stops it from inventing things |
|---|---|---|
| Commentary | Writes reusable lines with blanks, and fresh lines while fans watch | Checked for numbers, names and events that are not in that ball |
| Ask the match | Picks a tool, or rewords a finished answer | Our code counts the numbers. The checker rejects any new number or name |
| Innings summary | Rewords 3 facts | Each line is checked against its own fact |
| Chat | Decides if a message is abusive | Word filter runs first and keeps working if the AI is down |

**AI used to build it**

- Claude (Anthropic) was used to plan the project and to write code, tests and these documents.
- _Add your own notes here: what you changed, what you checked by hand, what you learned._

See [ARCHITECTURE.md](ARCHITECTURE.md) for how it works and why.
