// Turns the REAL live match (the same balls the ball-by-ball feed shows) into what the 3D scene animates.
// Nothing here is random: runs, extras, wicket type, the fielder, batter and bowler all come from the ball record,
// and the shot direction comes from the commentary words ("through the covers", "over midwicket"...).
import { applyBall, currentInnings, outcomeOf } from '@engine/scoring.js';
import { createLoop } from '@engine/simulator.js';
import { POSITIONS } from '../constants.js';

// The scorecard before every ball: states[i] is just before balls[i], states[balls.length] is now.
// Built by replaying the balls through the same scoring engine the server uses.
export function buildStates(balls, now, prev) {
  if (!balls.length) return [now];
  // Reuse what we already have when new balls were only added at the end.
  if (prev && prev.firstSeq === balls[0].seq && prev.states.length - 1 <= balls.length) {
    const states = prev.states.slice();
    for (let i = states.length - 1; i < balls.length; i += 1) states.push(applyBall(states[i], outcomeOf(balls[i])).state);
    return states;
  }
  let s = createLoop(now.loop, balls[0].seq - 1, now.overs);
  const states = [s];
  for (const b of balls) { s = applyBall(s, outcomeOf(b)).state; states.push(s); }
  // Safety: if the rebuilt match does not end where the server says, show the server's numbers.
  if (s.seq !== now.seq || currentInnings(s).runs !== currentInnings(now).runs) return null;
  return states;
}

// Who stands where for this ball: the bowler bowls, the keeper keeps, the other 9 fill the positions.
// The keeper is player 5 of the XI; the fielder named in a stumping takes the gloves for that ball.
export function fieldFor(state, ball) {
  const inn = currentInnings(state);
  const players = state.teams[inn.bowling].players.map((p) => (typeof p === 'string' ? p : p.name));
  let keeper = players[4] === ball.bowler ? players[5] : players[4];
  if (ball.wicket?.type === 'stumped' && ball.wicket.fielder) keeper = ball.wicket.fielder;
  const rest = players.filter((n) => n !== keeper && n !== ball.bowler);
  const map = { wk: keeper, bowler: ball.bowler };
  POSITIONS.filter((p) => p.id !== 'wk').forEach((p, i) => { map[p.id] = rest[i]; });
  return map;
}

// Where the commentary says the ball went. 0 = straight back past the bowler, minus = off side, plus = leg side.
const WHERE = [
  [/third man|gully|over the slips|past (the )?slip/, -140], [/backward point/, -115], [/\bpoint\b|square on the off|cut(s|ting)? /, -95],
  [/extra cover/, -55], [/cover/, -65], [/long[- ]off|mid[- ]off|wide of the bowler/, -18], [/straight|back past the bowler|down the ground|over the bowler/, 0],
  [/long[- ]on|mid[- ]on/, 18], [/cow corner|deep midwicket|deep mid-wicket/, 60], [/mid-?wicket|leg side|on side|flick/, 55],
  [/backward square|behind square/, 125], [/square leg|pull(s|ed)? |sweep/, 100], [/fine leg|fine\b|glance|down the leg side/, 152],
];
const SHOTS = [[/beaten|plays and misses|misses|past the edge|beats the bat/, 'miss'], [/leaves|left alone|shoulders arms/, 'leave'],
  [/defend|blocks|blocked|dead bat|pushed back|solid/, 'defend']];

export function hintsFrom(text = '') {
  const t = text.toLowerCase();
  const dir = WHERE.find(([re]) => re.test(t))?.[1] ?? null;
  const shot = SHOTS.find(([re]) => re.test(t))?.[1] ?? null;
  return { dir, shot };
}

const idOf = (field, name) => Object.keys(field).find((k) => k !== 'bowler' && field[k] === name) || null;

// Everything planPlay needs for ball i.
export function liveEvent(balls, states, i) {
  const ball = balls[i]; const before = states[i]; const after = states[i + 1];
  const field = fieldFor(before, ball);
  const w = ball.wicket; const ex = ball.extra?.type;
  let kind;
  if (w) kind = 'wicket';
  else if (ex === 'wide') kind = 'wide';
  else if (ex === 'noball') kind = 'noball';
  else if (ex === 'bye' || ex === 'legbye') kind = ball.extra.runs ? String(ball.extra.runs) : 'dot';
  else kind = ball.batRuns ? String(ball.batRuns) : 'dot';
  const catcher = w?.type === 'caught' ? idOf(field, w.fielder) || 'midwicket' : null;
  const runOutBy = w?.type === 'run out' ? idOf(field, w.fielder) || 'cover' : null;
  // Who is on strike for the NEXT ball (null when the innings or match ends here).
  let next = { striker: null, non: null };
  if (after && !after.result && after.innings.length === before.innings.length) {
    const inn = currentInnings(after); next = { striker: inn.batters[inn.striker]?.name, non: inn.batters[inn.nonStriker]?.name };
  }
  const text = ball.commentary?.en || '';
  return { ball, kind, wicketType: w?.type || null, catcher, runOutBy, field, extraKind: ex === 'bye' || ex === 'legbye' ? ex : null,
    striker: ball.batter, nonStriker: ball.nonStriker, bowler: ball.bowler, startsOver: ball.startsOver, inningsNumber: ball.innings,
    next, seed: ball.seq * 7919 + (ball.loop || 0) * 104729, ...hintsFrom(text),
    ...(ball.dir != null ? { dir: ball.dir } : {}), ...(ball.shot ? { shot: ball.shot } : {}), text };
}

// What the score bar and the stadium screen show.
export function snapshot(s) {
  const inn = currentInnings(s); const bat = s.teams[inn.batting]; const bowl = s.teams[inn.bowling];
  const bpo = s.bpo || 6; const left = (inn.maxBalls ?? s.overs * bpo) - inn.legalBalls; const need = inn.target ? Math.max(0, inn.target - inn.runs) : null;
  const bowler = inn.bowlers.find((b) => b.name === inn.bowler);
  return {
    innings: inn.number, overs: s.overs, venue: s.venue,
    bat: { id: bat.id, code: bat.code || bat.id, name: bat.name, colour: bat.colour, shirt: bat.shirt, pants: bat.pants, trim: bat.trim },
    bowl: { id: bowl.id, code: bowl.code || bowl.id, name: bowl.name, colour: bowl.colour, shirt: bowl.shirt, pants: bowl.pants, trim: bowl.trim }, bpo,
    runs: inn.runs, wickets: inn.wickets, legalBalls: inn.legalBalls, target: inn.target, need, left,
    crr: inn.legalBalls ? (inn.runs * 6) / inn.legalBalls : 0, rrr: need !== null && left > 0 ? (need * 6) / left : null, overRuns: inn.overRuns,
    batters: inn.done ? [] : [inn.striker, inn.nonStriker].map((k, i) => inn.batters[k] && { name: inn.batters[k].name, runs: inn.batters[k].runs, balls: inn.batters[k].balls, onStrike: i === 0 }).filter(Boolean),
    bowler: bowler ? { name: bowler.name, balls: bowler.balls, runs: bowler.runs, wickets: bowler.wickets } : null,
    freeHit: !!inn.freeHit, result: s.result?.text || null, format: s.format || null, day: s.day || null,
  };
}

// The big word in the middle of the 3D view.
export function decisionText(ev) {
  const { kind, wicketType, ball } = ev;
  if (kind === 'wicket') return { text: 'OUT!', sub: wicketType === 'lbw' ? 'LBW' : wicketType.toUpperCase(), tone: 'out' };
  if (kind === 'noball') return { text: 'NO BALL', sub: ball.batRuns ? `+${ball.batRuns} off the bat` : '+1 extra', tone: 'nb' };
  if (kind === 'wide') return { text: 'WIDE', sub: `+${ball.extra.runs} run${ball.extra.runs === 1 ? '' : 's'}`, tone: 'nb' };
  if (ev.extraKind) return null;
  if (kind === '6') return { text: 'SIX!', sub: 'Maximum', tone: 'six' };
  if (kind === '4') return { text: 'FOUR!', sub: 'Boundary', tone: 'four' };
  return null;
}

// The "this over" mark for one ball: • 1 4 W wd 6
export function markOf(ball) {
  if (ball.wicket) return 'out';
  if (ball.batRuns === 6) return 'six';
  if (ball.batRuns === 4) return 'four';
  if (ball.extra) return 'extra';
  return 'plain';
}
