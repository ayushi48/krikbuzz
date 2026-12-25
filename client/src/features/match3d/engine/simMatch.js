// The 3D simulator's own match. Each ball's result is picked with Math.random() using weighted chances.
// The cricket rules (legal balls, extras, strike, new batter, innings, target, result) come from the SAME
// pure scoring engine the live match uses (@engine/scoring.js), so they are already unit-tested.
import { applyBall, currentInnings, newMatch } from '@engine/scoring.js';
import { TEAMS } from '@engine/teams.js';
import { OUTFIELD, POSITIONS, RING } from '../constants.js';

// Chances out of 100 for every ball.
export const OUTCOMES = [['dot', 30], ['1', 28], ['2', 10], ['3', 2], ['4', 12], ['6', 6], ['wide', 4], ['noball', 3], ['wicket', 5]];
export const WICKETS = [['caught', 45], ['bowled', 20], ['lbw', 15], ['run out', 10], ['stumped', 10]];
const NOBALL_RUNS = [[0, 5], [1, 3], [2, 1], [4, 1.4], [6, 0.6]];

export function pick(table, rnd = Math.random) {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [value, w] of table) { r -= w; if (r <= 0) return value; }
  return table[0][0];
}
const choice = (list) => list[Math.floor(Math.random() * list.length)];
export const surname = (n = '') => n.trim().split(/\s+/).at(-1);
const VENUES = ['Krikbuzz Oval, Ranchi', 'Monsoon Park, Mumbai', 'Marina Ground, Chennai', 'Hooghly Gardens, Kolkata'];

// A new match between two random teams, with a random toss.
export function createMatch(overs) {
  const [a, b] = [...TEAMS].sort(() => Math.random() - 0.5);
  const winner = Math.random() < 0.5 ? a : b; const decision = Math.random() < 0.5 ? 'bat' : 'bowl';
  const first = (winner === a) === (decision === 'bat') ? a : b; const second = first === a ? b : a;
  const state = newMatch({ loop: 1, seq: 0, teamA: first, teamB: second, overs, venue: choice(VENUES), toss: { winner: winner.id, decision } });
  return { state, freeHit: false };
}

// Best 6 bowlers, at most 1/5 of the overs each, never two overs in a row (the same rule as the live simulator).
function chooseBowler(state) {
  const inn = currentInnings(state); const max = Math.ceil(state.overs / 5);
  const squad = state.teams[inn.bowling].players.filter((p) => p.bowl > 0.5).sort((x, y) => y.bowl - x.bowl).slice(0, 6);
  const used = (n) => Math.ceil((inn.bowlers.find((b) => b.name === n)?.balls || 0) / 6);
  const free = squad.filter((p) => p.name !== inn.lastBowler && used(p.name) < max);
  const least = Math.min(...free.map((p) => used(p.name)));
  return choice(free.filter((p) => used(p.name) === least)).name;
}

// Who stands where: the bowler bowls, a fixed keeper keeps, the other 9 take the fielding positions.
export function fieldingSide(state, bowlerName) {
  const inn = currentInnings(state); const players = state.teams[inn.bowling].players.map((p) => p.name);
  const keeper = players[4]; const rest = players.filter((n) => n !== keeper && n !== bowlerName);
  const map = { wk: keeper, bowler: bowlerName };
  POSITIONS.filter((p) => p.id !== 'wk').forEach((p, i) => { map[p.id] = rest[i]; });
  return map;
}

// Play one ball. Returns the scoring engine's ball record plus everything the 3D scene needs to animate it.
export function playBall(sim) {
  const prev = sim.state; const inn = currentInnings(prev);
  const startsOver = inn.overRuns[Math.floor(inn.legalBalls / 6)] === undefined;
  const bowler = startsOver ? chooseBowler(prev) : inn.bowler;
  const field = fieldingSide(prev, bowler);
  const freeHit = sim.freeHit;

  let kind = pick(OUTCOMES); let wicketType = null;
  if (kind === 'wicket') {
    wicketType = pick(WICKETS);
    // On a free hit the batter can only be run out. Any other dismissal becomes a normal ball.
    if (freeHit && wicketType !== 'run out') { kind = pick(OUTCOMES.filter(([k]) => k !== 'wicket')); wicketType = null; }
  }

  const outcome = { bowler, batRuns: 0, extra: null, wicket: null };
  let catcher = null; let runOutBy = null;
  if (kind === 'wide') outcome.extra = { type: 'wide', runs: 1 };
  else if (kind === 'noball') { outcome.extra = { type: 'noball', runs: 1 }; outcome.batRuns = pick(NOBALL_RUNS); }
  else if (kind === 'wicket') {
    if (wicketType === 'caught') catcher = pick([['wk', 25], ['slip', 15], ...OUTFIELD.map((id) => [id, 60 / OUTFIELD.length])]);
    if (wicketType === 'run out') runOutBy = choice(RING);
    const fielderId = catcher || runOutBy || (wicketType === 'stumped' ? 'wk' : null);
    outcome.wicket = { type: wicketType, fielder: fielderId ? field[fielderId] : null };
  } else if (kind !== 'dot') outcome.batRuns = Number(kind);

  const striker = inn.batters[inn.striker].name; const nonStriker = inn.batters[inn.nonStriker].name;
  const { state, ball } = applyBall(prev, outcome);
  sim.state = state;
  // A free hit follows a no-ball, and carries over a wide or another no-ball.
  sim.freeHit = kind === 'noball' || (kind === 'wide' && freeHit);

  return { ball, kind, wicketType, catcher, runOutBy, freeHit, nextFreeHit: sim.freeHit, field, striker, nonStriker, bowler,
    batting: prev.teams[inn.batting], bowling: prev.teams[inn.bowling], startsOver, inningsNumber: inn.number };
}

// What the score bar and panels show.
export function snapshot(sim) {
  const s = sim.state; const inn = currentInnings(s); const bat = s.teams[inn.batting]; const bowl = s.teams[inn.bowling];
  const left = s.overs * 6 - inn.legalBalls; const need = inn.target ? inn.target - inn.runs : null;
  const bowler = inn.bowlers.find((b) => b.name === inn.bowler);
  return {
    innings: inn.number, overs: s.overs, venue: s.venue,
    bat: { id: bat.id, name: bat.name, colour: bat.colour }, bowl: { id: bowl.id, name: bowl.name, colour: bowl.colour },
    runs: inn.runs, wickets: inn.wickets, legalBalls: inn.legalBalls, target: inn.target, need, left,
    crr: inn.legalBalls ? (inn.runs * 6) / inn.legalBalls : 0, rrr: need !== null && left > 0 ? (need * 6) / left : null,
    batters: [inn.striker, inn.nonStriker].map((k, i) => inn.batters[k] && { name: inn.batters[k].name, runs: inn.batters[k].runs, balls: inn.batters[k].balls, onStrike: i === 0 }).filter(Boolean),
    bowler: bowler ? { name: bowler.name, balls: bowler.balls, runs: bowler.runs, wickets: bowler.wickets } : null,
    freeHit: sim.freeHit, result: s.result?.text || null,
    first: s.innings.length > 1 ? { name: s.teams[s.innings[0].batting].name, runs: s.innings[0].runs, wickets: s.innings[0].wickets } : null,
    toss: `${s.teams[s.toss.winner].name} won the toss and chose to ${s.toss.decision}`,
  };
}

// Both playing XIs for the lineup panel.
export function lineups(sim) {
  const s = sim.state; const inn = currentInnings(s);
  return [s.innings[0].batting, s.innings[0].bowling].map((id) => {
    const team = s.teams[id]; const myInn = s.innings.find((i) => i.batting === id);
    return { id, name: team.name, colour: team.colour, batting: inn.batting === id,
      players: team.players.map((p) => { const b = myInn?.batters.find((x) => x.name === p.name);
        const k = myInn?.batters.findIndex((x) => x.name === p.name);
        return { name: p.name, runs: b?.runs, balls: b?.balls, out: b?.out?.text || null,
          atCrease: Boolean(b && !b.out && myInn === inn && !inn.done && (k === inn.striker || k === inn.nonStriker)), bowling: inn.bowler === p.name && inn.bowling === id };
      }) };
  });
}
