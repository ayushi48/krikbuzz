// Many fans at once on a real server.
//   npm run load -- https://your-app.example 50 30      (url, fans, seconds)
import { createRequire } from 'node:module';
const WebSocket = createRequire(new URL('../server/package.json', import.meta.url))('ws');

const [url = 'http://localhost:4000', fans = '50', seconds = '30', url2] = process.argv.slice(2);
const bases = [url, url2].filter(Boolean); // two urls = fans split over two servers
const N = Number(fans); const SECS = Number(seconds);
const firstSeen = new Map(); const late = []; const clients = [];
let offset = Infinity; // our clock minus the server clock, from the fastest ping

const connect = (i, since) => new Promise((ok, no) => {
  const ws = new WebSocket(`${bases[i % bases.length].replace(/^http/, 'ws')}/ws?matchId=demo${since ? `&since=${since}` : ''}`);
  const c = { ws, i, seqs: [] };
  ws.on('message', (d) => {
    const now = Date.now(); const m = JSON.parse(d);
    if (m.type === 'pong') { const rtt = now - m.t; if (rtt < c.best || c.best === undefined) { c.best = rtt; offset = m.serverTime + rtt / 2 - now; } }
    if (m.type !== 'ball') return;
    c.seqs.push(m.seq);
    if (!c.replaying) { if (!firstSeen.has(m.seq)) firstSeen.set(m.seq, now); late.push({ seq: m.seq, ts: m.ts, now }); }
  });
  ws.on('open', () => { ws.send(JSON.stringify({ type: 'ping', t: Date.now() })); ok(c); });
  ws.on('error', no);
});

console.log(`${N} fans on ${bases.join(' and ')} for ${SECS} s ...`);
for (let i = 0; i < N; i += 50) clients.push(...await Promise.all(Array.from({ length: Math.min(50, N - i) }, (_, k) => connect(i + k))));
await new Promise((r) => { setTimeout(r, SECS * 1000); });

const spread = late.map((x) => x.now - firstSeen.get(x.seq));
const delay = late.map((x) => x.now + offset - x.ts).sort((a, b) => a - b);
const seqs = [...firstSeen.keys()].sort((a, b) => a - b).slice(1, -1); // edges may be cut off by our own start/stop
let missing = 0; let disorder = 0;
for (const c of clients) {
  const set = new Set(c.seqs); missing += seqs.filter((s) => !set.has(s)).length;
  c.seqs.forEach((s, k) => { if (k && s !== c.seqs[k - 1] + 1) disorder += 1; });
}
// Drop every fan, wait, bring them all back at the same moment.
const lastSeqs = clients.map((c) => c.seqs.at(-1)); clients.forEach((c) => c.ws.terminate());
await new Promise((r) => { setTimeout(r, 8000); });
const back = await Promise.all(clients.map((c, k) => connect(k, lastSeqs[k])));
await new Promise((r) => { setTimeout(r, 4000); });
const replayBad = back.filter((c, k) => c.seqs[0] !== lastSeqs[k] + 1 || c.seqs.some((s, j) => j && s !== c.seqs[j - 1] + 1)).length;
back.forEach((c) => c.ws.terminate());

const p = (q) => Math.round(delay[Math.min(delay.length - 1, Math.floor(delay.length * q))]);
const ok = !missing && !disorder && !replayBad && p(1) < 1000;
console.table({ 'balls checked': seqs.length, 'messages received': late.length, 'balls missed': missing, 'out of order or repeated': disorder,
  'delay p50 (ms)': p(0.5), 'delay p99 (ms)': p(0.99), 'delay max (ms)': p(1), 'first to last fan, max (ms)': Math.max(...spread),
  'reconnects with a wrong replay': `${replayBad} of ${N}` });
console.log(ok ? 'PASS: every ball reached every fan within 1 second' : 'FAIL'); process.exit(ok ? 0 : 1);
