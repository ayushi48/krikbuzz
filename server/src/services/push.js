import * as webpush from 'web-push';
import { config } from '../config.js';
import { col, isDuplicate } from '../db.js';

let publicKey = null;
export const pushKey = () => publicKey;

// The key pair is made once and kept in the database, so there is nothing to set up.
export async function startPush() {
  let keys = await col('settings').findOne({ _id: 'vapid' });
  if (!keys) {
    try { await col('settings').insertOne({ _id: 'vapid', ...webpush.generateVAPIDKeys() }); }
    catch (e) { if (!isDuplicate(e)) throw e; }
    keys = await col('settings').findOne({ _id: 'vapid' });
  }
  webpush.setVapidDetails(config.vapidSubject, keys.publicKey, keys.privateKey);
  publicKey = keys.publicKey;
}

// The demo never stops, so alerts switch off after 2 hours instead of buzzing a phone for weeks.
const KEEP_MS = 2 * 3600 * 1000;

export function validSubscription(s) {
  try {
    const url = new URL(s.endpoint);
    // Only real browser push services, so nobody can make our server call other addresses.
    const ok = /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/.test(url.hostname);
    return ok && url.protocol === 'https:' && typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string';
  } catch { return false; }
}
export const subscribe = (matchId, s) => col('push').updateOne({ _id: s.endpoint },
  { $set: { matchId, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }, until: Date.now() + KEEP_MS } }, { upsert: true });
export const unsubscribe = (endpoint) => col('push').deleteOne({ _id: String(endpoint) });

export async function pushWicket(matchId, ball, state) {
  await col('push').deleteMany({ until: { $lt: Date.now() } });
  const subs = await col('push').find({ matchId }).toArray();
  const body = JSON.stringify({
    title: `Wicket! ${ball.wicket.player} ${ball.wicket.batterRuns} (${ball.wicket.batterBalls})`,
    body: `${ball.wicket.text}. ${state.teams[ball.batting].name} ${ball.score.runs}/${ball.score.wickets} in ${ball.score.overs} overs`,
  });
  await Promise.all(subs.map((s) => webpush.sendNotification({ endpoint: s._id, keys: s.keys }, body, { TTL: 60 })
    .catch((e) => { if ([404, 410].includes(e.statusCode)) return col('push').deleteOne({ _id: s._id }); })));
}
