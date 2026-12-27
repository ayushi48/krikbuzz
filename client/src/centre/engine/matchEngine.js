// The Match Centre's match engine. Pure functions, no clock:
//   createMatch(fixture, run)  -> the state before the first ball (toss, XIs, first innings)
//   decide(state)              -> what happens on the next ball (weighted random, seeded by match + ball number)
//   apply(state, outcome)      -> scores that ball (changes `state`) and returns the ball record
//   rebuild(fixture, run, saved outcomes) -> the same match again, ball for ball (used after a reload)
// The state and ball records have the same shape as the live site's scoring engine, so the 3D view can play them.
//
// Rules covered: wides and no-balls, free hit after a no-ball (limited overs), strike changes on odd runs and at the
// end of each over (every 10 balls in the 100-ball game), a new batter after a wicket, no bowler bowls two overs
// in a row (the 100-ball game allows two sets of 5), a maximum per bowler, powerplays, innings breaks, chases,
// results by runs / wickets / an innings, tie -> super over, Test follow-on and draw, and a rare rain delay with a
// DLS-style revised target.
import { POSITIONS, STRIKER_SPOT } from '../../features/match3d/constants.js';
import { fieldFor } from '../../features/match3d/engine/liveMatch.js';
import { TEAMS, playingXI } from '../data/teams.js';
import { VENUES, shirtSponsor } from '../data/world.js';
import { commentaryFor } from './commentary.js';
import { hash, pick, seeded, weighted } from './rng.js';
import { FOLLOW_ON, FORMATS, PAR_RPO, TEST_DAY_BALLS } from './rules.js';

export const oversText = (balls, bpo = 6) => `${Math.floor(balls / bpo)}.${balls % bpo}`;
export const oversShort = (balls, bpo = 6) => (balls % bpo ? oversText(balls, bpo) : String(balls / bpo));
const round2 = (n) => Math.round(n * 100) / 100;
export const current = (s) => s.innings[s.innings.length - 1];
const last = (n = '') => n.split(' ').at(-1);
const newBatter = (name) => ({ name, runs: 0, balls: 0, fours: 0, sixes: 0, out: null });

function kit(teamId, test) {
  const t = TEAMS[teamId];
  const players = playingXI(teamId).map((p) => ({ id: p.id, name: p.name, role: p.role, bat: p.bat, bowl: p.bowl, spin: p.spin, pace: p.pace, overseas: p.overseas }));
  return { id: t.id, code: t.code, name: t.name, colour: t.primary, trim: t.secondary,
    shirt: test ? '#f2f0e6' : t.primary, pants: test ? '#e6e2d3' : null, sponsor: shirtSponsor(t.id).id, players };
}

function newInnings(state, number, batting, bowling, target, { superOver = false } = {}) {
  const F = FORMATS[state.format];
  let order = state.teams[batting].players.map((p) => p.name);
  // Super over: the three best batters.
  if (superOver) order = [...state.teams[batting].players].sort((a, b) => b.bat - a.bat).slice(0, 3).map((p) => p.name);
  return {
    number, batting, bowling, target, superOver,
    maxBalls: superOver ? state.bpo : F.overs * state.bpo, maxWkts: superOver ? 2 : 10,
    runs: 0, wickets: 0, legalBalls: 0, extras: { wide: 0, noball: 0, bye: 0, legbye: 0 },
    batters: [newBatter(order[0]), newBatter(order[1])], order, striker: 0, nonStriker: 1,
    bowlers: [], bowler: null, lastBowler: null, spell: 0, overRuns: [], fallOfWickets: [], partnerships: [{ runs: 0, balls: 0, a: order[0], b: order[1] }],
    freeHit: false, done: false, fours: 0, sixes: 0,
  };
}

export function createMatch(fx, run = 1) {
  const F = FORMATS[fx.format]; const V = VENUES[fx.venue];
  const rnd = seeded(hash('toss', fx.id, run));
  const winner = rnd() < 0.5 ? fx.home : fx.away; const other = winner === fx.home ? fx.away : fx.home;
  const elect = rnd() < (F.id === 'TEST' || F.id === 'ODI' ? 0.62 : 0.4) ? 'bat' : 'bowl';
  const first = elect === 'bat' ? winner : other; const second = first === winner ? other : winner;
  const test = F.id === 'TEST';
  const state = {
    id: fx.id, loop: run, seq: 0, format: F.id, overs: F.overs, bpo: F.bpo, venue: `${V.name}, ${V.city}`, pitch: V.pitch,
    teams: { [fx.home]: kit(fx.home, test), [fx.away]: kit(fx.away, test) },
    toss: { winner, elect, text: `${TEAMS[winner].name} won the toss and chose to ${elect}` },
    order: [first, second], innings: [], result: null, day: 1, totalBalls: 0, followOn: false, rain: null,
    daypart: fx.light === 'Day' ? 'morning' : fx.light === 'Day-night' ? 'afternoon' : 'evening',
  };
  // About 1 limited-overs match in 16 has a rain delay in the chase.
  if (!test && rnd() < 0.06) {
    const full = F.overs * F.bpo; const at = Math.round(full * (0.3 + rnd() * 0.3));
    const keep = Math.floor((full - at) * (0.5 + rnd() * 0.25) / F.bpo) * F.bpo;
    state.rain = { at, newMax: Math.max(at + F.bpo, at + keep), done: false };
  }
  state.innings.push(newInnings(state, 1, first, second, null));
  return state;
}

// ---- Choosing the bowler at the start of an over ----
function chooseBowler(state, inn, rnd) {
  const F = FORMATS[state.format]; const team = state.teams[inn.bowling];
  const keeper = team.players[4].name; const overNo = Math.floor(inn.legalBalls / state.bpo) + 1;
  const totalOvers = inn.maxBalls / state.bpo; const max = inn.superOver ? null : F.maxBowlerBalls;
  const fig = (name) => inn.bowlers.find((b) => b.name === name);
  const fits = (p) => !max || (fig(p.name)?.balls || 0) + state.bpo <= max;
  const canFollow = (p) => p.name !== inn.lastBowler || (F.consecutive && inn.spell < F.consecutive);
  let pool = team.players.filter((p) => p.name !== keeper && p.bowl >= 40 && fits(p) && canFollow(p));
  if (!pool.length) pool = team.players.filter((p) => p.name !== keeper && fits(p) && p.name !== inn.lastBowler);
  if (!pool.length) pool = team.players.filter((p) => p.name !== inn.lastBowler && p.name !== keeper);
  const early = overNo <= Math.max(2, totalOvers * 0.2); const death = overNo > totalOvers * 0.8;
  const w = {};
  for (const p of pool) {
    let k = (p.bowl / 50) ** 3;
    if (p.pace && (early || death)) k *= 1.5;
    if (p.spin && !early && !death) k *= 1.4;
    if (state.pitch === 'dry' && p.spin) k *= 1.4;
    if (state.pitch === 'green' && p.pace) k *= 1.4;
    if (p.name === inn.lastBowler) k *= 0.7;
    if (inn.superOver) k = p.bowl ** 4;
    w[p.name] = k;
  }
  return weighted(rnd, w);
}

// Where on the ground a fielding position is, as a shot direction (0 = straight, minus = off side).
const angleOf = (id) => { const p = POSITIONS.find((x) => x.id === id).pos; return Math.round((Math.atan2(p[0] - STRIKER_SPOT[0], p[1] - STRIKER_SPOT[1]) * 180) / Math.PI); };
const span = (rnd, a, b) => Math.round(a + rnd() * (b - a));
const SIX_ZONES = [[-20, 20, 25], [35, 80, 40], [-60, -22, 20], [90, 130, 15]];
const FOUR_ZONES = [[-75, -45], [-110, -85], [-150, -125], [-15, 15], [42, 72], [88, 118], [138, 160]];
const zone = (rnd, zones) => { const z = zones.length && zones[0].length === 3 ? weighted(rnd, Object.fromEntries(zones.map((x, i) => [i, x[2]]))) : Math.floor(rnd() * zones.length); const [a, b] = zones[z]; return span(rnd, a, b); };

/** The next ball's outcome: { bowler, batRuns, extra, wicket: { type, fielder } | null, dir, shot } */
export function decide(state) {
  const rnd = seeded(hash('ball', state.id, state.loop, state.seq));
  const F = FORMATS[state.format]; const inn = current(state); const bpo = state.bpo;
  const startsOver = inn.overRuns[Math.floor(inn.legalBalls / bpo)] === undefined;
  const bowlerName = startsOver || !inn.bowler ? chooseBowler(state, inn, rnd) : inn.bowler;
  const bowlTeam = state.teams[inn.bowling]; const batTeam = state.teams[inn.batting];
  const bowler = bowlTeam.players.find((p) => p.name === bowlerName) || { bowl: 30 };
  const strikerName = inn.batters[inn.striker].name; const striker = batTeam.players.find((p) => p.name === strikerName) || { bat: 40 };
  const sb = inn.batters[inn.striker];
  const field = fieldFor(state, { bowler: bowlerName });

  const r = rnd();
  if (r < F.wide) return { bowler: bowlerName, batRuns: 0, extra: { type: 'wide', runs: rnd() < 0.03 ? 5 : 1 }, wicket: null, dir: null, shot: 'leave' };
  if (r < F.wide + F.noball) {
    const k = weighted(rnd, { 0: 45, 1: 25, 2: 8, 4: 14, 6: 8 }); const batRuns = Number(k);
    return { bowler: bowlerName, batRuns, extra: { type: 'noball', runs: 1 }, wicket: null,
      dir: batRuns === 6 ? zone(rnd, SIX_ZONES) : batRuns === 4 ? zone(rnd, FOUR_ZONES) : batRuns ? span(rnd, -150, 150) : null, shot: batRuns ? null : 'defend' };
  }

  // A legal ball. Start from the format's weights and adjust for the contest and the situation.
  const [dot, one, two, three, four, six, out] = F.weights;
  const w = { dot, 1: one, 2: two, 3: three, 4: four, 6: six, W: out };
  const edge = Math.max(-1, Math.min(1, ((striker.bat || 40) - (bowler.bowl || 30)) / 45));
  w[4] *= 1 + 0.45 * edge; w[6] *= 1 + 0.6 * edge; w.W *= 1 - 0.45 * edge; w.dot *= 1 - 0.15 * edge;
  if (state.pitch === 'flat') { w[4] *= 1.15; w[6] *= 1.2; w.W *= 0.85; }
  if (state.pitch === 'green' && bowler.pace) { w.W *= 1.3; w.dot *= 1.1; }
  if (state.pitch === 'dry' && bowler.spin) { w.W *= 1.3; w[6] *= 0.9; }
  if (state.pitch === 'slow') { w.dot *= 1.1; w[4] *= 0.9; }
  const overNo = Math.floor(inn.legalBalls / bpo) + 1; const totalOvers = inn.maxBalls / bpo;
  const pp = F.powerplay && overNo >= F.powerplay[0] && overNo <= F.powerplay[1];
  if (pp) { w[4] *= 1.25; w.W *= 1.05; }
  if (F.id === 'TEST' && overNo <= 8) w.W *= 1.2;
  if (F.id !== 'TEST' && overNo > totalOvers * 0.8) { w[6] *= 1.6; w[4] *= 1.15; w.W *= 1.25; w.dot *= 0.85; }
  if (inn.target) {
    const left = inn.maxBalls - inn.legalBalls; const need = inn.target - inn.runs;
    const rrr = left > 0 ? (need * 6) / left : 99; const par = PAR_RPO[F.id];
    if (rrr > par + 3) { w[6] *= 1.35; w[4] *= 1.15; w.W *= 1.3; }
    else if (rrr < par - 2.5) { w[6] *= 0.8; w.W *= 0.75; w.dot *= 1.1; }
  }
  if (sb.runs >= 30) w.W *= 0.85;
  if (sb.balls < 5) w.W *= 1.25;
  if (inn.superOver) { w[6] *= 1.8; w[4] *= 1.3; w.W *= 1.4; }
  if (inn.freeHit) { w[6] *= 1.6; w.W = 0; } // a free hit: only a run out can get the batter out

  let key = weighted(rnd, w);
  const base = { bowler: bowlerName, batRuns: 0, extra: null, wicket: null, dir: null, shot: null };
  if (key === 'W') {
    const t = weighted(rnd, { caught: 55, bowled: bowler.pace ? 20 : 15, lbw: bowler.spin ? 17 : 13, 'run out': 6, stumped: bowler.spin ? 8 : 0 });
    if (t === 'caught') {
      const pos = weighted(rnd, { wk: bowler.pace ? 22 : 12, slip: bowler.pace ? 14 : 8, point: 8, cover: 9, midoff: 6, longon: 11, midwicket: 11, squareleg: 6, fineleg: 7, thirdman: 6 });
      return { ...base, wicket: { type: 'caught', fielder: field[pos] }, dir: angleOf(pos) + span(rnd, -6, 6) };
    }
    if (t === 'run out') { const pos = pick(rnd, ['point', 'cover', 'midoff', 'midwicket', 'squareleg']); return { ...base, wicket: { type: 'run out', fielder: field[pos] }, dir: angleOf(pos) }; }
    if (t === 'stumped') return { ...base, wicket: { type: 'stumped', fielder: field.wk }, shot: 'miss' };
    return { ...base, wicket: { type: t, fielder: null }, shot: t === 'bowled' ? 'miss' : 'miss' };
  }
  if (key === 'dot') {
    // Now and then a dot ball turns into byes or leg byes.
    if (rnd() < 0.045) { const runs = rnd() < 0.15 ? 4 : 1; return { ...base, extra: { type: rnd() < 0.5 ? 'bye' : 'legbye', runs }, shot: 'miss' }; }
    return { ...base, shot: weighted(rnd, { defend: 55, leave: 25, miss: 20 }) };
  }
  const runs = Number(key);
  return { ...base, batRuns: runs, dir: runs === 6 ? zone(rnd, SIX_ZONES) : runs === 4 ? zone(rnd, FOUR_ZONES) : span(rnd, -150, 150) };
}

// ---- Scoring one ball ----
function scoreLine(inn, bpo) {
  const ballsLeft = inn.maxBalls - inn.legalBalls;
  const line = { runs: inn.runs, wickets: inn.wickets, legalBalls: inn.legalBalls, overs: oversText(inn.legalBalls, bpo),
    runRate: inn.legalBalls ? round2((inn.runs * 6) / inn.legalBalls) : 0, ballsLeft };
  if (inn.target !== null) {
    line.target = inn.target; line.need = Math.max(0, inn.target - inn.runs);
    line.requiredRate = ballsLeft ? round2((line.need * 6) / ballsLeft) : 0;
  }
  return line;
}

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const teamTotal = (state, id) => state.innings.filter((i) => i.batting === id && !i.superOver).reduce((a, i) => a + i.runs, 0);

// After an innings ends: the next innings, or the result.
function nextInnings(state) {
  const F = FORMATS[state.format]; const inns = state.innings; const inn = current(state); const n = inns.length;
  const name = (id) => state.teams[id].name;
  const dls = state.rain?.done && !inn.superOver ? ' (DLS)' : '';
  if (F.id === 'TEST') {
    if (n === 1) { inns.push(newInnings(state, 2, inn.bowling, inn.batting, null)); return; }
    if (n === 2) {
      const lead = inns[0].runs - inns[1].runs;
      if (lead >= FOLLOW_ON) { state.followOn = true; inns.push(newInnings(state, 3, inns[1].batting, inns[1].bowling, null)); }
      else inns.push(newInnings(state, 3, inns[0].batting, inns[0].bowling, null));
      return;
    }
    if (n === 3) {
      const twice = inns[2].batting; const once = inns[2].bowling;
      const behind = teamTotal(state, once) - teamTotal(state, twice);
      if (behind > 0) { state.result = { winner: once, text: `${name(once)} won by an innings and ${plural(behind, 'run')}`, innings: true, runs: behind }; return; }
      inns.push(newInnings(state, 4, once, twice, -behind + 1));
      return;
    }
    // Fourth innings
    if (inn.runs >= inn.target) { const w = 10 - inn.wickets; state.result = { winner: inn.batting, text: `${name(inn.batting)} won by ${plural(w, 'wicket')}`, wickets: w }; }
    else if (inn.wickets >= 10) {
      const r = inn.target - 1 - inn.runs;
      state.result = r === 0 ? { winner: null, tie: true, text: 'Match tied' } : { winner: inn.bowling, text: `${name(inn.bowling)} won by ${plural(r, 'run')}`, runs: r };
    } else state.result = { winner: null, draw: true, text: 'Match drawn' };
    return;
  }
  // Limited overs
  if (n === 1) { inns.push(newInnings(state, 2, inn.bowling, inn.batting, inn.runs + 1)); return; }
  if (n === 2) {
    if (inn.runs >= inn.target) { const w = 10 - inn.wickets; state.result = { winner: inn.batting, text: `${name(inn.batting)} won by ${plural(w, 'wicket')}${dls}`, wickets: w, dls: !!dls }; return; }
    if (inn.runs === inn.target - 1) { state.superOver = true; inns.push(newInnings(state, 3, inn.batting, inn.bowling, null, { superOver: true })); return; }
    const r = inn.target - 1 - inn.runs;
    state.result = { winner: inn.bowling, text: `${name(inn.bowling)} won by ${plural(r, 'run')}${dls}`, runs: r, dls: !!dls };
    return;
  }
  if (n === 3) { inns.push(newInnings(state, 4, inn.bowling, inn.batting, inn.runs + 1, { superOver: true })); return; }
  // The super over chase
  if (inn.runs >= inn.target) { state.result = { winner: inn.batting, text: `Match tied. ${name(inn.batting)} won the Super Over`, superOver: true }; return; }
  if (inn.runs < inn.target - 1) { state.result = { winner: inn.bowling, text: `Match tied. ${name(inn.bowling)} won the Super Over`, superOver: true }; return; }
  // Super over tied too: most boundaries in the match wins.
  const b = (id) => inns.filter((i) => i.batting === id).reduce((a, i) => a + i.fours + i.sixes, 0);
  const win = b(inn.batting) >= b(inn.bowling) ? inn.batting : inn.bowling;
  state.result = { winner: win, text: `Super Over tied. ${name(win)} won on boundary count`, superOver: true };
}

/** Scores one ball. Changes `state` and returns the ball record. */
export function apply(state, o) {
  if (state.result) throw new Error('Match is over');
  const F = FORMATS[state.format]; const bpo = state.bpo; const inn = current(state);
  const { batRuns = 0, extra = null, wicket = null } = o;
  const total = batRuns + (extra?.runs || 0);
  const isWide = extra?.type === 'wide'; const isNoBall = extra?.type === 'noball'; const isLegal = !isWide && !isNoBall;
  const over = Math.floor(inn.legalBalls / bpo) + 1; const legalBefore = inn.legalBalls % bpo;
  const startsOver = inn.overRuns[over - 1] === undefined;
  const freeHitBall = inn.freeHit; const milestones = [];
  const powerplay = !!(F.powerplay && !inn.superOver && over >= F.powerplay[0] && over <= F.powerplay[1]);

  if (startsOver) {
    inn.overRuns[over - 1] = 0;
    inn.spell = o.bowler === inn.lastBowler ? inn.spell + 1 : 1;
    inn.bowler = o.bowler;
    if (!inn.bowlers.some((b) => b.name === o.bowler)) inn.bowlers.push({ name: o.bowler, balls: 0, runs: 0, wickets: 0, dots: 0, maidens: 0, overRuns: 0, streak: 0, wides: 0, noballs: 0 });
    inn.bowlers.find((b) => b.name === o.bowler).overRuns = 0;
  }
  const bowler = inn.bowlers.find((b) => b.name === inn.bowler);
  const striker = inn.batters[inn.striker]; const nonStriker = inn.batters[inn.nonStriker];
  const pair = inn.partnerships.at(-1);
  const before = { bat: striker.runs, pair: pair.runs, wk: bowler.wickets, streak: bowler.streak, inningsStart: !inn.started };
  inn.started = true;

  inn.runs += total; inn.overRuns[over - 1] += total; pair.runs += total;
  if (extra) inn.extras[extra.type] += extra.runs;
  if (isWide) bowler.wides += extra.runs; if (isNoBall) bowler.noballs += 1;
  if (!isWide) { striker.balls += 1; pair.balls += 1; }
  striker.runs += batRuns;
  if (batRuns === 4) { striker.fours += 1; inn.fours += 1; }
  if (batRuns === 6) { striker.sixes += 1; inn.sixes += 1; }
  const charged = batRuns + (isLegal ? 0 : extra.runs);
  bowler.runs += charged; bowler.overRuns += charged;
  if (isLegal) { bowler.balls += 1; inn.legalBalls += 1; state.totalBalls += 1; if (total === 0) bowler.dots += 1; }

  let wicketInfo = null;
  if (wicket) {
    inn.wickets += 1;
    const byBowler = wicket.type !== 'run out';
    if (byBowler) bowler.wickets += 1;
    const text = { bowled: `b ${bowler.name}`, lbw: `lbw b ${bowler.name}`, caught: wicket.fielder === bowler.name ? `c & b ${bowler.name}` : `c ${wicket.fielder} b ${bowler.name}`,
      stumped: `st ${wicket.fielder} b ${bowler.name}`, 'run out': `run out (${wicket.fielder})` }[wicket.type];
    striker.out = { type: wicket.type, bowler: byBowler ? bowler.name : null, fielder: wicket.fielder || null, text };
    wicketInfo = { type: wicket.type, player: striker.name, fielder: wicket.fielder || null, text, batterRuns: striker.runs, batterBalls: striker.balls, bowler: byBowler ? bowler.name : null };
    inn.fallOfWickets.push({ wicket: inn.wickets, runs: inn.runs, overs: oversText(inn.legalBalls, bpo), player: striker.name });
    if (inn.wickets < inn.maxWkts && inn.batters.length < inn.order.length) {
      inn.batters.push(newBatter(inn.order[inn.batters.length]));
      inn.striker = inn.batters.length - 1;
      inn.partnerships.push({ runs: 0, balls: 0, a: nonStriker.name, b: inn.batters[inn.striker].name });
    }
  }
  // Hat-trick watch: wickets on a bowler's consecutive legal balls.
  if (isLegal) bowler.streak = wicket && wicket.type !== 'run out' ? bowler.streak + 1 : 0;
  // Free hit: the ball after a no-ball (and after any wide in between).
  if (isNoBall && F.freeHit) inn.freeHit = true; else if (isLegal) inn.freeHit = false;

  const ran = batRuns + (extra && extra.type !== 'wide' && extra.type !== 'noball' ? extra.runs : 0) + (isWide && extra.runs > 1 ? extra.runs - 1 : 0);
  if (ran % 2 === 1) [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
  const endOfOver = isLegal && inn.legalBalls % bpo === 0;
  if (endOfOver) {
    const swapEvery = F.endEvery || bpo;
    if (inn.legalBalls % swapEvery === 0) [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    if (bowler.overRuns === 0) bowler.maidens += 1;
    inn.lastBowler = bowler.name;
  }

  // Milestones (shown as TV pop-ups and kept as highlights)
  if (before.bat < 50 && striker.runs >= 50 && striker.runs < 100) milestones.push({ kind: 'fifty', text: 'FIFTY!', sub: `${striker.name} ${striker.runs} (${striker.balls})` });
  if (before.bat < 100 && striker.runs >= 100) milestones.push({ kind: 'hundred', text: 'HUNDRED!', sub: `${striker.name} ${striker.runs} (${striker.balls})` });
  if (bowler.streak === 3) milestones.push({ kind: 'hattrick', text: 'HAT-TRICK!', sub: `${bowler.name} takes three in three` });
  if (before.wk < 5 && bowler.wickets === 5) milestones.push({ kind: 'fivefer', text: '5-WICKET HAUL', sub: `${bowler.name} ${bowler.wickets}/${bowler.runs}` });
  for (const m of [50, 100]) if (before.pair < m && pair.runs >= m && !wicket) milestones.push({ kind: `p${m}`, text: `${m} PARTNERSHIP`, sub: `${last(pair.a)} & ${last(pair.b)} · ${pair.runs} (${pair.balls})` });

  // Rain in the chase: fewer balls and a revised target (DLS-style, from a par score).
  let rain = null;
  if (state.rain && !state.rain.done && inn.number === 2 && !inn.superOver && inn.legalBalls >= state.rain.at && !inn.done) {
    const full = inn.maxBalls; const newMax = state.rain.newMax; const old = inn.target;
    inn.maxBalls = newMax; inn.target = Math.round((old - 1) * (newMax / full) ** 0.82) + 1; state.rain.done = true;
    rain = { text: `Rain delay. Revised target ${inn.target} from ${oversShort(newMax, bpo)} overs (DLS)` };
    milestones.push({ kind: 'rain', text: 'RAIN DELAY', sub: rain.text.replace('Rain delay. ', '') });
  }

  const chased = inn.target !== null && inn.runs >= inn.target;
  const endOfInnings = inn.wickets >= inn.maxWkts || inn.legalBalls >= inn.maxBalls || chased || inn.batters.length > inn.order.length;
  const inningsBefore = state.innings.length;
  if (endOfInnings) { inn.done = true; nextInnings(state); }
  if (F.id === 'TEST') state.day = Math.min(5, 1 + Math.floor(state.totalBalls / TEST_DAY_BALLS));

  state.seq += 1;
  const ball = {
    seq: state.seq, loop: state.loop, innings: inn.number, over, ballInOver: legalBefore + 1, overText: `${over - 1}.${legalBefore + 1}`,
    batting: inn.batting, bowling: inn.bowling, batter: striker.name, nonStriker: nonStriker.name, bowler: bowler.name,
    runs: total, batRuns, extra, isLegal, wicket: wicketInfo, batterScore: { runs: striker.runs, balls: striker.balls },
    score: scoreLine(inn, bpo), overRuns: inn.overRuns[over - 1], startsOver, endOfOver: endOfOver || endOfInnings, endOfInnings,
    result: state.result, freeHit: freeHitBall, powerplay, superOver: inn.superOver, day: state.day, dir: o.dir ?? null, shot: o.shot || null,
    milestones, rain, newInnings: state.innings.length > inningsBefore,
  };
  const totalOvers = Math.round(inn.maxBalls / bpo);
  const c = commentaryFor(ball, state, { daypart: state.daypart, inningsStart: before.inningsStart, onHatTrick: before.streak === 2 && startsOver !== null,
    nextBatter: wicket && !endOfInnings ? inn.batters[inn.striker]?.name : null,
    drinks: !inn.superOver && endOfOver && (F.id === 'TEST' ? over % 10 === 0 : over === Math.ceil(totalOvers / 2)) });
  ball.commentary = { en: c.en }; ball.pre = c.pre; ball.post = c.post; ball.drinks = /Drinks/.test(c.post.join(' '));
  return ball;
}

// ---- Saving outcomes compactly (localStorage) ----
const EX = [null, 'wide', 'noball', 'bye', 'legbye']; const WK = [null, 'bowled', 'caught', 'lbw', 'stumped', 'run out']; const SH = [null, 'defend', 'leave', 'miss'];
export function pack(state, o) {
  const team = state.teams[current(state).bowling].players; const idx = (n) => team.findIndex((p) => p.name === n);
  return [idx(o.bowler), o.batRuns, EX.indexOf(o.extra?.type ?? null), o.extra?.runs || 0, WK.indexOf(o.wicket?.type ?? null),
    o.wicket?.fielder ? idx(o.wicket.fielder) : -1, o.dir ?? 999, SH.indexOf(o.shot ?? null)];
}
export function unpack(state, a) {
  const team = state.teams[current(state).bowling].players;
  return { bowler: team[a[0]]?.name, batRuns: a[1], extra: a[2] ? { type: EX[a[2]], runs: a[3] } : null,
    wicket: a[4] ? { type: WK[a[4]], fielder: a[5] >= 0 ? team[a[5]].name : null } : null, dir: a[6] === 999 ? null : a[6], shot: SH[a[7]] || null };
}

// Rebuilds a match from its saved outcomes. With keepStates, also every scorecard before each ball (for the 3D view).
export function rebuild(fx, run, packed, { keepStates = false } = {}) {
  const state = createMatch(fx, run); const balls = []; const states = keepStates ? [structuredClone(state)] : null;
  for (const a of packed) {
    if (state.result) break;
    balls.push(apply(state, unpack(state, a)));
    if (keepStates) states.push(structuredClone(state));
  }
  return { state, balls, states };
}

// Bowls one ball: decides it, scores it and returns { ball, packed }.
export function bowl(state) {
  const o = decide(state); const packed = pack(state, o);
  return { ball: apply(state, o), packed };
}

// ---- For the screens ----
// The chance (%) that the team batting first wins, after this state.
export function winChance(state) {
  const first = state.order[0];
  if (state.result) return state.result.winner === null ? 50 : state.result.winner === first ? 100 : 0;
  const inn = current(state); const F = FORMATS[state.format];
  const battingFirst = inn.batting === first;
  let pct;
  if (inn.superOver) pct = 50 + (inn.target ? (inn.target - 1 - inn.runs) * 6 : 0) * (battingFirst ? -1 : 1);
  else if (F.id === 'TEST') {
    const lead = teamTotal(state, inn.batting) - teamTotal(state, inn.bowling);
    const p = 50 + Math.max(-45, Math.min(45, (lead + (10 - inn.wickets) * 12 - 60) * 0.25));
    pct = battingFirst ? p : 100 - p;
  } else {
    const rpb = PAR_RPO[F.id] / 6; const left = inn.maxBalls - inn.legalBalls;
    const strength = 0.35 + 0.65 * Math.sqrt((inn.maxWkts - inn.wickets) / inn.maxWkts); const expected = left * rpb * strength;
    let z;
    if (inn.target === null) { const par = inn.maxBalls * rpb * 0.92; z = (inn.runs + expected - par) / (par * 0.17); }
    else z = (expected - (inn.target - inn.runs)) / (2 + Math.sqrt(left) * 1.9);
    const batPct = 100 / (1 + Math.exp(-1.5 * z));
    pct = battingFirst ? batPct : 100 - batPct;
  }
  return Math.round(Math.min(99, Math.max(1, pct)));
}

// The card shown at an innings break.
export function breakNote(state) {
  const inn = current(state); const name = state.teams[inn.batting].name;
  if (inn.superOver) return inn.target ? `${name} need ${inn.target} from the Super Over` : `Super Over! ${name} bat first`;
  if (inn.target) return `${name} need ${inn.target - inn.runs} to win`;
  if (state.followOn && inn.number === 3) return `${name} follow on`;
  return `${name} to bat`;
}

// Short score: "187/6 (20)" or Test "245 & 102/3"
export function scoreOf(state, teamId) {
  const inns = state.innings.filter((i) => i.batting === teamId && !i.superOver && (i.legalBalls || i.done || i === current(state)));
  if (!inns.length) return null;
  return inns.map((i) => `${i.runs}${i.wickets < 10 ? `/${i.wickets}` : ''}`).join(' & ');
}
export const oversOf = (state, teamId) => {
  const i = state.innings.filter((x) => x.batting === teamId && !x.superOver).at(-1);
  return i ? oversShort(i.legalBalls, state.bpo) : null;
};
