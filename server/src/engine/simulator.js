// Decides what happens on each ball. It never touches the score: scoring.js does that.
import { TEAMS, VENUES } from './teams.js';
import { currentInnings, newMatch, nextBallInfo } from './scoring.js';

export function createLoop(loop, seq, overs) {
  // Rotate through every pair of teams so each looped match feels new.
  const pairs = [[0, 1], [2, 3], [0, 2], [3, 1], [3, 0], [1, 2]];
  let [a, b] = pairs[(loop - 1) % pairs.length];
  if (Math.floor((loop - 1) / pairs.length) % 2) [a, b] = [b, a];
  const teamA = TEAMS[a]; const teamB = TEAMS[b];
  const tossWinner = loop % 2 ? teamA : teamB;
  return newMatch({
    loop, seq, teamA, teamB, overs, venue: VENUES[a],
    toss: { winner: tossWinner.id, decision: tossWinner === teamA ? 'bat' : 'bowl' },
  });
}

const pick = (rng, table) => {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [value, w] of table) { r -= w; if (r <= 0) return value; }
  return table[0][0];
};

// Best 6 bowlers, max 1/5 of the overs each, never two overs in a row.
function chooseBowler(state, rng) {
  const inn = currentInnings(state);
  const max = Math.ceil(state.overs / 5);
  const squad = state.teams[inn.bowling].players.filter((p) => p.bowl > 0.5)
    .sort((x, y) => y.bowl - x.bowl).slice(0, 6);
  const used = (n) => Math.ceil((inn.bowlers.find((b) => b.name === n)?.balls || 0) / 6);
  const free = squad.filter((p) => p.name !== inn.lastBowler && used(p.name) < max);
  const least = Math.min(...free.map((p) => used(p.name)));
  // Bowlers who have bowled least come first, so we never get stuck at the end.
  const options = free.filter((p) => used(p.name) === least);
  return options[Math.floor(rng() * options.length)].name;
}

export const EVENTS = ['0', '1', '2', '3', '4', '6', 'W', 'WD', 'NB', 'LB'];

export function nextOutcome(state, rng = Math.random, forced = null) {
  const inn = currentInnings(state);
  const info = nextBallInfo(state);
  const bowlerName = info.startsOver ? chooseBowler(state, rng) : inn.bowler;
  const fielding = state.teams[inn.bowling].players;
  const bat = state.teams[inn.batting].players.find((p) => p.name === inn.batters[inn.striker].name).bat;
  const bowl = fielding.find((p) => p.name === bowlerName).bowl;

  // How hard is the batter hitting? Powerplay and last overs are faster, a chase follows the required rate.
  const phase = info.over / state.overs;
  let attack = phase <= 0.3 ? 1.1 : phase > 0.75 ? 1.45 : 0.95;
  if (inn.target !== null) {
    const left = state.overs * 6 - inn.legalBalls;
    const rr = ((inn.target - inn.runs) * 6) / Math.max(left, 1);
    attack = Math.min(1.8, Math.max(0.75, rr / 8));
  }
  const kind = forced || pick(rng, [
    ['0', 33 + bowl * 14 - bat * 10], ['1', 36], ['2', 7], ['3', 0.6],
    ['4', (5 + bat * 10) * attack], ['6', (1 + bat * 6) * attack],
    ['W', (2 + bowl * 2.6 + (1 - bat) * 7) * (0.6 + attack * 0.4)],
    ['WD', 3.4], ['NB', 0.6], ['LB', 1.8],
  ]);

  const base = { bowler: bowlerName, batRuns: 0, extra: null, wicket: null };
  const fielder = () => {
    const names = fielding.map((p) => p.name).filter((n) => n !== bowlerName);
    return names[Math.floor(rng() * names.length)];
  };
  switch (kind) {
    case 'WD': return { ...base, extra: { type: 'wide', runs: rng() < 0.06 ? 5 : 1 } };
    case 'NB': return { ...base, batRuns: pick(rng, [[0, 4], [1, 4], [4, 1.5], [6, 1]]), extra: { type: 'noball', runs: 1 } };
    case 'LB': return { ...base, extra: { type: rng() < 0.7 ? 'legbye' : 'bye', runs: rng() < 0.1 ? 4 : 1 } };
    case 'W': {
      const type = pick(rng, [['caught', 60], ['bowled', 20], ['lbw', 10], ['run out', 6], ['stumped', 4]]);
      return { ...base, wicket: { type, fielder: ['bowled', 'lbw'].includes(type) ? null : fielder() } };
    }
    default: return { ...base, batRuns: Number(kind) };
  }
}
