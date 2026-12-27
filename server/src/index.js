import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { config } from './config.js';
import { connectDb, closeDb } from './db.js';
import { startBus, bus } from './realtime/bus.js';
import { startHub } from './realtime/hub.js';
import { MatchRunner, runner } from './services/runner.js';
import { startFans } from './services/fans.js';
import { CHAT_ROOMS } from './rooms.js';
import { seedUsers } from './services/auth.js';
import { startPush } from './services/push.js';
import { startCommentary } from './ai/commentary.js';
import { api } from './routes/api.js';
import { startKeepAwake } from './services/keepAwake.js';

await connectDb();
await seedUsers();
await startPush();
await startBus();
const stopCommentary = await startCommentary(() => runner.leader);

const runners = { demo: new MatchRunner('demo', 'Krikbuzz T20 Live') };

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
// Google's sign-in button needs its script, its frame, a popup and the page address.
const GSI = 'https://accounts.google.com/gsi/';
app.use(helmet({ crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, referrerPolicy: { policy: 'no-referrer-when-downgrade' }, contentSecurityPolicy: { useDefaults: true, directives: {
  'connect-src': ["'self'", 'ws:', 'wss:', GSI], 'script-src': ["'self'", `${GSI}client`], 'frame-src': [GSI], 'img-src': ["'self'", 'data:'], 'style-src': ["'self'", "'unsafe-inline'", `${GSI}style`],
  'upgrade-insecure-requests': null } } }));
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use('/api', api(runners));

// The built website is served by the same server: one link, no CORS.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { setHeaders: (res, file) => {
    res.set('Cache-Control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache'); } }));
  app.get('/{*any}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[error]', err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server' : err.message, code: err.code || 'error' });
});

const server = http.createServer(app);
const stopHub = startHub(server, Object.keys(runners), CHAT_ROOMS);
const stopFans = startFans([...Object.keys(runners), ...CHAT_ROOMS]);
server.listen(config.port, () => console.log(`Krikbuzz Live on :${config.port} (${config.instanceId}, bus: ${bus.mode()})`));
for (const r of Object.values(runners)) await r.start();
const stopAwake = startKeepAwake();

let closing = false;
async function shutdown() {
  if (closing) return; closing = true;
  setTimeout(() => process.exit(1), 8000).unref();
  for (const r of Object.values(runners)) await r.stop().catch(() => {}); // give the lease back at once
  stopHub(); stopFans(); stopCommentary(); stopAwake(); bus.stop(); server.close();
  await closeDb(); process.exit(0);
}
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
process.on('unhandledRejection', (e) => console.error('[unhandled]', e));
