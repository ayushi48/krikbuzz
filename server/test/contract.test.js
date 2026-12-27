// Checks the required contract on a RUNNING server.
//   BASE_URL=https://your-app.example npm run test:contract
import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';

const BASE = (process.env.BASE_URL || 'http://localhost:4000').replace(/\/$/, '');
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@krikbuzz.live', password: process.env.ADMIN_PASSWORD || 'admin1234' };
const id = Date.now().toString(36);
// A unique but normal sentence: the AI moderator distrusts random letters.
const line = `What a shot, that is number ${Date.now() % 1000000}`;
const call = async (method, path, body, token) => {
  const res = await fetch(`${BASE}/api${path}`, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: res.status, headers: res.headers, body: await res.json() };
};
const signup = async (n) => (await call('POST', '/auth/signup', { email: `t-${id}-${n}@test.dev`, password: 'secret123', name: `Tester ${n}` })).body.token;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const latest = async () => (await call('GET', '/matches/demo')).body;

function listen(since) {
  const ws = new WebSocket(`${BASE.replace(/^http/, 'ws')}/ws?matchId=demo${since === undefined ? '' : `&since=${since}`}`);
  const got = { balls: [], all: [], ws };
  ws.on('message', (d) => { const m = JSON.parse(d); got.all.push(m); if (m.type === 'ball') got.balls.push(m); });
  got.open = new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); });
  got.until = async (fn, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { const r = fn(got); if (r) return r; await sleep(30); } throw new Error('timed out'); };
  return got;
}
const inOrder = (balls) => balls.forEach((b, i) => i && assert.equal(b.seq, balls[i - 1].seq + 1, 'no gap, no repeat, in order'));

test('health', async () => { const r = await call('GET', '/health'); assert.equal(r.status, 200); assert.equal(r.body.status, 'ok'); });

test('auth: sign up, log in, wrong password, duplicate email, role cannot be chosen', async () => {
  const email = `a-${id}@test.dev`;
  const s = await call('POST', '/auth/signup', { email, password: 'secret123', name: 'A', role: 'admin' });
  assert.equal(s.status, 201); assert.ok(s.body.token); assert.equal(s.body.user.role, 'fan'); assert.equal(s.body.user.passwordHash, undefined);
  assert.equal((await call('POST', '/auth/signup', { email, password: 'secret123', name: 'A' })).status, 409);
  const l = await call('POST', '/auth/login', { email, password: 'secret123' }); assert.equal(l.status, 200); assert.ok(l.body.token);
  assert.equal((await call('POST', '/auth/login', { email, password: 'nope-nope' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: { $gt: '' }, password: 'x' })).status, 400);
  assert.equal((await call('POST', '/auth/signup', { email: 'bad', password: 'secret123', name: 'A' })).status, 400);
});

test('a fake Google token is refused', async () => {
  const r = await call('POST', '/auth/google', { credential: 'aaa.bbb.ccc' });
  assert.ok([401, 503].includes(r.status)); // 503 = Google sign-in is not set up
});

test('simulate is admin only', async () => {
  assert.equal((await call('POST', '/matches/demo/simulate', {})).status, 401);
  assert.equal((await call('POST', '/matches/demo/simulate', {}, await signup('sim'))).status, 403);
  const a = await call('POST', '/auth/login', ADMIN);
  if (a.status !== 200) return; // no admin login given for this server
  assert.equal((await call('POST', '/matches/demo/simulate', {}, a.body.token)).status, 200);
});

test('matches, balls since, 404 and bad input', async () => {
  const m = await call('GET', '/matches'); assert.ok(m.body.matches.some((x) => x.id === 'demo'));
  const { match } = await latest();
  const r = await call('GET', `/matches/demo/balls?since=${Math.max(0, match.seq - 5)}`);
  assert.ok(r.body.balls.length >= Math.min(5, match.seq)); inOrder(r.body.balls);
  assert.equal((await call('GET', '/matches/nope/balls?since=0')).status, 404);
  assert.equal((await call('GET', '/matches/demo/balls?since=abc')).status, 400);
});

test('websocket: a ball at least every 3 s, and a reconnecting fan gets every missed ball first', { timeout: 60000 }, async () => {
  const a = listen(); await a.open;
  await a.until((g) => g.balls.length >= 4, 20000);
  for (let i = 1; i < 4; i += 1) assert.ok(a.balls[i].ts - a.balls[i - 1].ts <= 3000);
  const last = a.balls.at(-1).seq; a.ws.terminate();
  await sleep(6500);
  const b = listen(last); await b.open;
  await b.until((g) => g.balls.length >= 5, 20000); b.ws.terminate();
  assert.equal(b.balls[0].seq, last + 1); inOrder(b.balls);
  assert.ok(b.all.find((m) => m.type === 'hello').missed >= 2);
});

test('predictions: accepted, no double, locked once the over starts, scored', { timeout: 90000 }, async () => {
  const token = await signup('pred'); const g = listen(); await g.open;
  // Wait for a point with at least 2 balls left in the over, so the next one cannot start under us.
  const ball = await g.until((x) => x.balls.findLast((b) => b.score.legalBalls % 6 <= 3 && b.score.legalBalls % 6 > 0 && b.over < 19 && b.score.wickets < 9 && !b.endOfInnings), 60000);
  const next = { innings: ball.innings, over: ball.over + 1, bucket: '6-10' };
  assert.equal((await call('POST', '/matches/demo/predictions', next)).status, 401);
  assert.equal((await call('POST', '/matches/demo/predictions', { ...next, bucket: '7' }, token)).status, 400);
  // The same prediction sent 5 times at once: exactly one wins.
  const five = await Promise.all(Array.from({ length: 5 }, () => call('POST', '/matches/demo/predictions', next, token)));
  assert.deepEqual(five.map((r) => r.status).sort(), [201, 409, 409, 409, 409]);
  assert.equal((await call('POST', '/matches/demo/predictions', { ...next, over: ball.over }, token)).status, 409);
  const done = await g.until((x) => x.balls.find((b) => b.innings === next.innings && b.over === next.over && b.endOfOver), 60000);
  await sleep(700); g.ws.terminate();
  const mine = (await call('GET', '/matches/demo/predictions/me', null, token)).body.predictions[0];
  const r = done.overRuns; const want = r >= 6 && r <= 10 ? 10 : 3;
  assert.equal(mine.runs, r); assert.equal(mine.points, want);
  const board = (await call('GET', '/matches/demo/leaderboard')).body.leaderboard;
  assert.ok(Array.isArray(board));
});

test('chat: live to others, 422 for abuse, 429 after 5 messages in 10 s', { timeout: 30000 }, async () => {
  const token = await signup('chat'); const g = listen(); await g.open; await sleep(300);
  assert.equal((await call('POST', '/matches/demo/chat', { text: 'hi' })).status, 401);
  assert.equal((await call('POST', '/matches/demo/chat', { text: line }, token)).status, 201);
  await g.until((x) => x.all.find((m) => m.type === 'chat' && m.message.text === line), 3000); g.ws.terminate();
  assert.equal((await call('POST', '/matches/demo/chat', { text: 'you are a bastard' }, token)).status, 422);
  assert.equal((await call('POST', '/matches/demo/chat', { text: '  ' }, token)).status, 400);
  await call('POST', '/matches/demo/chat', { text: 'one' }, token); await call('POST', '/matches/demo/chat', { text: 'two' }, token);
  const sixth = await call('POST', '/matches/demo/chat', { text: 'three' }, token);
  assert.equal(sixth.status, 429); assert.ok(Number(sixth.headers.get('retry-after')) > 0);
});

test('ask: answers from the data, refuses the rest', async () => {
  const top = await call('POST', '/matches/demo/ask', { question: 'Who is the top scorer?' });
  assert.equal(top.status, 200); assert.ok(top.body.answer.length > 10); assert.ok(!top.body.refused);
  for (const q of ['Who will win?', 'What is the weather?', 'How many runs did Virat Kohli score?']) {
    assert.equal((await call('POST', '/matches/demo/ask', { question: q })).body.refused, true, q);
  }
  assert.equal((await call('POST', '/matches/demo/ask', {})).status, 400);
});

test('chat: every match has its own chat', { timeout: 15000 }, async () => {
  const token = await signup('rooms'); const words = line.replace('What', 'Wow, what');
  const texts = async (room) => (await call('GET', `/matches/${room}/chat`)).body.messages.map((m) => m.text);
  assert.equal((await call('POST', '/matches/m01/chat', { text: words }, token)).status, 201);
  assert.ok((await texts('m01')).includes(words));
  assert.ok(!(await texts('m02')).includes(words)); assert.ok(!(await texts('demo')).includes(words));
  assert.equal((await call('GET', '/matches/m99/chat')).status, 404);
});

test('fans: one more after a log in, one less after a log out', { timeout: 15000 }, async () => {
  const fans = async () => (await latest()).fans; const before = await fans();
  const a = await signup('fan1'); const b = await signup('fan2'); await sleep(300);
  assert.equal(await fans(), before + 2);
  assert.equal((await call('POST', '/auth/logout', {}, a)).status, 200); assert.equal(await fans(), before + 1);
  await call('POST', '/auth/seen', {}, a); assert.equal(await fans(), before + 2, 'back when the page checks in again');
  for (const t of [a, b]) await call('POST', '/auth/logout', {}, t);
  assert.equal(await fans(), before);
});
