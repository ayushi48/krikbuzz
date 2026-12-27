// WebSocket hub: sends every ball to every fan, in order, exactly once.
//
// Rule 1: a ball is saved in the database BEFORE it is announced. So the database is never behind the hub.
// Rule 2: each client remembers `lastSent`. We only send seq = lastSent + 1.
//         If a ball is not the next one, we stop and catch up from storage first.
import { WebSocketServer } from 'ws';
import { config } from '../config.js';
import { col } from '../db.js';
import { bus } from './bus.js';

const RECENT = 400;                // balls kept in memory, so 10,000 fans reconnecting do not hit the database
const MAX_BUFFER = 1024 * 1024;    // a client this far behind is dropped; it will reconnect and catch up
const EMOJIS = ['🔥', '👏', '😱', '😂', '❤️', '🏏'];

const rooms = new Map();           // matchId -> { clients:Set, recent:[], lastBallAt }
const remoteViewers = new Map();   // instanceId -> { counts, at }
export const hubStats = { ballsSent: 0, replays: 0, replayedBalls: 0, dropped: 0, fanoutMs: 0 };

const room = (id) => {
  if (!rooms.has(id)) rooms.set(id, { clients: new Set(), recent: [], lastBallAt: Date.now() });
  return rooms.get(id);
};
const cleanBall = ({ _id, matchId, ...b }) => ({ type: 'ball', matchId, ...b });

export async function ballsSince(matchId, since, limit = 0) {
  const { recent } = room(matchId);
  // Memory can answer only if it holds the ball right after `since`.
  if (recent.length && recent[0].seq <= since + 1) return recent.filter((b) => b.seq > since);
  const cur = col('balls').find({ matchId, seq: { $gt: since } }).sort({ seq: 1 });
  if (limit) cur.limit(limit);
  return (await cur.toArray()).map(cleanBall);
}

function sendBall(c, ball, raw) {
  c.ws.send(raw || JSON.stringify(ball));
  c.lastSent = ball.seq;
  hubStats.ballsSent += 1;
}

async function catchUp(matchId, c) {
  c.catching = true;
  try {
    do {
      c.dirty = false; // set again by onBall if a live ball arrives while we wait for storage
      const missed = await ballsSince(matchId, c.lastSent);
      if (missed.length) { hubStats.replays += 1; hubStats.replayedBalls += missed.length; }
      for (const ball of missed) if (ball.seq > c.lastSent) sendBall(c, ball);
    } while (c.dirty && c.ws.readyState === 1);
  } catch (e) {
    console.error('[hub] catch-up failed', e.message);
    c.ws.close(1011, 'replay failed'); // the client reconnects with its last seq
  } finally { c.catching = false; }
}

function onBall(matchId, ball) {
  const r = room(matchId);
  const last = r.recent.at(-1);
  if (last && ball.seq <= last.seq) return;              // seen already
  if (last && ball.seq !== last.seq + 1) r.recent = [];  // a hole: do not trust memory
  r.recent.push(ball);
  if (r.recent.length > RECENT) r.recent.shift();
  r.lastBallAt = Date.now();

  const raw = JSON.stringify(ball); // turned into text once, not once per fan
  const t0 = performance.now();
  for (const c of r.clients) {
    if (c.ws.readyState !== 1) continue;
    if (c.ws.bufferedAmount > MAX_BUFFER) { hubStats.dropped += 1; c.ws.terminate(); continue; }
    if (c.catching) c.dirty = true;
    else if (ball.seq === c.lastSent + 1) sendBall(c, ball, raw);
    else if (ball.seq > c.lastSent) catchUp(matchId, c);
  }
  hubStats.fanoutMs = Math.round((performance.now() - t0) * 100) / 100;
}

function onRoom({ matchId, payload }) {
  if (payload.type === 'ball') return onBall(matchId, payload);
  if (payload.type === 'commentary') {
    // keep memory equal to the database, so replays carry the final line
    const b = room(matchId).recent.find((x) => x.seq === payload.seq);
    if (b) { b.commentary = payload.commentary; b.commentarySource = payload.source; }
  }
  const raw = JSON.stringify(payload);
  for (const c of room(matchId).clients) if (c.ws.readyState === 1) c.ws.send(raw);
}

export function viewers(matchId) {
  let n = room(matchId).clients.size;
  for (const [id, v] of remoteViewers) {
    if (Date.now() - v.at > 12000) remoteViewers.delete(id); else n += v.counts[matchId] || 0;
  }
  return n;
}

export function startHub(server, matchIds, chatRooms = []) {
  const all = [...matchIds, ...chatRooms]; // chat rooms carry messages, reactions and viewer counts, but no balls
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  bus.on('room', onRoom);
  bus.on('viewers', (v) => { if (v.id !== config.instanceId) remoteViewers.set(v.id, { counts: v.counts, at: Date.now() }); });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://x');
    const matchId = url.searchParams.get('matchId');
    const reject = (line) => socket.end(`HTTP/1.1 ${line}\r\nConnection: close\r\n\r\n`);
    socket.on('error', () => {});
    if (url.pathname !== '/ws') return reject('404 Not Found');
    if (!all.includes(matchId)) return reject('404 Not Found');
    wss.handleUpgrade(req, socket, head, (ws) => join(ws, matchId, url.searchParams.get('since')));
  });

  async function join(ws, matchId, sinceParam) {
    const r = room(matchId);
    const c = { ws, lastSent: 0, catching: true, dirty: false, alive: true, reactAt: 0 };
    ws.on('pong', () => { c.alive = true; });
    ws.on('error', () => {});
    ws.on('close', () => { r.clients.delete(c); });
    ws.on('message', (data) => onMessage(matchId, c, data));
    // Join the room first (as "catching up"), then read the past. No ball can slip in between.
    r.clients.add(c);
    const latest = r.recent.at(-1)?.seq
      ?? (await col('balls').find({ matchId }).sort({ seq: -1 }).limit(1).toArray())[0]?.seq ?? 0;
    const since = /^\d+$/.test(sinceParam || '') ? Number(sinceParam) : latest;
    c.lastSent = Math.min(since, latest);
    if (ws.readyState !== 1) return;
    ws.send(JSON.stringify({ type: 'hello', matchId, latestSeq: latest, missed: latest - c.lastSent,
      viewers: viewers(matchId), serverTime: Date.now() }));
    await catchUp(matchId, c);
  }

  // Dead connections are found with ping/pong and closed.
  const beat = setInterval(() => {
    for (const r of rooms.values()) for (const c of r.clients) {
      if (!c.alive) { c.ws.terminate(); continue; }
      c.alive = false; c.ws.ping();
    }
  }, 25000);

  let lastShown = {};
  const count = setInterval(() => {
    const counts = {};
    for (const id of all) counts[id] = room(id).clients.size;
    bus.publish('viewers', { id: config.instanceId, counts });
    for (const id of all) {
      const n = viewers(id);
      if (lastShown[id] !== n) { lastShown[id] = n; onRoom({ matchId: id, payload: { type: 'viewers', count: n } }); }
    }
  }, 3000);

  // Safety net: if Redis loses a message, this server still finds the ball in the database.
  const watchdog = setInterval(async () => {
    for (const id of matchIds) {
      const r = room(id);
      if (!r.clients.size || Date.now() - r.lastBallAt < config.ballMs + 1500) continue;
      const from = r.recent.at(-1)?.seq ?? Math.min(...[...r.clients].map((c) => c.lastSent));
      const found = await col('balls').find({ matchId: id, seq: { $gt: from } }).sort({ seq: 1 }).limit(50).toArray().catch(() => []);
      for (const b of found) onBall(id, cleanBall(b));
    }
  }, 1500);

  return () => {
    [beat, count, watchdog].forEach(clearInterval);
    for (const r of rooms.values()) for (const c of r.clients) c.ws.close(1012, 'server restart');
  };
}

function onMessage(matchId, c, data) {
  let m; try { m = JSON.parse(data); } catch { return; }
  if (m?.type === 'ping') return c.ws.send(JSON.stringify({ type: 'pong', t: m.t, serverTime: Date.now() }));
  if (m?.type === 'reaction' && EMOJIS.includes(m.emoji) && Date.now() - c.reactAt > 400) {
    c.reactAt = Date.now();
    bus.toRoom(matchId, { type: 'reaction', emoji: m.emoji });
  }
}
