# Krikbuzz Live

**Every ball. Every fan. Under a second.**

A live cricket match centre that never drops a ball. Lose your network and every missed ball comes back, in order. Ask the match anything, and the AI can never make up a number.

- No sign-up needed
- Works offline
- English, हिन्दी, Hinglish

**Live link:** https://krikbuzz-live-l77v.onrender.com

All teams, players, stadiums and sponsors are made up. The live match is made by our own simulator, and it never stops: a new ball every 8 seconds, all day, every day.

## Features

### Live match (`/live`)

- **Stadium scoreboard:** every ball flips onto the board. A SIX, a FOUR or a wicket takes over the whole screen.
- **3D stadium:** watch the same balls as the ball-by-ball feed, in 3D. Video controls like YouTube: a timeline with wickets, sixes and fours marked, back 10 s, replay the last ball, forward 10 s, speed 1x / 2x / 4x, and **GO LIVE** to jump to the newest ball. Five cameras.
- **Commentator voice:** speaks the big moments, boundaries and wickets. Optional.
- **Commentary in 3 languages:** every ball in English, हिन्दी and Hinglish. Switch any time.
- **Predict the over:** pick the runs before the over starts. 10 points for the right pick, 3 for the next one. Live leaderboard.
- **Friendly fan chat:** a word filter plus AI moderation that understands English, Hindi and Hinglish. Every match has its own chat room.
- **Ask the match, even by voice:** "Who is the top scorer?" Answers are counted from the stored balls, and show their proof.
- **Graphs and replay:** win chance, the worm, runs per over, and a slider to see the scorecard at any ball.
- **Scorecard and innings summary:** full scorecard, and an innings summary with 3 highlights.
- **Wicket alerts:** a push notification the moment a wicket falls, even when the tab is closed.
- **Works offline:** the last scorecard opens with no network. Install it on your phone like an app.
- **Fans counter and emoji reactions:** see how many fans are watching right now, and react to the ball.
- **Light and dark colours:** dark is the default. The sun / moon button switches every page, and your choice is remembered.

### Lose the signal. Miss nothing.

Every ball has a sequence number. When your phone comes back online it says "I have up to 59", and gets 60, 61, 62... in order, before any new live ball. If there is a gap, it simply asks again.

- Saved before it is sent, so storage is never behind the live feed
- The last 400 balls come from memory, so 1,000 fans can return at once
- Opens offline with the last saved scorecard

### The AI can never invent a number

AI writes the commentary, rewords answers and keeps chat friendly. But it never gives us a stat.

- **Our code counts.** Every answer in "Ask the match" is counted from the stored balls.
- **A checker reads every number.** Even written as words, like "fifty", or in Hindi, like "४५".
- **One wrong number, line thrown away.** Fans get our own sentence instead. They never see a made-up stat.

### Live Match Centre (`/matches`)

20 demo matches, running in your browser: 12 international and 8 domestic, in Test, ODI, T20, T10 and the 100-ball format.

| Page | What it shows |
|---|---|
| Home (`/live`) | The real live match |
| Live Scores (`/scores`) | Live, Recent and Upcoming matches, grouped by series |
| Schedule (`/schedule`) | Matches still to come, day by day, in IST and GMT |
| Matches (`/matches`) | Live ticker, match cards, filters, search, matches grouped by day |
| Match (`/match/:id`) | 3D stadium, slow-motion replays, highlights, and tabs for commentary, scorecard, squads, graphs and match info |
| Teams (`/teams`) | All 32 teams, and each team's squad and matches |
| Rankings (`/rankings`) | Teams, batters, bowlers and all-rounders, by format |
| Series (`/series`) | Every series, its sponsor, its matches and its table |
| Points (`/points`) | Points tables (P, W, L, NR, Pts, NRR) that update when a match ends |
| Stats (`/stats`) | Stats Corner: podium, sortable table, 18 categories, filters |

- **Real cricket rules:** wides, no-balls, free hits, strike changes, bowler limits, powerplays, chases, super overs, Test follow-on and draws, and a rare rain delay with a revised target.
- **Demo speed:** one ball every 8 s. Raise it at the bottom of the page. **Restart all matches** starts everything again.
- **Works on any computer:** High, Medium and Low graphics, and a Simple 2D version that needs no graphics card. It picks the right one by itself and steps down if the computer is slow.
- **Saved in your browser:** matches pick up where they were after a reload.

### Under the hood

- **Many servers, one match.** Servers share balls through Redis. One holds a 5 second lease and runs the match. If it dies, another takes over.
- **Fast under load.** 1,000 fans in our test: 0 balls missed, 0 out of order, the slowest delivery 38 ms.
- **Crash-proof scoring.** `scoring.js` has no clock, database or randomness. Replaying the stored balls always gives the same scorecard.
- **Smart with free AI.** Reusable AI lines with blanks, live lines while fans watch, and up to 4 AI providers that take over from each other.

Built with React 19, Vite, Node.js, Express, WebSocket, MongoDB, Redis pub/sub, PWA, Web Push, Speech API, Gemini and Groq. The 3D stadium uses three.js.

See [ARCHITECTURE.md](ARCHITECTURE.md) for how it works and why.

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

**Google sign-in (optional):** create an OAuth client of type **Web application** in Google Cloud Console, add your site addresses under **Authorized JavaScript origins**, and put the client ID in `GOOGLE_CLIENT_ID`. No client secret is needed.

## Tests

```bash
npm test                                                  # unit tests, no database needed
npm run test:contract                                     # checks the full API contract on localhost:4000
BASE_URL=https://your-app.example npm run test:contract   # the same on the live link
npm run load -- https://your-app.example 50 30            # 50 fans for 30 s, then all reconnect at once
```

| Fans | Balls missed | Out of order | Slowest delivery | Wrong replays after reconnect |
|---|---|---|---|---|
| 50 | 0 | 0 | 14 ms | 0 of 50 |
| 1000 | 0 | 0 | 38 ms | 0 of 1000 |

Two servers with Redis are tested on every push by GitHub Actions ([ci.yml](.github/workflows/ci.yml)).

## API

| Endpoint | Notes |
|---|---|
| `GET /api/health` | `{ "status": "ok" }` |
| `POST /api/auth/signup`, `/login`, `/google` | `{ token, user }`. Send the token as `Authorization: Bearer ...` |
| `GET /api/matches`, `/api/matches/:id` | List, and full state with scorecard |
| `GET /api/matches/:id/balls?since=<seq>` | `{ balls: [...] }` |
| `WS /ws?matchId=<id>&since=<seq>` | Ball messages have `"type": "ball"` and `seq` |
| `POST /api/matches/:id/predictions` | `{ innings, over, bucket }` |
| `GET /api/matches/:id/leaderboard` | `?scope=match` for the current match only |
| `POST /api/matches/:id/chat` | `{ text }`. 422 = blocked, 429 = too fast |
| `POST /api/matches/:id/ask` | `{ question }` gives `{ answer, refused, evidence, ... }` |
| `POST /api/matches/:id/simulate` | Admin only. Bowls a ball, or `pause` / `resume` / `speed` |
