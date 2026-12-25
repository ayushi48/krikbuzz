// Turns one ball's result into an animation timeline for the 3D scene.
// Times are seconds at 1x speed, counted from the start of the bowler's run-up.
//   ball:   flight segments (straight, arcs, ground rolls, or carried in a fielder's hand)
//   actors: per person, position keys [t, x, z] and actions [t0, t1, name, extra] (swing, dive, catch, signal...)
//   stumps: when the stumps at each end are broken
import { BOWLER_X, CREASE_Z, HALF_PITCH, KEEPER_BY_STUMPS, NON_STRIKER_SPOT, POSITIONS, ROPE_R, RUNUP_Z, STAND_H, STAND_R0, STAND_R1,
  STRIKER_SPOT, T, UMPIRE_SPOTS } from '../constants.js';

// Seeded random numbers: the same ball always plays out the same way, so a replay matches what was seen live.
let rnd = Math.random;
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = (a, b) => a + rnd() * (b - a);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const BASE = Object.fromEntries(POSITIONS.map((p) => [p.id, p.pos]));
const S = STRIKER_SPOT;
const RUN_SPEED = 7.5;          // fielders, m/s at 1x
const END_Z = HALF_PITCH - 0.6; // where batters ground the bat at each end

// The point where a ray from the striker meets a circle of radius r around the centre.
function onCircle(dir, r) {
  const b = S[0] * dir[0] + S[1] * dir[1]; const c = S[0] ** 2 + S[1] ** 2 - r * r;
  const t = -b + Math.sqrt(b * b - c); return [S[0] + dir[0] * t, S[1] + dir[1] * t];
}
const dirOf = (deg) => [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
const standY = (r) => 1 + ((Math.min(STAND_R1, Math.max(STAND_R0, r)) - STAND_R0) / (STAND_R1 - STAND_R0)) * STAND_H;

// The fielder nearest to a point (the keeper and slip stay home unless asked).
function nearest(p, skip = ['wk', 'slip']) {
  return POSITIONS.filter((f) => !skip.includes(f.id)).reduce((best, f) => (dist(f.pos, p) < dist(best.pos, p) ? f : best)).id;
}

export function planPlay(ev, slots, next) {
  rnd = ev.seed != null ? seeded(ev.seed) : Math.random;
  const hasDir = ev.dir != null; // the commentary said where the ball went
  // Byes and leg byes: the batter misses or is hit on the pad, the batters still run.
  const extraSwing = ev.extraKind === 'legbye' ? 'pad' : ev.extraKind === 'bye' ? 'miss' : null;
  const { kind, wicketType, ball } = ev;
  const strikerSlot = slots.A === ev.striker ? 'A' : 'B'; const nonSlot = strikerSlot === 'A' ? 'B' : 'A';
  const actors = {}; const signals = []; const stumps = { striker: null, bowler: null };
  const track = (id, start, extra = {}) => (actors[id] = { keys: [[0, ...start]], acts: [], ...extra });
  const go = (id, t, p) => actors[id].keys.push([t, p[0], p[1]]);
  const act = (id, t0, t1, name, x) => actors[id].acts.push([t0, t1, name, x]);
  const posAt = (id, t) => { const k = actors[id].keys; let prev = k[0];
    for (const cur of k) { if (cur[0] >= t) { const u = cur[0] === prev[0] ? 1 : (t - prev[0]) / (cur[0] - prev[0]); return lerp2([prev[1], prev[2]], [cur[1], cur[2]], Math.max(0, Math.min(1, u))); } prev = cur; }
    return [prev[1], prev[2]]; };

  // Everyone starts at home.
  POSITIONS.forEach((f) => track(f.id, f.pos, { idle: 'ball', ready: f.id === 'wk' ? 'keeper' : 'ready' }));
  track('bowler', [BOWLER_X, RUNUP_Z], { idle: Math.PI });
  track(strikerSlot, S, { idle: -Math.PI / 2, role: 'striker' });
  track(nonSlot, NON_STRIKER_SPOT, { idle: Math.PI, role: 'non' });
  track('umpB', UMPIRE_SPOTS.bowler, { idle: Math.PI }); track('umpL', UMPIRE_SPOTS.leg, { idle: -Math.PI / 2 });

  // Bowler: run-up, delivery stride, follow-through.
  go('bowler', T.release - 0.1, [BOWLER_X, CREASE_Z]); go('bowler', T.release + 0.75, [BOWLER_X + 0.9, CREASE_Z - 3.6]);
  act('bowler', T.release - 0.38, T.release + 0.14, 'bowl');
  POSITIONS.forEach((f) => act(f.id, T.release - 0.45, T.contact + 0.35, f.id === 'wk' ? 'keeper' : 'ready'));

  // ---- The delivery ----
  const seg = []; const C = T.contact;
  const release = [BOWLER_X - 0.25, 2.25, CREASE_Z - 0.5];
  const wide = kind === 'wide';
  const arrive = wide ? [-1.8, 0.8, -8.7] : [0.05, 0.72, -8.6];
  const bounce = [wide ? -1.3 : R(-0.15, 0.25), 0.07, R(-4.5, -2.5)];
  seg.push({ t0: T.release, t1: T.bounce, a: release, b: bounce, h: 0.25 }, { t0: T.bounce, t1: C, a: bounce, b: arrive, h: 0.12 });

  let tResolve = C + 0.9; let big = null; let follow = false; let replay = null;
  let runs = 0; let runOut = false;

  // A shot along the ground or in the air to point p (x, z), then the nearest fielder chases.
  const groundShot = (p, { stop = true } = {}) => {
    const d = dist(S, p); const dur = 0.55 + d / 26;
    seg.push({ t0: C, t1: C + dur, a: arrive, b: [p[0], 0.07, p[1]], h: d > 25 ? 0.6 : 0.2, ease: 'out' });
    return { tb: C + dur, stop };
  };
  const chase = (p, tb, id = nearest(p)) => {
    const from = BASE[id]; const tf = C + 0.25 + dist(from, p) / RUN_SPEED;
    go(id, C + 0.25, from); go(id, tf, p);
    return { id, tPick: Math.max(tb, tf) + 0.12 };
  };
  const swing = (name, t0 = C - 0.22, t1 = C + 0.4) => act(strikerSlot, t0, t1, name);

  // Batters run n runs between the wickets. Returns when they finish.
  const runBetween = (n, t0, { shortBy = 0 } = {}) => {
    const lanes = { [strikerSlot]: 0.95, [nonSlot]: -0.95 };
    for (const id of [strikerSlot, nonSlot]) {
      let z = id === strikerSlot ? -END_Z : END_Z; go(id, t0, [lanes[id], id === strikerSlot ? S[1] + 0.3 : NON_STRIKER_SPOT[1] - 0.3]);
      for (let k = 0; k < n; k += 1) {
        z = -z; const last = k === n - 1; const zz = last && shortBy && id === strikerSlot ? z - Math.sign(z) * shortBy : z;
        go(id, t0 + T.run * (k + 1), [lanes[id], zz]);
      }
    }
    return t0 + T.run * n;
  };

  // A boundary, a run-scoring shot, or a defensive shot, by runs off the bat.
  const playRuns = (n) => {
    if (n === 6) {
      const deg = hasDir ? ev.dir + R(-6, 6) : R(-150, 150) * (rnd() < 0.7 ? 0.55 : 1); const dir = dirOf(deg);
      const r = R(STAND_R0 + 4, STAND_R1 - 6); const land = onCircle(dir, r);
      const dur = 2.9; seg.push({ t0: C, t1: C + dur, a: arrive, b: [land[0], standY(r) + 0.6, land[1]], h: 26 });
      swing('loft'); act(strikerSlot, C + 0.5, C + 2.6, 'admire');
      const id = nearest(onCircle(dir, ROPE_R - 3)); go(id, C + 0.3, BASE[id]); go(id, C + 2.2, lerp2(BASE[id], onCircle(dir, ROPE_R - 2), 0.6));
      act(id, C + 2.2, C + 3.2, 'lookUp'); tResolve = C + dur; big = 'six'; follow = true;
      signals.push(['umpB', 'six']);
    } else if (n === 4) {
      const deg = hasDir ? ev.dir + R(-8, 8) : R(-160, 160); const dir = dirOf(deg); const rope = onCircle(dir, ROPE_R); const board = onCircle(dir, ROPE_R + 1.6);
      const { tb } = groundShot(board); swing(extraSwing || (Math.abs(deg) > 100 ? 'cut' : 'drive'));
      const id = nearest(rope); const from = BASE[id];
      go(id, C + 0.25, from); go(id, tb + 0.3, lerp2(from, onCircle(dir, ROPE_R - 1.2), 0.85)); act(id, tb + 0.1, tb + 0.9, 'slide', Math.sign(from[0] - rope[0]) || 1);
      tResolve = tb - 0.15; big = 'four'; signals.push(['umpB', 'four']);
    } else if (n > 0) {
      runs = n; const outfield = POSITIONS.filter((f) => !['wk', 'slip'].includes(f.id));
      let id = outfield[Math.floor(rnd() * outfield.length)].id;
      let dd;
      if (hasDir) dd = dirOf(ev.dir + R(-10, 10));
      else {
        const from = BASE[id]; const dir = [(from[0] - S[0]) / dist(from, S), (from[1] - S[1]) / dist(from, S)];
        const turn = R(-0.35, 0.35); dd = [dir[0] * Math.cos(turn) - dir[1] * Math.sin(turn), dir[0] * Math.sin(turn) + dir[1] * Math.cos(turn)];
      }
      const d = Math.min(ROPE_R - 6, n === 1 ? R(17, 26) : n === 2 ? R(32, 44) : R(52, 58));
      const p = [S[0] + dd[0] * d, S[1] + dd[1] * d];
      if (dist(onCircle(dd, ROPE_R), S) < d + 3) { p[0] = onCircle(dd, ROPE_R - 6)[0]; p[1] = onCircle(dd, ROPE_R - 6)[1]; }
      id = nearest(p); // the closest fielder chases it, like in a real match
      const { tb } = groundShot(p); swing(extraSwing || (rnd() < 0.5 ? 'drive' : 'push'));
      const { tPick } = chase(p, tb, id);
      const runEnd = runBetween(n, C + 0.35);
      // Hold the ball, then throw it to the keeper, who has run up to the stumps.
      const flight = 0.45 + dist(p, KEEPER_BY_STUMPS) / 42; const tThrow = Math.max(tPick, runEnd - flight + 0.15);
      seg.push({ t0: tPick, t1: tThrow, carry: id }, { t0: tThrow, t1: tThrow + flight, a: [p[0], 1.6, p[1]], b: [KEEPER_BY_STUMPS[0], 0.95, KEEPER_BY_STUMPS[1]], h: 2 + dist(p, KEEPER_BY_STUMPS) * 0.07 });
      act(id, tPick - 0.05, tPick + 0.25, 'pickup'); act(id, tThrow - 0.15, tThrow + 0.3, 'throw');
      go('wk', C + 0.4, BASE.wk); go('wk', C + 1.5, KEEPER_BY_STUMPS); act('wk', tThrow + flight - 0.15, tThrow + flight + 0.4, 'gather');
      tResolve = Math.max(runEnd, tThrow + flight);
    } else if (ev.shot === 'defend' || (!ev.shot && rnd() < 0.5)) {
      const p = [R(-1.5, 2), R(-6.5, -4.5)]; groundShot(p); swing('defend'); tResolve = C + 1.0;
      go('bowler', T.release + 0.75, [BOWLER_X + 0.9, CREASE_Z - 3.6]); go('bowler', C + 1.6, [p[0] + 0.4, p[1] + 0.6]); act('bowler', C + 1.6, C + 1.9, 'pickup');
      seg.push({ t0: C + 1.75, t1: C + 3.4, carry: 'bowler' });
    } else {
      seg.push({ t0: C, t1: C + 0.33, a: arrive, b: [0.35, 0.85, -13.3], h: 0.05 }); swing(ev.shot === 'miss' ? 'miss' : 'leave'); act('wk', C + 0.2, C + 0.6, 'gather');
      seg.push({ t0: C + 0.33, t1: C + 1.4, carry: 'wk' }); tResolve = C + 0.6;
    }
  };

  if (kind === 'wide') {
    seg.push({ t0: C, t1: C + 0.36, a: arrive, b: [-1.25, 0.8, -13.3], h: 0.05 });
    go('wk', T.release, BASE.wk); go('wk', C + 0.25, [-1.05, -13.6]); act('wk', C + 0.15, C + 0.6, 'gather');
    seg.push({ t0: C + 0.36, t1: C + 1.5, carry: 'wk' }); swing('leave'); tResolve = C + 0.5; signals.push(['umpB', 'wide']);
  } else if (kind === 'noball') {
    signals.push(['umpB', 'noball', T.release + 0.3]); playRuns(ball.batRuns);
  } else if (kind === 'wicket') {
    big = 'wicket';
    if (wicketType === 'bowled') {
      seg.push({ t0: C, t1: C + 0.12, a: arrive, b: [0, 0.4, -HALF_PITCH], h: 0 }, { t0: C + 0.12, t1: C + 0.75, a: [0, 0.4, -HALF_PITCH], b: [R(-1, 1), 0.07, -14.5], h: 0.3, ease: 'out' });
      swing('miss', C - 0.32, C + 0.25); stumps.striker = C + 0.12; tResolve = C + 0.35; replay = 'striker';
    } else if (wicketType === 'lbw') {
      const pad = [0.15, 0.42, -8.75];
      seg.push({ t0: C, t1: C + 0.06, a: arrive, b: pad, h: 0 }, { t0: C + 0.06, t1: C + 0.9, a: pad, b: [R(0.5, 2), 0.07, R(-7, -5.5)], h: 0.2, ease: 'out' });
      swing('pad'); act('bowler', C + 0.15, C + 1.2, 'appeal'); act('wk', C + 0.15, C + 1.2, 'appeal'); tResolve = C + 1.05; replay = 'striker';
    } else if (wicketType === 'stumped') {
      go(strikerSlot, T.release + 0.1, S); go(strikerSlot, C - 0.05, [S[0], -7.4]); go(strikerSlot, C + 0.5, [S[0], -7.6]); go(strikerSlot, C + 1.3, [S[0], -8.4]);
      swing('miss', C - 0.25, C + 0.3);
      seg.push({ t0: C, t1: C + 0.28, a: arrive, b: [0.3, 0.75, -13.3], h: 0.05 }, { t0: C + 0.28, t1: C + 1.6, carry: 'wk' });
      go('wk', C + 0.28, BASE.wk); go('wk', C + 0.75, [0.25, -10.85]); act('wk', C + 0.7, C + 1.0, 'stump');
      stumps.striker = C + 0.85; tResolve = C + 1.0; replay = 'striker'; signals.push(['umpL', 'out']);
    } else if (wicketType === 'run out') {
      runOut = true; const id = ev.runOutBy; const from = BASE[id];
      const meet = lerp2(from, S, 0.2); const p = lerp2(S, meet, 1);
      const { tb } = groundShot(p); swing('push'); const { tPick } = chase(p, tb, id);
      runBetween(1, C + 0.3, { shortBy: 2.4 });
      const target = [0, 0.5, HALF_PITCH]; const flight = 0.45 + dist(p, [0, HALF_PITCH]) / 45;
      seg.push({ t0: tPick, t1: tPick + 0.12, carry: id }, { t0: tPick + 0.12, t1: tPick + 0.12 + flight, a: [p[0], 1.4, p[1]], b: target, h: 1.2 },
        { t0: tPick + 0.12 + flight, t1: tPick + 0.9 + flight, a: target, b: [R(-2, 2), 0.07, HALF_PITCH + 6], h: 0.2, ease: 'out' });
      act(id, tPick - 0.05, tPick + 0.3, 'throw');
      stumps.bowler = tPick + 0.12 + flight; tResolve = stumps.bowler + 0.25; replay = 'bowler'; signals.push(['umpL', 'out']);
      act(strikerSlot, stumps.bowler + 0.1, stumps.bowler + 2, 'dejected');
    } else {
      // Caught: by the keeper or slip off an edge, or in the outfield after a lofted shot.
      const id = ev.catcher;
      if (id === 'wk' || id === 'slip') {
        const hands = id === 'wk' ? [0.9, 0.75, -13.5] : [-2.0, 1.0, -14.4];
        seg.push({ t0: C, t1: C + 0.3, a: arrive, b: hands, h: 0.1 }, { t0: C + 0.3, t1: C + 3.5, carry: id });
        swing('drive'); act(id, C + 0.08, C + 0.75, rnd() < 0.5 ? 'dive' : 'catch', id === 'wk' ? 1 : -1); tResolve = C + 0.45; replay = 'striker';
      } else {
        const from = BASE[id]; const off = R(1.5, 7.5); const ang = R(0, Math.PI * 2); const k = [from[0] + Math.cos(ang) * off, from[1] + Math.sin(ang) * off];
        const d = dist(S, k); const dur = 1.5 + d / 40;
        seg.push({ t0: C, t1: C + dur, a: arrive, b: [k[0], 1.35, k[1]], h: 9 + d * 0.2 }, { t0: C + dur, t1: C + dur + 3, carry: id });
        swing('loft'); go(id, C + 0.3, from); go(id, C + dur - 0.05, k);
        act(id, C + dur - 0.3, C + dur + 0.6, off > 4.6 ? 'dive' : 'catch', Math.sign(k[0] - from[0]) || 1);
        tResolve = C + dur + 0.1; replay = 'catch'; follow = true;
      }
    }
    if (wicketType !== 'run out') act(strikerSlot, tResolve + 0.2, tResolve + 2.2, 'dejected');
    act('bowler', tResolve + 0.15, tResolve + 2, 'celebrate');
    if (!signals.length) signals.push(['umpB', 'out']);
  } else {
    playRuns(kind === 'dot' ? 0 : Number(kind));
  }

  // Umpire signals start when the result is clear (a no-ball is called at once).
  const sig = signals.map(([who, type, t]) => ({ who, type, t0: t ?? tResolve + 0.15, t1: tResolve + T.signal }));
  sig.forEach((s) => act(s.who, s.t0, s.t1, `signal-${s.type}`));
  // Quiet balls (no signal, no big moment) end sooner, so the 3D keeps pace with the live match.
  const tEnd = tResolve + (sig.length || big ? T.signal : 0.8);

  // ---- Reset: everyone walks back to where the next ball needs them ----
  const targets = { bowler: [BOWLER_X, RUNUP_Z], umpB: UMPIRE_SPOTS.bowler, umpL: UMPIRE_SPOTS.leg, ...BASE };
  // By name: the batter who faces next goes to the striker's end. After a wicket, the out batter's figure walks to
  // the spot the new batter needs, and takes the new batter's name when the next ball starts.
  const out = ball.wicket?.player;
  const roleOf = (slot) => {
    if (!next.striker) return null;
    const name = slots[slot]; const other = slots[slot === 'A' ? 'B' : 'A'];
    if (name === out) return next.striker === other ? 'non' : 'striker';
    return next.striker === name ? 'striker' : 'non';
  };
  for (const slot of ['A', 'B']) { const r = roleOf(slot); targets[slot] = r === 'striker' ? S : r === 'non' ? NON_STRIKER_SPOT : posAt(slot, tEnd); }
  let far = 0;
  for (const id of Object.keys(actors)) { const p = posAt(id, tEnd); const q = targets[id] || p; far = Math.max(far, dist(p, q)); go(id, tEnd, p); }
  const resetDur = Math.min(2.4, Math.max(1.0, far / 13)) + (ball.endOfOver ? 0.6 : 0);
  for (const id of Object.keys(actors)) if (targets[id]) go(id, tEnd + resetDur, targets[id]);

  const slowmo = big === 'six' ? [C - 0.1, C + 1.5] : big === 'wicket' ? [Math.max(C - 0.2, tResolve - 0.7), tResolve + 0.35] : null;
  return { seg, actors, stumps, signals: sig, tResolve, tEnd, end: tEnd + resetDur, big, follow, replay, runs, runOut, slowmo,
    strikerSlot, release: T.release, hideBall: tEnd };
}
