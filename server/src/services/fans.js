// "Fans" counter: how many different fans are logged in right now. Logging in adds one, logging out takes one away.
// Every open page of a logged-in fan checks in each 30 s, so a fan who just closes the browser also drops out (within 2.5 minutes).
// The check-ins are in the database, so all servers count the same fans. Every open page hears about a change at once.
import { col } from '../db.js';
import { bus } from '../realtime/bus.js';

const AWAY_MS = 150000; // browsers slow the timers of hidden tabs to one a minute, so allow two missed check-ins
let last = null; let rooms = [];

export async function fanCount() {
  return col('users').countDocuments({ seenAt: { $gt: new Date(Date.now() - AWAY_MS) }, role: { $ne: 'admin' } });
}
async function announce() {
  const count = await fanCount();
  if (count === last) return;
  last = count;
  for (const id of rooms) bus.toRoom(id, { type: 'fans', count });
}
// After every log in, sign up, guest join, Google sign-in and check-in.
export async function markSeen(user) {
  await col('users').updateOne({ _id: user._id }, { $set: { seenAt: new Date() } });
  await announce();
}
export async function markGone(user) {
  await col('users').updateOne({ _id: user._id }, { $unset: { seenAt: 1 } });
  await announce();
}
export function startFans(roomIds) {
  rooms = roomIds;
  const t = setInterval(() => announce().catch((e) => console.error('[fans]', e.message)), 10000);
  return () => clearInterval(t);
}
