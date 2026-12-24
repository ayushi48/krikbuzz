// "At most N actions in the last W ms" (sliding window).
// With Redis the count is shared by all servers, without it each server counts in memory.
import crypto from 'node:crypto';
import { bus } from '../realtime/bus.js';

const memory = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of memory) if (v.until < now) memory.delete(k);
}, 60000).unref();

const SCRIPT = `
local now, win, max = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', KEYS[1], 0, now - win)
if redis.call('ZCARD', KEYS[1]) >= max then
  local first = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  return tonumber(first[2]) + win - now
end
redis.call('ZADD', KEYS[1], now, ARGV[4])
redis.call('PEXPIRE', KEYS[1], win)
return 0`;

// Returns 0 when allowed, else how many ms to wait.
export async function hit(key, max, windowMs) {
  const now = Date.now();
  if (bus.redis) {
    try { return await bus.redis.eval(SCRIPT, 1, `rl:${key}`, now, windowMs, max, `${now}-${crypto.randomUUID()}`); }
    catch { /* Redis is down: use memory */ }
  }
  const e = memory.get(key) || { hits: [], until: 0 };
  e.hits = e.hits.filter((t) => t > now - windowMs);
  if (e.hits.length >= max) return e.hits[0] + windowMs - now;
  e.hits.push(now); e.until = now + windowMs;
  memory.set(key, e);
  return 0;
}

export const limit = (name, max, windowMs, by = (req) => req.user?._id || req.ip) => async (req, res, next) => {
  const wait = await hit(`${name}:${by(req)}`, max, windowMs);
  if (!wait) return next();
  const seconds = Math.ceil(wait / 1000);
  res.set('Retry-After', String(seconds)).status(429)
    .json({ error: `Too many requests. Try again in ${seconds} s.`, code: 'rate_limited', retryAfter: seconds });
};
