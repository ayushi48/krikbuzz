import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { col, isDuplicate } from '../db.js';
import { publicState } from '../engine/scoring.js';
import { EVENTS } from '../engine/simulator.js';
import { bus } from '../realtime/bus.js';
import { ballsSince, hubStats, viewers } from '../realtime/hub.js';
import { createUser, issueToken, optionalAuth, publicUser, requireAdmin, requireAuth } from '../services/auth.js';
import { googleUser, verifyGoogle } from '../services/google.js';
import { hit, limit } from '../services/limits.js';
import { leaderboard, predict, split } from '../services/predictions.js';
import { runner } from '../services/runner.js';
import { pushKey, subscribe, unsubscribe, validSubscription } from '../services/push.js';
import { moderate } from '../ai/moderation.js';
import { askMatch } from '../ai/ask.js';
import { aiStats, hasLlm, providerStats } from '../ai/llm.js';
import { awake } from '../services/keepAwake.js';
import { fanCount, markGone, markSeen } from '../services/fans.js';
import { CHAT_ROOMS } from '../rooms.js';

const text = (v, max) => (typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max ? v.trim() : null);
const bad = (res, error, code = 'bad_request', status = 400) => res.status(status).json({ error, code });

export function api(runners) {
  const r = Router();
  const loggedIn = (user) => markSeen(user).catch((e) => console.error('[fans]', e.message));
  r.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // ---------- auth ----------
  r.post('/auth/signup', limit('signup', 200, 60000, (q) => q.ip), async (req, res) => {
    const email = text(req.body?.email, 200)?.toLowerCase();
    const name = text(req.body?.name, 40);
    const { password } = req.body || {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(res, 'Enter a valid email address');
    if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72) return bad(res, 'Password must be 6 to 72 characters');
    if (!name) return bad(res, 'Enter your name (up to 40 characters)');
    try {
      const user = await createUser({ email, password, name }); // always a fan
      loggedIn(user);
      res.status(201).json({ token: issueToken(user), user: publicUser(user) });
    } catch (e) {
      if (isDuplicate(e)) return bad(res, 'This email already has an account. Log in instead.', 'email_taken', 409);
      throw e;
    }
  });

  const DUMMY = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
  r.post('/auth/login', async (req, res) => {
    const email = text(req.body?.email, 200)?.toLowerCase(); const { password } = req.body || {};
    if (!email || typeof password !== 'string') return bad(res, 'Enter your email and password');
    const user = await col('users').findOne({ email });
    // Compare even when the user does not exist, so timing does not reveal which emails are registered.
    const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY);
    if (!user?.passwordHash || !ok) { // a Google-only account has no password to log in with
      const wait = await hit(`badlogin:${req.ip}:${email}`, 10, 10 * 60000);
      if (wait) return bad(res, 'Too many wrong tries. Wait a few minutes.', 'rate_limited', 429);
      return bad(res, 'Wrong email or password', 'bad_login', 401);
    }
    loggedIn(user);
    res.json({ token: issueToken(user), user: publicUser(user) });
  });

  r.post('/auth/google', limit('google', 60, 60000, (q) => q.ip), async (req, res) => {
    if (!config.googleClientId) return bad(res, 'Google sign-in is not set up on this server', 'google_off', 503);
    if (typeof req.body?.credential !== 'string') return bad(res, 'Google did not send a sign-in token');
    let person;
    try { person = await verifyGoogle(req.body.credential, config.googleClientId); }
    catch { return bad(res, 'Google sign-in failed. Try again.', 'bad_google_token', 401); }
    const user = await googleUser(person);
    loggedIn(user);
    res.json({ token: issueToken(user), user: publicUser(user) });
  });
  r.get('/config', (_req, res) => res.json({ googleClientId: config.googleClientId }));

  // One tap to try the app, no form.
  r.post('/auth/guest', limit('guest', 30, 60000, (q) => q.ip), async (_req, res) => {
    const id = crypto.randomBytes(4).toString('hex');
    const user = await createUser({ email: `guest-${id}@guest.invalid`, password: crypto.randomBytes(16).toString('hex'),
      name: `Fan ${id.slice(0, 4).toUpperCase()}`, guest: true });
    loggedIn(user);
    res.status(201).json({ token: issueToken(user), user: publicUser(user) });
  });
  r.get('/auth/me', requireAuth, (req, res) => { loggedIn(req.user); res.json({ user: publicUser(req.user) }); });
  // An open page of a logged-in fan checks in; logging out takes the fan off the counter at once.
  r.post('/auth/seen', requireAuth, async (req, res) => { await markSeen(req.user); res.json({ ok: true }); });
  r.post('/auth/logout', requireAuth, async (req, res) => { await markGone(req.user); res.json({ ok: true }); });

  // ---------- matches ----------
  const summaryOf = (m) => {
    const s = publicState(m.state);
    return { id: m._id, title: m.title, status: m.status, loop: s.loop, seq: s.seq, venue: s.venue, teams: Object.values(s.teams).map(({ players, ...t }) => t),
      innings: s.innings.map((i) => ({ number: i.number, batting: i.batting, score: i.score })), result: s.result, viewers: viewers(m._id) };
  };
  r.get('/matches', async (_req, res) => res.json({ matches: (await col('matches').find({}).toArray()).map(summaryOf) }));

  r.param('id', (req, res, next, id) => (runners[id] ? next() : bad(res, 'Match not found', 'not_found', 404)));

  r.get('/matches/:id', async (req, res) => {
    const m = await col('matches').findOne({ _id: req.params.id });
    res.json({ match: summaryOf(m), scorecard: publicState(m.state), state: m.state, position: m.position, fans: await fanCount(), ballMs: runners[req.params.id].speedMs,
      loopStartSeq: m.loopStartSeq, lastResult: m.lastResult, serverTime: Date.now() });
  });

  r.get('/matches/:id/balls', async (req, res) => {
    const since = req.query.since ?? '0';
    if (!/^\d{1,12}$/.test(since)) return bad(res, 'since must be a whole number, 0 or more');
    res.json({ balls: await ballsSince(req.params.id, Number(since)) });
  });

  r.get('/matches/:id/summaries', async (req, res) => {
    const rows = await col('summaries').find({ matchId: req.params.id }, { projection: { _id: 0 } }).sort({ loop: -1, innings: -1 }).limit(4).toArray();
    res.json({ summaries: rows });
  });

  // ---------- predictions ----------
  r.post('/matches/:id/predictions', requireAuth, async (req, res) => {
    const prediction = await predict(req.params.id, req.user, req.body || {});
    const { loop, innings, over } = prediction;
    const share = await split(req.params.id, loop, innings, over);
    bus.toRoom(req.params.id, { type: 'prediction_split', loop, ...share });
    res.status(201).json({ prediction, split: share });
  });
  r.get('/matches/:id/predictions/me', requireAuth, async (req, res) => {
    const predictions = await col('predictions').find({ matchId: req.params.id, userId: String(req.user._id) },
      { projection: { _id: 0 } }).sort({ at: -1 }).limit(60).toArray();
    res.json({ predictions });
  });
  r.get('/matches/:id/leaderboard', async (req, res) => {
    const { position } = await col('matches').findOne({ _id: req.params.id }, { projection: { position: 1 } });
    const scope = req.query.scope === 'match' ? 'match' : 'all';
    const rows = await leaderboard(req.params.id, scope === 'match' ? position.loop : null);
    res.json({ scope, leaderboard: rows.slice(0, 50) });
  });

  // ---------- chat ----------
  // Every match has its own chat. The main match starts a new, empty chat with each new match (loop).
  r.param('room', (req, res, next, room) => (runners[room] || CHAT_ROOMS.includes(room) ? next() : bad(res, 'Match not found', 'not_found', 404)));
  const chatKey = async (room) => {
    if (!runners[room]) return { matchId: room };
    const { position } = await col('matches').findOne({ _id: room }, { projection: { position: 1 } });
    return { matchId: room, loop: position.loop };
  };
  r.get('/matches/:room/chat', async (req, res) => {
    const [rows, fans] = await Promise.all([col('chat').find(await chatKey(req.params.room)).sort({ at: -1 }).limit(50).toArray(), fanCount()]);
    res.json({ fans, messages: rows.reverse().map(({ _id, matchId, ...m }) => ({ id: String(_id), ...m })) });
  });
  r.post('/matches/:room/chat', requireAuth, limit('chat', 5, 10000), async (req, res) => {
    const body = text(req.body?.text, 300);
    if (!body) return bad(res, 'Write a message of 1 to 300 characters');
    const check = await moderate(body);
    if (!check.ok) return bad(res, 'This message was blocked. Keep the chat friendly.', 'blocked', 422);
    const doc = { ...(await chatKey(req.params.room)), userId: String(req.user._id), name: req.user.name, role: req.user.role, text: body, at: Date.now() };
    const { insertedId } = await col('chat').insertOne({ ...doc });
    const message = { id: String(insertedId), ...doc };
    bus.toRoom(req.params.room, { type: 'chat', message });
    res.status(201).json({ message });
  });

  // ---------- ask ----------
  r.post('/matches/:id/ask', optionalAuth, limit('ask', 20, 60000), async (req, res) => {
    const question = text(req.body?.question, 300);
    if (!question) return bad(res, 'Ask a question of 1 to 300 characters');
    res.json(await askMatch(req.params.id, question, ['hi', 'hing'].includes(req.body.lang) ? req.body.lang : 'en'));
  });

  // ---------- admin ----------
  r.post('/matches/:id/simulate', requireAdmin, async (req, res) => {
    const { action = 'ball', event, ms } = req.body || {};
    if (!['ball', 'pause', 'resume', 'speed'].includes(action)) return bad(res, 'action must be ball, pause, resume or speed');
    if (event !== undefined && !EVENTS.includes(event)) return bad(res, `event must be one of ${EVENTS.join(', ')}`);
    if (action === 'speed' && !(Number.isInteger(ms) && ms >= 500 && ms <= 3000)) return bad(res, 'ms must be 500 to 3000 (a ball at least every 3 s)');
    const cmd = { matchId: req.params.id, action, event, ms, from: config.instanceId };
    const m = runners[req.params.id];
    if (action === 'speed') bus.toRoom(req.params.id, { type: 'speed', ms }); // pages pace the 3D view to the new rhythm
    if (m.isLeader()) return res.json({ ok: true, action, ball: (await m.control(cmd)) || undefined });
    bus.publish('control', cmd);
    res.json({ ok: true, action, queued: true });
  });

  // ---------- push + status ----------
  r.get('/push/key', (_req, res) => res.json({ key: pushKey() }));
  r.post('/matches/:id/push', limit('push', 20, 60000, (q) => q.ip), async (req, res) => {
    if (!validSubscription(req.body)) return bad(res, 'Not a valid browser push subscription');
    await subscribe(req.params.id, req.body);
    res.status(201).json({ ok: true, hours: 2 });
  });
  r.delete('/matches/:id/push', async (req, res) => { await unsubscribe(req.body?.endpoint); res.json({ ok: true }); });

  r.get('/stats', (_req, res) => {
    const id = Object.keys(runners)[0];
    res.json({ instance: config.instanceId, leader: runner.leader, bus: bus.mode(), uptimeSeconds: Math.round(process.uptime()),
      memoryMb: Math.round(process.memoryUsage().rss / 1048576), viewers: viewers(id), saveMs: runner.lastSaveMs, ...hubStats,
      ai: { ready: hasLlm(), ...aiStats, providers: providerStats() }, keepAwake: { on: Boolean(awake.url), lastOk: awake.lastOk, fails: awake.fails } });
  });

  r.use((_req, res) => bad(res, 'No such API route', 'not_found', 404));
  return r;
}
