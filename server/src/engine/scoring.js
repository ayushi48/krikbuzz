// The scoring engine. Pure functions only: no database, no clock, no randomness.
// state + outcome of one delivery -> new state + a ball record.
// Because it is pure, replaying the stored balls always gives the same scorecard.

export const oversText = (legalBalls) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
// For sentences: "20 overs", not "20.0 overs"
export const oversWords = (legalBalls) => (legalBalls % 6 ? oversText(legalBalls) : String(legalBalls / 6));
const round2 = (n) => Math.round(n * 100) / 100;
export const runRate = (runs, legalBalls) => (legalBalls ? round2((runs * 6) / legalBalls) : 0);

const newBatter = (name) => ({ name, runs: 0, balls: 0, fours: 0, sixes: 0, out: null });

export function newInnings(number, batting, bowling, target = null) {
  return {
    number, batting: batting.id, bowling: bowling.id, target,
    runs: 0, wickets: 0, legalBalls: 0,
    extras: { wide: 0, noball: 0, bye: 0, legbye: 0 },
    batters: [newBatter(batting.players[0].name), newBatter(batting.players[1].name)],
    order: batting.players.map((p) => p.name),
    striker: 0, nonStriker: 1, // index inside batters
    bowlers: [], bowler: null, lastBowler: null,
    overRuns: [], fallOfWickets: [], partnerships: [{ runs: 0, balls: 0 }],
    done: false,
  };
}

export function newMatch({ loop, seq, teamA, teamB, toss, venue, overs }) {
  return {
    loop, seq, overs, venue, toss,
    teams: { [teamA.id]: { id: teamA.id, name: teamA.name, colour: teamA.colour, players: teamA.players },
             [teamB.id]: { id: teamB.id, name: teamB.name, colour: teamB.colour, players: teamB.players } },
    innings: [newInnings(1, teamA, teamB)], // teamA bats first
    result: null,
  };
}

export const currentInnings = (s) => s.innings[s.innings.length - 1];

// The over that the next ball belongs to (1-based). True when no ball of it has been bowled.
export function nextBallInfo(state) {
  const inn = currentInnings(state);
  const over = Math.floor(inn.legalBalls / 6) + 1;
  return { innings: inn.number, over, startsOver: inn.overRuns[over - 1] === undefined };
}

// Has this over already begun (or can never happen any more)?
export function isOverLocked(pos, innings, over) {
  if (innings !== pos.innings) return innings < pos.innings;
  return over <= pos.over;
}

/**
 * outcome = { bowler, batRuns, extra: null|{type,runs}, wicket: null|{type,fielder} }
 *  - wide / noball are not legal balls. bye / legbye are legal.
 *  - batRuns are off the bat, extra.runs are extras. Total = batRuns + extra.runs
 */
export function applyBall(prev, outcome) {
  if (prev.result) throw new Error('Match is over');
  const state = structuredClone(prev);
  const inn = currentInnings(state);
  const { batRuns = 0, extra = null, wicket = null } = outcome;

  const total = batRuns + (extra?.runs || 0);
  const isWide = extra?.type === 'wide';
  const isNoBall = extra?.type === 'noball';
  const isLegal = !isWide && !isNoBall;
  const over = Math.floor(inn.legalBalls / 6) + 1;
  const legalBefore = inn.legalBalls % 6;
  const startsOver = inn.overRuns[over - 1] === undefined;

  if (startsOver) {
    inn.overRuns[over - 1] = 0;
    inn.bowler = outcome.bowler;
    if (!inn.bowlers.some((b) => b.name === outcome.bowler)) {
      inn.bowlers.push({ name: outcome.bowler, balls: 0, runs: 0, wickets: 0, dots: 0, maidens: 0, overRuns: 0 });
    }
    inn.bowlers.find((b) => b.name === outcome.bowler).overRuns = 0;
  }
  const bowler = inn.bowlers.find((b) => b.name === inn.bowler);
  const striker = inn.batters[inn.striker];
  const nonStriker = inn.batters[inn.nonStriker];
  const pair = inn.partnerships.at(-1);

  // Totals
  inn.runs += total;
  inn.overRuns[over - 1] += total;
  if (extra) inn.extras[extra.type] += extra.runs;
  pair.runs += total;

  // Batter: a wide is not a ball faced, a no-ball is.
  if (!isWide) { striker.balls += 1; pair.balls += 1; }
  striker.runs += batRuns;
  if (batRuns === 4) striker.fours += 1;
  if (batRuns === 6) striker.sixes += 1;

  // Bowler: byes and leg byes are not charged to the bowler.
  const charged = batRuns + (isLegal ? 0 : extra.runs);
  bowler.runs += charged;
  bowler.overRuns += charged;
  if (isLegal) {
    bowler.balls += 1;
    inn.legalBalls += 1;
    if (total === 0) bowler.dots += 1;
  }

  // Wicket: the striker is out. The next batter takes the strike.
  let wicketInfo = null;
  if (wicket) {
    inn.wickets += 1;
    const byBowler = wicket.type !== 'run out';
    if (byBowler) bowler.wickets += 1;
    const text = {
      bowled: `b ${bowler.name}`, lbw: `lbw b ${bowler.name}`,
      caught: `c ${wicket.fielder} b ${bowler.name}`,
      stumped: `st ${wicket.fielder} b ${bowler.name}`,
      'run out': `run out (${wicket.fielder})`,
    }[wicket.type];
    striker.out = { type: wicket.type, bowler: byBowler ? bowler.name : null, fielder: wicket.fielder || null, text };
    wicketInfo = { type: wicket.type, player: striker.name, fielder: wicket.fielder || null, text,
      batterRuns: striker.runs, batterBalls: striker.balls };
    inn.fallOfWickets.push({ wicket: inn.wickets, runs: inn.runs, overs: oversText(inn.legalBalls), player: striker.name });
    if (inn.wickets < 10) {
      inn.batters.push(newBatter(inn.order[inn.batters.length]));
      inn.striker = inn.batters.length - 1;
      inn.partnerships.push({ runs: 0, balls: 0 });
    }
  }

  // Strike changes on odd runs that the batters actually ran.
  const ran = batRuns + (extra && isLegal ? extra.runs : 0);
  if (ran % 2 === 1) [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];

  const endOfOver = isLegal && inn.legalBalls % 6 === 0;
  if (endOfOver) {
    [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
    if (bowler.overRuns === 0) bowler.maidens += 1;
    inn.lastBowler = bowler.name;
  }

  // Innings / match end
  const chased = inn.target !== null && inn.runs >= inn.target;
  const endOfInnings = inn.wickets === 10 || inn.legalBalls === state.overs * 6 || chased;
  if (endOfInnings) {
    inn.done = true;
    if (inn.number === 1) {
      const bat = { id: inn.bowling, players: state.teams[inn.bowling].players };
      const bowl = { id: inn.batting, players: state.teams[inn.batting].players };
      state.innings.push(newInnings(2, bat, bowl, inn.runs + 1));
    } else {
      state.result = matchResult(state);
    }
  }

  state.seq += 1;
  const score = scoreLine(inn, state.overs);
  const ball = {
    seq: state.seq, loop: state.loop, innings: inn.number, over,
    ballInOver: legalBefore + 1, overText: `${over - 1}.${legalBefore + 1}`,
    batting: inn.batting, bowling: inn.bowling,
    batter: striker.name, nonStriker: nonStriker.name, bowler: bowler.name,
    runs: total, batRuns, extra, isLegal, wicket: wicketInfo,
    batterScore: { runs: striker.runs, balls: striker.balls },
    score, overRuns: inn.overRuns[over - 1],
    startsOver, endOfOver: endOfOver || endOfInnings, endOfInnings, result: state.result,
  };
  return { state, ball };
}

export function scoreLine(inn, overs) {
  const ballsLeft = overs * 6 - inn.legalBalls;
  const line = {
    runs: inn.runs, wickets: inn.wickets, legalBalls: inn.legalBalls,
    overs: oversText(inn.legalBalls), runRate: runRate(inn.runs, inn.legalBalls), ballsLeft,
  };
  if (inn.target !== null) {
    line.target = inn.target;
    line.need = Math.max(0, inn.target - inn.runs);
    line.requiredRate = ballsLeft ? round2((line.need * 6) / ballsLeft) : 0;
  }
  return line;
}

function matchResult(state) {
  const [a, b] = state.innings;
  const name = (id) => state.teams[id].name;
  if (b.runs >= b.target) {
    const w = 10 - b.wickets;
    return { winner: b.batting, text: `${name(b.batting)} won by ${w} wicket${w === 1 ? '' : 's'}` };
  }
  if (b.runs === a.runs) return { winner: null, text: 'Match tied' };
  const r = a.runs - b.runs;
  return { winner: a.batting, text: `${name(a.batting)} won by ${r} run${r === 1 ? '' : 's'}` };
}

// Turn a stored ball back into the outcome that made it. Used to rebuild after a crash.
export const outcomeOf = (ball) => ({
  bowler: ball.bowler, batRuns: ball.batRuns, extra: ball.extra,
  wicket: ball.wicket ? { type: ball.wicket.type, fielder: ball.wicket.fielder } : null,
});

// The scorecard sent to the browser.
export function publicState(state) {
  const teams = {};
  for (const t of Object.values(state.teams)) {
    teams[t.id] = { id: t.id, name: t.name, colour: t.colour, players: t.players.map((p) => p.name) };
  }
  return {
    loop: state.loop, seq: state.seq, overs: state.overs, venue: state.venue, toss: state.toss, teams,
    result: state.result,
    innings: state.innings.map((i) => ({
      number: i.number, batting: i.batting, bowling: i.bowling, done: i.done,
      score: scoreLine(i, state.overs), extras: i.extras, order: i.order,
      batters: i.batters.map((b, k) => ({ ...b,
        strikeRate: b.balls ? round2((b.runs * 100) / b.balls) : 0,
        onStrike: !i.done && k === i.striker, atCrease: !b.out && !i.done })),
      bowlers: i.bowlers.map(({ overRuns, ...b }) => ({ ...b, overs: oversText(b.balls),
        economy: runRate(b.runs, b.balls), current: !i.done && b.name === i.bowler })),
      overRuns: i.overRuns, fallOfWickets: i.fallOfWickets, partnerships: i.partnerships,
    })),
  };
}
