import { col, isDuplicate } from '../db.js';
import { isOverLocked } from '../engine/scoring.js';
import { bus } from '../realtime/bus.js';

export const BUCKETS = ['0-5', '6-10', '11+'];
export const bucketOf = (runs) => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');

// 10 for the right bucket, 3 for the one next to it, 0 otherwise.
export function pointsFor(bucket, runs) {
  const gap = Math.abs(BUCKETS.indexOf(bucket) - BUCKETS.indexOf(bucketOf(runs)));
  return gap === 0 ? 10 : gap === 1 ? 3 : 0;
}

const fail = (status, code, message) => Object.assign(new Error(message), { status, code });

export async function predict(matchId, user, { innings, over, bucket }) {
  if (![1, 2].includes(innings)) throw fail(400, 'bad_innings', 'innings must be 1 or 2');
  if (!BUCKETS.includes(bucket)) throw fail(400, 'bad_bucket', `bucket must be one of ${BUCKETS.join(', ')}`);
  const read = () => col('matches').findOne({ _id: matchId }, { projection: { position: 1, 'state.overs': 1 } });
  const match = await read();
  if (!Number.isInteger(over) || over < 1 || over > match.state.overs) {
    throw fail(400, 'bad_over', `over must be a whole number from 1 to ${match.state.overs}`);
  }
  const { loop } = match.position;
  if (isOverLocked(match.position, innings, over)) throw fail(409, 'locked', `Over ${over} has already started`);

  const doc = { matchId, loop, innings, over, userId: String(user._id), name: user.name, bucket,
    status: 'open', runs: null, points: 0, at: new Date() };
  try {
    await col('predictions').insertOne(doc);
  } catch (e) {
    if (isDuplicate(e)) throw fail(409, 'already_predicted', `You already predicted over ${over}`);
    throw e;
  }
  // Check the lock again AFTER saving. The lock is always written before the first ball,
  // so a prediction that survives this check was saved before the over started.
  const { position } = await read();
  if (position.loop !== loop || isOverLocked(position, innings, over)) {
    await col('predictions').deleteOne({ _id: doc._id });
    throw fail(409, 'locked', `Over ${over} has already started`);
  }
  const { _id, ...prediction } = doc;
  return prediction;
}

export async function split(matchId, loop, innings, over) {
  const rows = await col('predictions').find({ matchId, loop, innings, over }, { projection: { bucket: 1 } }).toArray();
  const counts = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
  for (const r of rows) counts[r.bucket] += 1;
  return { innings, over, total: rows.length, counts };
}

// Safe to run twice: it only touches open predictions, and points are never added up in a counter.
export async function scoreOver(matchId, { loop, innings, over, overRuns }) {
  const where = { matchId, loop, innings, over, status: 'open' };
  let changed = 0;
  for (const bucket of BUCKETS) {
    const r = await col('predictions').updateMany({ ...where, bucket },
      { $set: { status: 'scored', runs: overRuns, points: pointsFor(bucket, overRuns) } });
    changed += r.modifiedCount;
  }
  bus.toRoom(matchId, { type: 'over_result', loop, innings, over, runs: overRuns, bucket: bucketOf(overRuns) });
  if (changed) bus.toRoom(matchId, { type: 'leaderboard', loop, rows: (await leaderboard(matchId, loop)).slice(0, 10) });
}

// After a restart or a new match: score what was missed, cancel overs that were never bowled.
export async function sweepPredictions(matchId, state) {
  const open = await col('predictions').find({ matchId, status: 'open' }).toArray();
  const seen = new Set();
  for (const p of open) {
    const key = `${p.loop}:${p.innings}:${p.over}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const last = (await col('balls').find({ matchId, loop: p.loop, innings: p.innings, over: p.over })
      .sort({ seq: -1 }).limit(1).toArray())[0];
    if (last?.endOfOver) await scoreOver(matchId, last);
    else if (p.loop < state.loop || p.innings < state.innings.length) {
      await col('predictions').updateMany({ matchId, loop: p.loop, innings: p.innings, over: p.over, status: 'open' },
        { $set: { status: 'void' } });
    }
  }
}

// Points are always counted from the predictions themselves, so they can never drift.
export async function leaderboard(matchId, loop = null) {
  const match = { matchId, status: { $ne: 'void' } };
  if (loop !== null) match.loop = loop;
  const rows = await col('predictions').find(match,
    { projection: { userId: 1, name: 1, points: 1, status: 1 } }).toArray();
  const byUser = new Map();
  for (const r of rows) {
    const u = byUser.get(r.userId) || { userId: r.userId, name: r.name, points: 0, correct: 0, predictions: 0 };
    u.points += r.points; u.predictions += 1; if (r.points === 10) u.correct += 1;
    byUser.set(r.userId, u);
  }
  const list = [...byUser.values()].sort((a, b) => b.points - a.points || b.correct - a.correct || a.name.localeCompare(b.name));
  let rank = 0; let prev = null;
  list.forEach((u, i) => { if (u.points !== prev) { rank = i + 1; prev = u.points; } u.rank = rank; });
  return list;
}
