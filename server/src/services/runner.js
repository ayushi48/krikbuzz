// Drives the always-live demo match. Only ONE server does this at a time (the "leader").
// The leader holds a short lease in the database. If it dies, another server takes over in seconds.
import { config } from '../config.js';
import { col, isDuplicate } from '../db.js';
import { applyBall, outcomeOf, scoreLine } from '../engine/scoring.js';
import { createLoop, nextOutcome } from '../engine/simulator.js';
import { winChance } from '../engine/winChance.js';
import { bus } from '../realtime/bus.js';
import { instantLine, queueCommentary } from '../ai/commentary.js';
import { scoreOver, sweepPredictions } from './predictions.js';
import { summariseInnings } from '../ai/summary.js';
import { pushWicket } from './push.js';

const LEASE_MS = 5000;
const MAX_PAUSE_MS = 60000; // the demo must stay live, so a pause ends by itself

export const runner = { leader: false, lastSaveMs: 0, lastBallAt: 0 };
const background = (p, what) => p.catch((e) => console.error(`[${what}]`, e.message));

export class MatchRunner {
  constructor(matchId, title) {
    this.id = matchId; this.title = title;
    this.state = null; this.leaseUntil = 0; this.stopped = false;
    this.speedMs = config.ballMs; this.pausedUntil = 0; this.forced = null;
    this.lock = Promise.resolve();
    bus.on('control', (cmd) => { if (cmd.matchId === this.id && cmd.from !== config.instanceId && this.isLeader()) this.control(cmd); });
  }

  isLeader() { return Date.now() < this.leaseUntil; }

  async start() {
    if (!(await col('matches').findOne({ _id: this.id }))) {
      const state = createLoop(1, 0, config.overs);
      await col('matches').insertOne({ _id: this.id, title: this.title, status: 'live', state, seq: 0,
        loopStartSeq: 0, position: { loop: 1, innings: 1, over: 0 }, lastResult: null })
        .catch((e) => { if (!isDuplicate(e)) throw e; });
    }
    await this.renewLease();
    this.leaseTimer = setInterval(() => background(this.renewLease(), 'lease'), 1200);
    this.nextAt = Date.now();
    this.loop();
  }

  async renewLease() {
    const now = Date.now();
    const wasLeader = this.isLeader();
    try {
      await col('leases').updateOne(
        { _id: `sim:${this.id}`, $or: [{ owner: config.instanceId }, { expiresAt: { $lt: now } }] },
        { $set: { owner: config.instanceId, expiresAt: now + LEASE_MS } }, { upsert: true });
      // Stop a little before the lease ends, so two leaders never overlap.
      if (!wasLeader) await this.load();
      this.leaseUntil = now + LEASE_MS - 500;
      runner.leader = true;
    } catch (e) {
      if (!isDuplicate(e)) throw e; // someone else holds the lease
      this.leaseUntil = 0; runner.leader = false;
    }
  }

  // Load the saved scorecard, then replay any ball saved after it (crash between two writes).
  async load() {
    const doc = await col('matches').findOne({ _id: this.id });
    let { state } = doc;
    const later = await col('balls').find({ matchId: this.id, seq: { $gt: state.seq } }).sort({ seq: 1 }).toArray();
    for (const b of later) {
      if (b.loop !== state.loop) state = createLoop(b.loop, b.seq - 1, state.overs);
      ({ state } = applyBall(state, outcomeOf(b)));
    }
    this.state = state;
    if (later.length) await this.save();
    background(sweepPredictions(this.id, state), 'sweep');
  }

  save() {
    return col('matches').updateOne({ _id: this.id }, { $set: { state: this.state, seq: this.state.seq, updatedAt: new Date() } });
  }

  async loop() {
    while (!this.stopped) {
      const wait = this.nextAt - Date.now();
      if (wait > 0) await new Promise((r) => { this.wake = r; setTimeout(r, wait); });
      if (this.stopped) return;
      if (Date.now() < this.nextAt) continue;
      this.nextAt = Math.max(this.nextAt + this.speedMs, Date.now() + 50); // fixed rhythm, no slow drift
      if (!this.isLeader() || Date.now() < this.pausedUntil) continue;
      await this.playBall().catch(async (e) => {
        console.error('[runner]', e.message);
        // Someone else saved this seq, or the write failed: go back to what the database says.
        await this.load().catch(() => {});
      });
    }
  }

  // One ball at a time, even if an admin asks for one in the middle.
  playBall(forced = null) {
    const run = this.lock.then(() => this.bowl(forced));
    this.lock = run.catch(() => {});
    return run;
  }

  async bowl(forced) {
    if (this.state.result) await this.newLoop();
    const event = forced || this.forced; this.forced = null;
    const { state, ball } = applyBall(this.state, nextOutcome(this.state, Math.random, event));

    // LOCK FIRST: the over is marked as started before its first ball exists.
    if (ball.startsOver) {
      await col('matches').updateOne({ _id: this.id },
        { $set: { position: { loop: ball.loop, innings: ball.innings, over: ball.over } } });
      bus.toRoom(this.id, { type: 'lock', loop: ball.loop, innings: ball.innings, over: ball.over });
    }
    const inn = state.innings[ball.innings - 1];
    ball.winChance = { team: ball.batting, pct: winChance(inn, ball.score, state.overs, state.result) };
    const line = instantLine(ball);
    ball.commentary = line.text; ball.commentarySource = line.source;
    ball.ts = Date.now();

    // SAVE, then ANNOUNCE.
    await col('balls').insertOne({ matchId: this.id, ...ball });
    this.state = state;
    bus.toRoom(this.id, { type: 'ball', matchId: this.id, ...ball });
    runner.lastBallAt = Date.now(); runner.lastSaveMs = runner.lastBallAt - ball.ts;
    await this.save();

    // Everything below runs in the background. A slow AI can never delay the next ball.
    queueCommentary(this.id, ball);
    if (ball.endOfOver) background(scoreOver(this.id, ball), 'score over');
    if (ball.endOfInnings) background(summariseInnings(this.id, state, ball.innings), 'summary');
    if (ball.wicket) background(pushWicket(this.id, ball, state), 'push');
    return ball;
  }

  async newLoop() {
    const old = this.state;
    const state = createLoop(old.loop + 1, old.seq, config.overs);
    const lastResult = { loop: old.loop, text: old.result.text, winner: old.result.winner,
      scores: old.innings.map((i) => ({ team: old.teams[i.batting].name, ...scoreLine(i, old.overs) })) };
    await col('results').insertOne({ matchId: this.id, at: new Date(), ...lastResult });
    this.state = state;
    await col('matches').updateOne({ _id: this.id }, { $set: { state, seq: state.seq, loopStartSeq: state.seq,
      position: { loop: state.loop, innings: 1, over: 0 }, lastResult } });
    bus.toRoom(this.id, { type: 'match', state, loopStartSeq: state.seq, lastResult });
    background(sweepPredictions(this.id, state), 'sweep');
    // Keep storage small: the final scores stay forever, old balls do not.
    background(col('balls').deleteMany({ matchId: this.id, loop: { $lte: state.loop - config.keepLoops } }), 'prune');
  }

  // Admin commands. They reach the leader over the bus.
  async control(cmd) {
    if (cmd.action === 'pause') this.pausedUntil = Date.now() + MAX_PAUSE_MS;
    if (cmd.action === 'resume') this.pausedUntil = 0;
    if (cmd.action === 'speed') { this.speedMs = cmd.ms; this.nextAt = Date.now(); }
    if (cmd.action === 'ball') return this.playBall(cmd.event || null);
    return null;
  }

  async stop() {
    this.stopped = true; clearInterval(this.leaseTimer); this.wake?.();
    await this.lock;
    if (this.isLeader()) await col('leases').deleteOne({ _id: `sim:${this.id}`, owner: config.instanceId });
    this.leaseUntil = 0;
  }
}
