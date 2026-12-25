// "Fans" counter: how many different fans have logged in. It goes up the first time each new ID logs in,
// and every open page hears about it at once (through the same room messages as the balls).
import { col } from '../db.js';
import { bus } from '../realtime/bus.js';

let cache = { n: null, at: 0 };
export async function fanCount() {
  if (cache.n !== null && Date.now() - cache.at < 5000) return cache.n;
  const n = await col('users').countDocuments({ lastLoginAt: { $exists: true }, role: { $ne: 'admin' } });
  cache = { n, at: Date.now() };
  return n;
}

// Called after every successful log in, sign up, guest join, Google sign-in and token check.
export async function noteLogin(user, matchIds) {
  const first = !user.lastLoginAt;
  await col('users').updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  if (!first || user.role === 'admin') return;
  cache.at = 0; // count again now
  const count = await fanCount();
  for (const id of matchIds) bus.toRoom(id, { type: 'fans', count });
}
