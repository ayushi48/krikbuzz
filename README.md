<!-- ===================== HEADER ===================== -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:050913,45:0c1324,100:0c8a62&height=220&section=header&text=Krikbuzz%20Live%20%F0%9F%8F%8F&fontSize=56&fontColor=ffffff&fontAlignY=38&desc=Every%20ball.%20Every%20fan.%20Under%20a%20second.&descSize=20&descAlignY=58" width="100%" alt="Krikbuzz Live banner"/>
</p>

<p align="center">
  <img src="client/public/icon.svg" width="96" alt="Krikbuzz Live logo"/>
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Poppins&size=24&duration=3000&pause=800&color=2EF2A4&center=true&vCenter=true&width=700&lines=A+live+cricket+match+centre+that+never+drops+a+ball;Lose+your+network%2C+get+every+missed+ball+back;Ask+the+match+anything+%E2%80%94+AI+never+makes+up+a+number" alt="Typing intro"/>
</p>

<p align="center">
  <a href="https://krikbuzz-live-l77v.onrender.com"><img src="https://img.shields.io/badge/Live%20Link-Open%20the%20website-FF3358?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live link"/></a>
  <img src="https://img.shields.io/badge/No%20Sign--up-Needed-2E7D32?style=for-the-badge&logo=checkmarx&logoColor=white" alt="No sign-up needed"/>
  <img src="https://img.shields.io/badge/Works-Offline-0A66C2?style=for-the-badge&logo=pwa&logoColor=white" alt="Works offline"/>
  <img src="https://img.shields.io/badge/English%20%7C%20हिन्दी%20%7C%20Hinglish-FFC83D?style=for-the-badge&logo=googletranslate&logoColor=black" alt="Languages"/>
  <a href="#55-two-servers-one-match"><img src="https://img.shields.io/badge/2%20Servers-Redis%20Shared-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Two servers with Redis"/></a>
  <a href="ARCHITECTURE.md"><img src="https://img.shields.io/badge/Architecture-Docs-7C3AED?style=for-the-badge&logo=readthedocs&logoColor=white" alt="Architecture docs"/></a>
</p>

<p align="center">
  <img src="https://skillicons.dev/icons?i=react,vite,tailwind,nodejs,express,mongodb,redis,threejs,docker,githubactions" alt="Tech stack"/>
</p>

<p align="center">
  <a href="https://krikbuzz-live-l77v.onrender.com"><b>🌐 Live website</b></a> ·
  <a href="#-screenshots"><b>📸 Screenshots</b></a> ·
  <a href="#-module-5--system-architecture"><b>🧩 Architecture</b></a> ·
  <a href="#-module-9--run-it-on-your-computer"><b>💻 Run locally</b></a> ·
  <a href="#-module-14--author-and-contributors"><b>👤 Author</b></a>
</p>

> [!NOTE]
> All teams, players, stadiums and sponsors are made up. The live match is made by our own simulator, and it never stops: a new ball at least every 3 seconds, all day, every day.

---

## 📸 Screenshots

<p align="center">
  <img src="docs/screenshots/landing.png" width="100%" alt="Krikbuzz Live landing page"/>
  <br/><sub><b>Landing page</b>: the live score on a phone, in a floodlit stadium</sub>
</p>

<table>
<tr>
<td width="50%" align="center">
  <img src="docs/screenshots/live.png" alt="Live match page with scoreboard, ball-by-ball feed and 3D stadium"/>
  <br/><sub><b>Live match</b> (<code>/live</code>): scoreboard, ball by ball and 3D stadium</sub>
</td>
<td width="50%" align="center">
  <img src="docs/screenshots/matches.png" alt="Match centre with filters and match cards"/>
  <br/><sub><b>Match centre</b> (<code>/matches</code>): filters, search and match cards</sub>
</td>
</tr>
<tr>
<td align="center">
  <img src="docs/screenshots/scores.png" alt="Live scores grouped by series"/>
  <br/><sub><b>Live scores</b> (<code>/scores</code>): grouped by series, with highlights</sub>
</td>
<td align="center">
  <img src="docs/screenshots/stats.png" alt="Stats corner with podium and sortable table"/>
  <br/><sub><b>Stats corner</b> (<code>/stats</code>): podium, 18 categories, sortable table</sub>
</td>
</tr>
</table>

---

## 📦 Modules

<table>
<tr>
<td align="center" width="25%"><a href="#-module-1--live-match-live">🔴<br/><b>Live Match</b></a><br/><sub>The live match itself</sub></td>
<td align="center" width="25%"><a href="#-module-2--lose-the-signal-miss-nothing">📶<br/><b>Miss Nothing</b></a><br/><sub>Reconnect & offline</sub></td>
<td align="center" width="25%"><a href="#-module-3--the-ai-can-never-invent-a-number">🤖<br/><b>Honest AI</b></a><br/><sub>No made-up stats</sub></td>
<td align="center" width="25%"><a href="#-module-4--live-match-centre-matches">🏆<br/><b>Match Centre</b></a><br/><sub>20 demo matches</sub></td>
</tr>
<tr>
<td align="center"><a href="#-module-5--system-architecture">🧩<br/><b>System Architecture</b></a><br/><sub>Layers & data flow</sub></td>
<td align="center"><a href="#-module-6--under-the-hood">🔧<br/><b>Under the Hood</b></a><br/><sub>Scaling & stack</sub></td>
<td align="center"><a href="#-module-7--project-structure">📂<br/><b>Project Structure</b></a><br/><sub>Folders & files</sub></td>
<td align="center"><a href="#-module-8--test-logins">🔑<br/><b>Test Logins</b></a><br/><sub>Fan & Admin</sub></td>
</tr>
<tr>
<td align="center"><a href="#-module-9--run-it-on-your-computer">💻<br/><b>Run Locally</b></a><br/><sub>Setup commands</sub></td>
<td align="center"><a href="#-module-10--tests">🧪<br/><b>Tests</b></a><br/><sub>Unit, contract, load</sub></td>
<td align="center"><a href="#-module-11--api">🔌<br/><b>API</b></a><br/><sub>Endpoints</sub></td>
<td align="center"><a href="#-module-14--author-and-contributors">👤<br/><b>Author</b></a><br/><sub>Author & contributors</sub></td>
</tr>
<tr>
<td align="center" colspan="2"><a href="#-module-12--feature-status">✅<br/><b>Feature Status</b></a><br/><sub>What is done</sub></td>
<td align="center" colspan="2"><a href="#-module-13--ai-usage-log">📝<br/><b>AI Usage Log</b></a><br/><sub>Where AI was used</sub></td>
</tr>
</table>

---

## 🔴 Module 1 — Live Match (`/live`)

<table>
<tr>
<td width="50%" valign="top">

#### 🏟️ Stadium Scoreboard
Every ball flips onto the board. A SIX, a FOUR or a wicket takes over the whole screen.

</td>
<td width="50%" valign="top">

#### 🎥 3D Stadium
Watch the same balls as the ball-by-ball feed, in 3D. Video controls like YouTube: a timeline with wickets, sixes and fours marked, back 10 s, replay the last ball, forward 10 s, speed 1x / 2x / 4x, and **GO LIVE** to jump to the newest ball. **★ Highlights** plays every four, six and wicket so far in slow motion, while the scoreboard stays live. Five cameras.

</td>
</tr>
<tr>
<td valign="top">

#### 🎙️ Commentator Voice
Speaks the big moments, boundaries and wickets. Optional.

</td>
<td valign="top">

#### 🌐 Commentary in 3 Languages
Every ball in English, हिन्दी and Hinglish. Switch any time.

</td>
</tr>
<tr>
<td valign="top">

#### 🔮 Predict the Over
Pick the runs before the over starts. 10 points for the right pick, 3 for the next one. Live leaderboard.

</td>
<td valign="top">

#### 💬 Friendly Fan Chat
A word filter plus AI moderation that understands English, Hindi and Hinglish. Every match has its own chat room.

</td>
</tr>
<tr>
<td valign="top">

#### 🎤 Ask the Match, Even by Voice
"Who is the top scorer?" Answers are counted from the stored balls, and show their proof.

</td>
<td valign="top">

#### 📊 Graphs and Replay
Win chance, the worm, runs per over, and a slider to see the scorecard at any ball.

</td>
</tr>
<tr>
<td valign="top">

#### 📋 Scorecard and Innings Summary
Full scorecard, and an innings summary with 3 highlights.

</td>
<td valign="top">

#### 🔔 Wicket Alerts
A push notification the moment a wicket falls, even when the tab is closed.

</td>
</tr>
<tr>
<td valign="top">

#### 📴 Works Offline
The last scorecard opens with no network. Install it on your phone like an app.

</td>
<td valign="top">

#### 👥 Fans Counter and Emoji Reactions
See how many fans are watching right now, and react to the ball.

</td>
</tr>
<tr>
<td colspan="2" valign="top">

#### 🌓 Light and Dark Colours
Dark is the default. The sun / moon button switches every page, and your choice is remembered.

</td>
</tr>
</table>

---

## 📶 Module 2 — Lose the Signal. Miss Nothing.

> [!TIP]
> Every ball has a sequence number. When your phone comes back online it says **"I have up to 59"**, and gets **60, 61, 62...** in order, before any new live ball. If there is a gap, it simply asks again.

| 💾 Saved first | ⚡ Served from memory | 📴 Opens offline |
|:---:|:---:|:---:|
| Saved before it is sent, so storage is never behind the live feed | The last 400 balls come from memory, so 1,000 fans can return at once | Opens offline with the last saved scorecard |

---

## 🤖 Module 3 — The AI Can Never Invent a Number

> [!IMPORTANT]
> AI writes the commentary, rewords answers and keeps chat friendly. **But it never gives us a stat.**

| Step | Rule | What it means |
|:---:|---|---|
| **1** | 🧮 **Our code counts** | Every answer in "Ask the match" is counted from the stored balls |
| **2** | 🔍 **A checker reads every number** | Even written as words, like "fifty", or in Hindi, like "४५" |
| **3** | 🗑️ **One wrong number, line thrown away** | Fans get our own sentence instead. They never see a made-up stat |

---

## 🏆 Module 4 — Live Match Centre (`/matches`)

<p>
  <img src="https://img.shields.io/badge/20-Demo%20Matches-0C8A62?style=flat-square"/>
  <img src="https://img.shields.io/badge/12-International-5B2A9E?style=flat-square"/>
  <img src="https://img.shields.io/badge/8-Domestic-FF3358?style=flat-square"/>
  <img src="https://img.shields.io/badge/Formats-Test%20%7C%20ODI%20%7C%20T20%20%7C%20T10%20%7C%20100--ball-FFC83D?style=flat-square"/>
</p>

20 demo matches, running in your browser: 12 international and 8 domestic, in Test, ODI, T20, T10 and the 100-ball format.

| Page | What it shows |
|---|---|
| 🏠 Home (`/live`) | The real live match |
| 📡 Live Scores (`/scores`) | Live, Recent and Upcoming matches, grouped by series |
| 🗓️ Schedule (`/schedule`) | Matches still to come, day by day, in IST and GMT |
| 🎯 Matches (`/matches`) | Live ticker, match cards, filters, search, matches grouped by day |
| 🏟️ Match (`/match/:id`) | 3D stadium, slow-motion replays, highlights, and tabs for commentary, scorecard, squads, graphs and match info |
| 👕 Teams (`/teams`) | All 32 teams, and each team's squad and matches |
| 🥇 Rankings (`/rankings`) | Teams, batters, bowlers and all-rounders, by format |
| 🏅 Series (`/series`) | Every series, its sponsor, its matches and its table |
| 📈 Points (`/points`) | Points tables (P, W, L, NR, Pts, NRR) that update when a match ends |
| 📊 Stats (`/stats`) | Stats Corner: podium, sortable table, 18 categories, filters |

<table>
<tr>
<td width="50%" valign="top">

#### 🏏 Real Cricket Rules
Wides, no-balls, free hits, strike changes, bowler limits, powerplays, chases, super overs, Test follow-on and draws, and a rare rain delay with a revised target.

</td>
<td width="50%" valign="top">

#### ⏱️ Demo Speed
One ball every 8 s on these 20 demo matches. Raise it at the bottom of the page. **Restart all matches** starts everything again.

</td>
</tr>
<tr>
<td valign="top">

#### 🖥️ Works on Any Computer
High, Medium and Low graphics, and a Simple 2D version that needs no graphics card. It picks the right one by itself and steps down if the computer is slow.

</td>
<td valign="top">

#### 💾 Saved in Your Browser
Matches pick up where they were after a reload.

</td>
</tr>
</table>

---

## 🧩 Module 5 — System Architecture

> [!NOTE]
> One server program does everything: the website, the API, the WebSocket and the simulator. One link, no CORS, simple to host. Run more copies with `REDIS_URL` set and they work together.

### 5.1 The big picture

```mermaid
flowchart LR
  subgraph B["🌐 Browser"]
    UI["React app"]
    ENG1["scoring.js"]
    SW["Service worker<br/>offline + alerts"]
    UI --- ENG1
  end

  subgraph S["🖧 Node server (1 or more)"]
    API["Express API"]
    HUB["WebSocket hub"]
    RUN["Match runner<br/>(leader only)"]
    ENG2["scoring.js"]
    AI["AI helpers<br/>+ number checker"]
    RUN --- ENG2
  end

  DB[("🍃 MongoDB")]
  R{{"🔴 Redis pub/sub"}}
  LLM["☁️ LLM providers<br/>Gemini · Groq · ..."]

  UI -->|REST| API
  UI <-->|"/ws"| HUB
  RUN -->|"1. save ball"| DB
  RUN -->|"2. announce"| HUB
  RUN -->|"2. announce"| R
  R --> HUB
  HUB -->|"missed balls"| DB
  API --> DB
  RUN -.->|background| AI
  API --> AI
  AI <--> LLM

  classDef client fill:#0c1324,stroke:#2ef2a4,color:#eef3ff
  classDef server fill:#0c1324,stroke:#38bdf8,color:#eef3ff
  classDef data fill:#0c1324,stroke:#ffc83d,color:#eef3ff
  classDef ai fill:#0c1324,stroke:#ff5c7a,color:#eef3ff
  class UI,ENG1,SW client
  class API,HUB,RUN,ENG2 server
  class DB,R data
  class AI,LLM ai
```

### 5.2 The five layers

<table>
<tr>
<td width="20%" valign="top" align="center">

**🖥️ Client**

React 19 + Vite<br/>three.js 3D stadium<br/>Service worker (PWA)<br/>Speech API

<sub><code>client/src</code></sub>

</td>
<td width="20%" valign="top" align="center">

**⚡ Realtime**

WebSocket hub<br/>Catch-up by <code>seq</code><br/>Redis bus between servers

<sub><code>server/src/realtime</code></sub>

</td>
<td width="20%" valign="top" align="center">

**🏏 Engine**

Ball simulator<br/>Pure scoring<br/>Win chance

<sub><code>server/src/engine</code></sub>

</td>
<td width="20%" valign="top" align="center">

**🤖 AI**

Commentary · Ask<br/>Chat moderation<br/>Number checker

<sub><code>server/src/ai</code></sub>

</td>
<td width="20%" valign="top" align="center">

**💾 Data**

MongoDB: balls, users, predictions<br/>Redis: pub/sub<br/>Leader lease

<sub><code>server/src/db.js</code></sub>

</td>
</tr>
</table>

### 5.3 The life of a ball

```mermaid
sequenceDiagram
  autonumber
  participant T as ⏱️ Leader timer
  participant SIM as simulator.js
  participant SC as scoring.js
  participant DB as 🍃 MongoDB
  participant HUB as WebSocket hub
  participant R as 🔴 Redis
  participant F as 📱 Fans
  participant BG as Background jobs

  T->>SIM: every ball (2.5 s by default)
  SIM->>SC: what happened on this ball
  SC-->>SIM: the new score
  Note over SIM,DB: First ball of an over? Lock the over first
  SIM->>DB: save ball with the next seq
  DB-->>SIM: saved
  SIM->>HUB: announce
  SIM->>R: announce to other servers
  HUB->>F: ball (type "ball", seq)
  SIM-)BG: commentary, predictions, summary, push alerts
  Note over BG: None of these can delay the next ball
```

### 5.4 How a reconnecting fan gets missed balls

```mermaid
sequenceDiagram
  participant F as 📱 Fan (last seq 57)
  participant HUB as WebSocket hub
  participant MEM as Memory (last 400 balls)
  participant DB as 🍃 MongoDB

  F->>HUB: /ws?matchId=demo&since=57
  HUB->>HUB: add fan to room, marked "catching up"
  HUB->>MEM: balls after 57?
  alt in memory
    MEM-->>HUB: 58, 59, 60 ...
  else older
    HUB->>DB: balls after 57
    DB-->>HUB: 58, 59, 60 ...
  end
  HUB->>F: 58, 59, 60 ... in order
  Note over HUB,F: A live ball during catch-up is not sent out of turn.<br/>The hub reads again, then sends only lastSent + 1.
```

### 5.5 Two servers, one match

We run **2 servers** side by side, sharing one MongoDB and one Redis. A fan can join either server and sees the same balls, in the same order, at the same moment.

```mermaid
flowchart TB
  F1["📱 Fans on server 1"] <-->|"/ws"| A
  F2["📱 Fans on server 2"] <-->|"/ws"| B

  A["🖧 Server 1 · port 4001<br/>leader: holds the 5 s lease,<br/>runs the match"]
  B["🖧 Server 2 · port 4002<br/>follower: sends balls to its fans,<br/>ready to take over"]

  DB[("🍃 MongoDB<br/>balls + lease")]
  R{{"🔴 Redis pub/sub"}}

  A -->|"1. save ball"| DB
  A -->|"2. publish ball"| R
  R -->|"ball"| B
  B -->|"missed balls"| DB
  B -.->|"Server 1 dies:<br/>takes the lease after 5 s"| DB

  classDef server fill:#0c1324,stroke:#38bdf8,color:#eef3ff
  classDef data fill:#0c1324,stroke:#ffc83d,color:#eef3ff
  classDef fan fill:#0c1324,stroke:#2ef2a4,color:#eef3ff
  class A,B server
  class DB,R data
  class F1,F2 fan
```

| | What happens |
|---|---|
| 👑 **One leader** | Only one server runs the match. It holds a 5 s lease in MongoDB and renews it. |
| 📣 **Shared through Redis** | The leader saves each ball, then publishes it on Redis. The other server sends it to its own fans. |
| 🔁 **Takeover** | If the leader stops normally, it gives the lease back at once. If it crashes, the other server takes over when the lease ends. |
| 🛟 **No lost balls** | If Redis drops a message, a check every 1.5 s finds the missing ball in MongoDB. If both servers try to save the same ball, the unique `seq` index lets only one win. |

**Where the 2 servers run**

| Where | How |
|---|---|
| 🐳 Docker Compose | `docker compose up --build` starts `app1` (port 4001) and `app2` (port 4002) with MongoDB and Redis |
| ⚙️ GitHub Actions | On every push, [ci.yml](.github/workflows/ci.yml) starts two servers, runs the contract tests on server 2, and load-tests 50 fans split across both |
| 🌐 Live link (Render) | One server on the free plan. The same code works as two servers as soon as `REDIS_URL` is set |

> In our test we killed the leader. The gap between two balls was 5 s once, and no ball was lost or repeated.

### 5.6 Data model (MongoDB)

| Collection | Main fields | Index |
|---|---|---|
| `users` | email, name, role, passwordHash (bcrypt) or googleId | unique `email` |
| `matches` | state (scorecard), seq, loopStartSeq, position (the lock), lastResult | `_id` |
| `balls` | matchId, seq, loop, innings, over, runs, extra, wicket, score, commentary | unique `matchId + seq` |
| `predictions` | matchId, loop, innings, over, userId, bucket, status, points | unique `matchId + loop + innings + over + userId` |
| `chat` | matchId, userId, name, text, at | `matchId + at` |
| `summaries`, `results` | innings summaries, final scores | unique `matchId + loop + innings` |
| `line_bank`, `leases`, `push`, `settings` | AI lines, leader lease, alert subscriptions, push keys | `_id` |

### 5.7 Key choices

| Choice | Why | Cost |
|---|---|---|
| Save before announcing | Replay is always complete | A few ms more on each ball |
| Full ball in each message | The browser needs no extra calls | About 1 KB per ball per fan |
| Keep only the last 8 matches of balls | A free database never fills up. Final scores are kept | `since=0` starts from the oldest kept ball |
| If the AI is down, chat uses the word filter alone | Chat keeps working | A clever insult can pass during that time |
| Leaderboard counted from predictions | Always correct | Needs a cache at large scale |

📖 More detail, including what breaks first at 100,000 fans, is in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 🔧 Module 6 — Under the Hood

<table>
<tr>
<td width="50%" valign="top">

#### 🖧 Two Servers, One Match
2 servers share balls through Redis. One holds a 5 second lease and runs the match. If it dies, the other takes over. Tested on every push. [See how](#55-two-servers-one-match)

</td>
<td width="50%" valign="top">

#### 🚀 Fast Under Load
1,000 fans in our test: 0 balls missed, 0 out of order, the slowest delivery 38 ms.

</td>
</tr>
<tr>
<td valign="top">

#### 🛡️ Crash-proof Scoring
`scoring.js` has no clock, database or randomness. Replaying the stored balls always gives the same scorecard.

</td>
<td valign="top">

#### 🧠 Smart with Free AI
Reusable AI lines with blanks, live lines while fans watch, and up to 4 AI providers that take over from each other.

</td>
</tr>
</table>

**Built with**

<p>
  <img src="https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB"/>
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white"/>
  <img src="https://img.shields.io/badge/WebSocket-010101?style=for-the-badge&logo=socketdotio&logoColor=white"/>
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white"/>
  <img src="https://img.shields.io/badge/Redis%20pub%2Fsub-DC382D?style=for-the-badge&logo=redis&logoColor=white"/>
  <img src="https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white"/>
  <img src="https://img.shields.io/badge/Web%20Push-FF6F00?style=for-the-badge&logo=googlechrome&logoColor=white"/>
  <img src="https://img.shields.io/badge/Speech%20API-4285F4?style=for-the-badge&logo=googleassistant&logoColor=white"/>
  <img src="https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white"/>
  <img src="https://img.shields.io/badge/Groq-F55036?style=for-the-badge&logoColor=white"/>
  <img src="https://img.shields.io/badge/three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white"/>
  <img src="https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black"/>
</p>

---

## 📂 Module 7 — Project Structure

```text
krikbuzz-live/
├── client/                    # React + Vite website
│   ├── public/                # icon.svg, app icons, manifest, service worker (sw.js)
│   └── src/
│       ├── landing/           # landing page (hero, sections)
│       ├── components/        # scoreboard, feed, scorecard, predict, chat, ask, charts
│       ├── features/match3d/  # three.js stadium: scene, cameras, quality levels, audio
│       ├── centre/            # match centre: 20 demo matches
│       │   ├── pages/         # scores, schedule, teams, rankings, series, points, stats, watch
│       │   ├── engine/        # in-browser match engine
│       │   └── data/          # teams, fixtures, names
│       └── lib/               # api, offline, push, speech, theme
├── server/
│   └── src/
│       ├── index.js           # one program: website + API + WebSocket + simulator
│       ├── engine/            # simulator.js, scoring.js, winChance.js, teams.js
│       ├── realtime/          # hub.js (WebSocket), bus.js (Redis)
│       ├── ai/                # commentary, ask, stats, guard (number checker), moderation
│       ├── services/          # runner (leader lease), auth, google, predictions, push, fans
│       └── routes/api.js      # REST API
├── scripts/loadtest.js        # load test: many fans, then all reconnect at once
├── docs/screenshots/          # images used in this README
├── .github/workflows/ci.yml   # tests two servers with Redis on every push
├── Dockerfile · docker-compose.yml · render.yaml
├── ARCHITECTURE.md
└── README.md
```

---

## 🔑 Module 8 — Test Logins

| Role | Email | Password |
|---|---|---|
| 🙋 Fan | `fan@krikbuzz.live` | `KrikFan2026` |
| 🛠️ Admin | `admin@krikbuzz.live` | `KrikAdmin2026` |

Or press **Menu, Log in or join, Try as a fan**.

> [!NOTE]
> An admin gets **Match controls** in the menu: bowl a six, take a wicket, change speed, pause. A pause ends by itself after 1 minute, so the demo stays live.

---

## 💻 Module 9 — Run It on Your Computer

<p>
  <img src="https://img.shields.io/badge/Node-20%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/MongoDB-local%20or%20Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white"/>
</p>

You need Node 20+ and MongoDB (local, or a free MongoDB Atlas database).

```bash
git clone https://github.com/ayushi48/krikbuzz.git
cd krikbuzz
cp .env.example .env      # Windows: copy .env.example .env   then fill it in
npm run build             # installs everything and builds the website
npm start                 # open http://localhost:4000
```

<details>
<summary><b>🛠️ Development (two terminals)</b></summary>
<br/>

For development use two terminals: `npm run dev:server` and `npm run dev:client` (then open http://localhost:5173).

</details>

<details>
<summary><b>🐳 Two servers with Redis</b></summary>
<br/>

Start 2 servers, MongoDB and Redis in one command:

```bash
docker compose up --build
```

Then open **http://localhost:4001** (server 1) and **http://localhost:4002** (server 2) side by side. Both show the same ball at the same moment. Stop one of them, and the other carries on with the match within 5 seconds.

This local setup uses its own logins from [docker-compose.yml](docker-compose.yml): `admin@krikbuzz.live` / `admin1234` and `fan@krikbuzz.live` / `fan12345`.

</details>

<details>
<summary><b>🔐 Google sign-in (optional)</b></summary>
<br/>

Create an OAuth client of type **Web application** in Google Cloud Console, add your site addresses under **Authorized JavaScript origins**, and put the client ID in `GOOGLE_CLIENT_ID`. No client secret is needed.

</details>

---

## 🧪 Module 10 — Tests

```bash
npm test                                                  # unit tests, no database needed
npm run test:contract                                     # checks the full API contract on localhost:4000
BASE_URL=https://your-app.example npm run test:contract   # the same on the live link
npm run load -- https://your-app.example 50 30            # 50 fans for 30 s, then all reconnect at once
npm run load -- http://localhost:4001 50 20 http://localhost:4002   # 50 fans split across 2 servers
```

| 👥 Fans | ❌ Balls missed | 🔀 Out of order | ⏱️ Slowest delivery | 🔁 Wrong replays after reconnect |
|:---:|:---:|:---:|:---:|:---:|
| 50 | 0 | 0 | 14 ms | 0 of 50 |
| 1000 | 0 | 0 | 38 ms | 0 of 1000 |

> [!TIP]
> Two servers with Redis are tested on every push by GitHub Actions ([ci.yml](.github/workflows/ci.yml)).

---

## 🔌 Module 11 — API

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

---

## ✅ Module 12 — Feature Status

| | Feature | Status |
|---|---|:---:|
| M1 | Sign up, log in, Google sign-in, fan and admin roles checked on the server | ✅ Done |
| M2 | Every ball stored with a sequence number, full scorecard, only legal balls count in an over | ✅ Done |
| M3 | WebSocket to every fan, missed balls replayed in order before live ones | ✅ Done |
| M4 | Predictions: locked at over start, one per fan per over, 10 / 3 points, live leaderboard | ✅ Done |
| M5 | Live chat, 5 messages per 10 s (429), word filter + AI moderation (422) | ✅ Done |
| M6 | AI commentary, "Ask the match" with refusals | ✅ Done |
| M7 | Mobile first, loading / empty / error states, keyboard and screen reader support | ✅ Done |
| G1 | Several servers with Redis pub/sub, automatic takeover if one dies | ✅ Done |
| G2 | Innings summary with 3 highlights | ✅ Done |
| Bonus | Wicket push alerts, offline scorecard (PWA), voice questions | ✅ Done |
| Extra | 3D stadium with video controls and highlights, 20 demo matches, 3 languages, win chance and graphs, a chat room for every match, dark and light colours | ✅ Done |

**Known limits**

- The live link runs one server on Render's free plan. Two servers are tested with Docker Compose and GitHub Actions.
- Voice questions need a browser with speech recognition, such as Chrome.
- On iPhone, wicket alerts need the site added to the Home Screen first.

---

## 📝 Module 13 — AI Usage Log

**AI inside the product**

| Where | What the AI does | What stops it from inventing things |
|---|---|---|
| Commentary | Writes reusable lines with blanks, and fresh lines while fans watch | Checked for numbers, names and events that are not in that ball |
| Ask the match | Picks a tool, or rewords a finished answer | Our code counts the numbers. The checker rejects any new number or name |
| Innings summary | Rewords 3 facts | Each line is checked against its own fact |
| Chat | Decides if a message is abusive | The word filter runs first and keeps working if the AI is down |

**AI used to build it**

- I used an AI coding assistant for planning, code, tests and documents.
- **My work:** I chose the features, pages and design, including the 3D stadium, highlights, separate match chats and themes.
- I tested each version in the browser, found problems and decided what to change.
- I handled the GitHub repo, the Render deployment and this submission.

---

## 👤 Module 14 — Author and Contributors

<table>
<tr>
<td width="140" align="center" valign="top">
  <a href="https://github.com/ayushi48"><img src="https://github.com/ayushi48.png" width="110" style="border-radius:50%" alt="Ayushi Kumari"/></a>
</td>
<td valign="top">

### Ayushi Kumari
**Author and developer of Krikbuzz Live**

Full-stack web developer and DSA enthusiast, building scalable architectures, efficient algorithms and high-performance web applications.

<p>
  <a href="https://github.com/ayushi48"><img src="https://img.shields.io/badge/GitHub-ayushi48-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub"/></a>
  <a href="https://krikbuzz-live-l77v.onrender.com"><img src="https://img.shields.io/badge/Project-Krikbuzz%20Live-FF3358?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Krikbuzz Live"/></a>
</p>

<a href="https://github.com/ayushi48"><img src="https://img.shields.io/github/followers/ayushi48?label=Follow&style=social" alt="Follow on GitHub"/></a>
<a href="https://github.com/ayushi48/krikbuzz"><img src="https://img.shields.io/github/stars/ayushi48/krikbuzz?style=social" alt="Star this repo"/></a>

</td>
</tr>
</table>

### 🤝 Contributors

<a href="https://github.com/ayushi48/krikbuzz/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=ayushi48/krikbuzz" alt="Contributors"/>
</a>

Want to help? Fork the repo, make a branch, and open a pull request. Please run `npm test` first.

<p align="center">
  <sub>If you like Krikbuzz Live, give it a ⭐ on GitHub.</sub>
</p>

<!-- ===================== FOOTER ===================== -->
<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0c8a62,55:0c1324,100:050913&height=120&section=footer" width="100%" alt="footer"/>
</p>
