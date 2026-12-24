# Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React app] --- ENG1[scoring.js]
    SW[Service worker: offline + alerts]
  end
  subgraph Server["Node server (1 or more)"]
    API[Express API]
    HUB[WebSocket hub]
    RUN["Match runner (leader only)"] --- ENG2[scoring.js]
    AI[AI helpers + number checker]
  end
  DB[(MongoDB)]
  R{{Redis pub/sub}}
  LLM[LLM providers]
  UI -->|REST| API
  UI <-->|/ws| HUB
  RUN -->|1. save ball| DB
  RUN -->|2. announce| HUB
  RUN -->|2. announce| R
  R --> HUB
  HUB -->|missed balls| DB
  API --> DB
  RUN -.->|background| AI
  API --> AI
  AI <--> LLM
```

One server program does everything: website, API, WebSocket and simulator. One link, no CORS, simple to host. Run more copies with `REDIS_URL` set and they work together.

## The life of a ball

1. The leader's timer fires every 2.5 s. `simulator.js` decides what happens, `scoring.js` works out the new score.
2. If it is the first ball of an over, the over is **locked** in the database first.
3. The ball is **saved** with the next `seq`.
4. Only then is it **announced** to all fans, here and through Redis on other servers.
5. In the background: commentary, prediction scoring, summary, push alerts. None of these can delay the next ball.

## How a reconnecting fan gets missed balls

The browser reconnects with its last seq: `/ws?matchId=demo&since=57`.

- The hub adds the fan to the room first, marked "catching up", and only then reads the past. So no ball can fall in between.
- It sends 58, 59, 60 ... from memory (last 400 balls) or from MongoDB.
- If a live ball arrives during this, it is not sent out of turn. The hub sets a flag and reads again.
- After that, each fan has a `lastSent` number, and the hub only sends `lastSent + 1`. If there is a hole, it catches up again.

This works because a ball is always saved before it is announced: storage is never behind the live feed.

If Redis loses a message, a small check every 1.5 s finds the missing ball in MongoDB.

## How the AI is stopped from inventing stats

- **The AI never gives us a number.** For "Ask the match", code in `stats.js` counts the answer from stored balls. The AI only picks which counter to use, or rewords the finished sentence.
- **Number checker** (`guard.js`). Every number in an AI text must exist in the facts. It also reads words such as "fifty", and Hindi such as "शतक" and "४५". One wrong number and the text is thrown away. We show our own sentence instead.
- **Name and event check.** A line cannot name a player who is not part of that ball, or say "six" when it was a single.
- **Refusal.** Questions about the future, other matches or people who are not playing are refused.
- **Limit of this check:** it proves each number is in the facts, not that the sentence uses it perfectly. That is why the facts given for each line are very small.

## Commentary with a tiny free quota

One ball every 2.5 s is 34,560 balls a day. Free AI plans allow far fewer calls than that. So:

1. **Line bank.** The AI writes reusable lines with blanks (`{batter}`, `{bowler}`) and no numbers. They are filled from the ball at once. A few calls cover endless balls.
2. **Live lines.** While fans are watching, one call covers up to 8 recent balls. The line replaces the first one if it passes the checks.
3. **No AI at all:** hand-written lines.

Every ball says where its line came from: `commentarySource` is `ai-live`, `ai-bank` or `template`.

## Predictions

- **No double predictions:** a unique index on `(matchId, loop, innings, over, userId)`. The database refuses the second one, even if 5 requests arrive together.
- **Lock:** save the prediction, then read the lock again. If the over has started, remove it and answer 409. The lock is written before the first ball, so nothing can be saved after seeing it.
- **Why `loop`:** the demo repeats forever, so "innings 1, over 1" comes again in each match.
- **Scoring can safely run twice.** Points are stored on each prediction and the leaderboard adds them up, so there is no counter that can drift.

## Google sign-in

- The browser gets a signed ID token from Google and sends it to `POST /api/auth/google`. The server checks the signature with Google's public keys, and that the token was made for our site, by Google, and is still valid. Then it gives our own login token, so the rest of the app does not care how a fan signed in.
- New Google users are always fans. The role never comes from Google or from the browser.
- If the email already has a password account, we answer 409 and do not join the two. We never checked who owns that email, so joining could let a stranger who signed up with it first share the account.

## Data model (MongoDB)

| Collection | Main fields | Index |
|---|---|---|
| `users` | email, name, role, passwordHash (bcrypt) or googleId | unique `email` |
| `matches` | state (scorecard), seq, loopStartSeq, position (the lock), lastResult | `_id` |
| `balls` | matchId, seq, loop, innings, over, runs, extra, wicket, score, commentary | unique `matchId + seq` |
| `predictions` | matchId, loop, innings, over, userId, bucket, status, points | unique, see above |
| `chat` | matchId, userId, name, text, at | `matchId + at` |
| `summaries`, `results` | innings summaries, final scores | unique `matchId + loop + innings` |
| `line_bank`, `leases`, `push`, `settings` | AI lines, leader lease, alert subscriptions, push keys | `_id` |

`scoring.js` has no database, clock or randomness in it. So replaying stored balls always gives the same scorecard. We use that for crash recovery, for the replay slider, and to keep the browser's scorecard live without asking the server.

## More than one server

- Only one server may run the match. It holds a 5 s lease in MongoDB. If it stops normally, it gives the lease back at once. If it crashes, another server takes over when the lease ends.
- In our test we killed the leader. The gap between two balls was 5 s once, and no ball was lost or repeated.
- If two servers ever tried to save the same ball, the unique `seq` index lets only one win.

## Trade-offs

| Choice | Why | Cost |
|---|---|---|
| Save before announcing | Replay is always complete | A few ms more on each ball |
| Full ball in each message | The browser needs no extra calls | About 1 KB per ball per fan |
| Keep only the last 8 matches of balls | A free database never fills up. Final scores are kept | `since=0` starts from the oldest kept ball |
| If the AI is down, chat uses the word filter alone | Chat keeps working | A clever insult can pass during that time |
| Leaderboard counted from predictions | Always correct | Needs a cache at large scale |
| 7-day login token in browser storage | Simple Bearer login | A stolen token works until it ends. A strict content policy lowers that risk |

## What breaks first at 100,000 fans

1. **Sending.** 100,000 fans x 1 KB every 2.5 s is about 40 MB per second. One Node process cannot do that well. We would run many hub servers behind a load balancer (Redis is already in place), and send a smaller ball message.
2. **Everyone reconnecting at once.** Browsers wait a random time before they return, and the last 400 balls come from memory, so MongoDB is not hit. The first page load would move to a CDN with a 1 s cache.
3. **Chat and reactions.** Every message goes to every fan, so this grows much faster than balls. We would split chat into rooms and send reactions as totals once a second.
4. **Leaderboard.** It is added up from all predictions. We would move it to a Redis sorted set.
5. **AI moderation.** One call per message is too slow and costly. We would check in groups and use a small model first.
