// The bus carries events between servers.
// One server: plain in-memory events. Two or more: Redis pub/sub.
import { EventEmitter } from 'node:events';
import Redis from 'ioredis';
import { config } from '../config.js';

const CHANNEL = 'krikbuzz';
const local = new EventEmitter();
local.setMaxListeners(50);
let pub = null;
let sub = null;

export async function startBus() {
  if (!config.redisUrl) return;
  const opts = { maxRetriesPerRequest: 1, enableOfflineQueue: false, lazyConnect: true };
  pub = new Redis(config.redisUrl, opts);
  sub = new Redis(config.redisUrl, { ...opts, enableOfflineQueue: true, maxRetriesPerRequest: null });
  for (const r of [pub, sub]) r.on('error', (e) => console.warn('[redis]', e.message));
  await pub.connect().catch(() => {});
  sub.connect().catch(() => {});
  sub.subscribe(CHANNEL).catch(() => {});
  sub.on('message', (_c, raw) => {
    const { from, topic, data } = JSON.parse(raw);
    if (from !== config.instanceId) local.emit(topic, data); // our own events were already delivered
  });
}

export const bus = {
  on: (topic, fn) => local.on(topic, fn),
  // Local fans get it at once, even if Redis is down. Other servers get it through Redis.
  publish(topic, data) {
    local.emit(topic, data);
    if (pub?.status === 'ready') {
      pub.publish(CHANNEL, JSON.stringify({ from: config.instanceId, topic, data })).catch(() => {});
    }
  },
  toRoom(matchId, payload) { this.publish('room', { matchId, payload }); },
  get redis() { return pub?.status === 'ready' ? pub : null; },
  mode: () => (config.redisUrl ? (pub?.status === 'ready' ? 'redis' : 'redis (down)') : 'memory'),
  stop() { pub?.disconnect(); sub?.disconnect(); },
};
