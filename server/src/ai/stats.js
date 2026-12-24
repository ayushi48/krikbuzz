// Every number in "Ask the match" is counted here from the stored balls. No AI in this file.
import { oversWords, runRate } from '../engine/scoring.js';

const r2 = (n) => Math.round(n * 100) / 100;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : w === 'six' ? 'es' : 's'}`;
const joinNames = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

export function tally(balls) {
  const bat = new Map(); const bowl = new Map(); const teams = new Map(); const overs = new Map();
  const get = (m, k, d) => { if (!m.has(k)) m.set(k, d); return m.get(k); };
  for (const b of balls) {
    const B = get(bat, b.batter, { name: b.batter, team: b.batting, runs: 0, balls: 0, fours: 0, sixes: 0, out: null });
    const W = get(bowl, b.bowler, { name: b.bowler, team: b.bowling, runs: 0, balls: 0, wickets: 0, dots: 0 });
    const T = get(teams, b.batting, { team: b.batting, runs: 0, wickets: 0, balls: 0, fours: 0, sixes: 0, extras: 0, dots: 0, wides: 0, noballs: 0 });
    const O = get(overs, `${b.innings}:${b.over}`, { innings: b.innings, over: b.over, team: b.batting, bowler: b.bowler, runs: 0, wickets: 0, from: b.seq, to: b.seq });
    O.runs += b.runs; O.to = b.seq;
    B.runs += b.batRuns; if (b.extra?.type !== 'wide') B.balls += 1;
    if (b.batRuns === 4) { B.fours += 1; T.fours += 1; }
    if (b.batRuns === 6) { B.sixes += 1; T.sixes += 1; }
    W.runs += b.batRuns + (b.isLegal ? 0 : b.extra.runs);
    T.runs += b.runs; T.extras += b.extra?.runs || 0;
    if (b.extra?.type === 'wide') T.wides += b.extra.runs;
    if (b.extra?.type === 'noball') T.noballs += b.extra.runs;
    if (b.isLegal) { W.balls += 1; T.balls += 1; if (!b.runs) { W.dots += 1; T.dots += 1; } }
    if (b.wicket) { T.wickets += 1; O.wickets += 1; B.out = b.wicket.text; if (b.wicket.type !== 'run out') W.wickets += 1; }
  }
  return { bat: [...bat.values()], bowl: [...bowl.values()], teams: [...teams.values()], overs: [...overs.values()] };
}

// args: { team, innings, overFrom, overTo, player }
export function runTool(tool, args, balls, state) {
  const T = TOOLS[tool];
  if (!T) return null;
  let used = balls;
  if (args.team) used = used.filter((b) => (T.bowling ? b.bowling : b.batting) === args.team);
  if (args.innings) used = used.filter((b) => b.innings === args.innings);
  if (args.overFrom) used = used.filter((b) => b.over >= args.overFrom && b.over <= (args.overTo ?? args.overFrom));
  const name = (id) => state.teams[id].name;
  const where = [
    args.overFrom ? (args.overTo && args.overTo !== args.overFrom ? `in overs ${args.overFrom} to ${args.overTo}` : `in over ${args.overFrom}`) : '',
    args.team ? `${T.bowling ? 'bowling' : 'batting'} for ${name(args.team)}` : '',
    args.innings ? `in innings ${args.innings}` : '',
  ].filter(Boolean).join(', ');
  if (!used.length && !T.noBalls) {
    return { answer: `No ball has been bowled ${where || 'in this match'} yet, so there is nothing to count.`, facts: { where }, evidence: null };
  }
  const out = T.run({ balls: used, t: tally(used), state, args, name, where: where ? ` ${where}` : ' so far' });
  if (!out) return null;
  const from = out.range || used;
  const evidence = T.noBalls || !from.length ? null
    : { fromSeq: from[0].seq, toSeq: from.at(-1).seq, balls: from.length, from: `${from[0].overText}`, to: `${from.at(-1).overText}`,
      innings: [...new Set(from.map((b) => b.innings))] };
  return { answer: out.answer, facts: { ...out.facts, where }, evidence };
}

const best = (list, key, low = false) => {
  if (!list.length) return [];
  const v = (low ? Math.min : Math.max)(...list.map((x) => x[key]));
  return list.filter((x) => x[key] === v);
};

export const TOOLS = {
  score: { about: 'current or final score', run: ({ state, name, args }) => {
    const list = state.innings.filter((i) => (!args.team || i.batting === args.team) && (!args.innings || i.number === args.innings) && i.overRuns.length);
    if (args.overFrom) return null;
    const rows = list.map((i) => ({ team: name(i.batting), runs: i.runs, wickets: i.wickets, overs: oversWords(i.legalBalls) }));
    return { answer: `${rows.map((r) => `${r.team} ${r.runs}/${r.wickets} in ${r.overs} overs`).join('. ')}.`, facts: { rows } };
  } },
  top_scorer: { about: 'who has the most runs', run: ({ t, where, name }) => {
    const b = best(t.bat, 'runs');
    if (!b[0]?.runs) return { answer: `Nobody has scored off the bat${where}.`, facts: {} };
    return { answer: `${joinNames(b.map((x) => x.name))} ${b.length > 1 ? 'are level at the top' : 'is the top scorer'}${where} with ${plural(b[0].runs, 'run')}`
      + `${b.length === 1 ? ` off ${plural(b[0].balls, 'ball')} (${plural(b[0].fours, 'four')}, ${plural(b[0].sixes, 'six')}) for ${name(b[0].team)}` : ''}.`, facts: { players: b } };
  } },
  best_bowler: { about: 'who has the most wickets / best bowling', bowling: true, run: ({ t, where, name }) => {
    const b = best(best(t.bowl, 'wickets'), 'runs', true);
    if (!b[0]?.wickets) return { answer: `No bowler has taken a wicket${where}.`, facts: {} };
    return { answer: `${joinNames(b.map((x) => `${x.name} (${name(x.team)})`))} ${b.length > 1 ? 'have' : 'has'} the best bowling${where}: `
      + `${plural(b[0].wickets, 'wicket')} for ${plural(b[0].runs, 'run')}${b.length === 1 ? ` in ${oversWords(b[0].balls)} overs` : ''}.`, facts: { players: b } };
  } },
  economy: { about: 'most economical bowler', bowling: true, run: ({ t, where }) => {
    const list = t.bowl.filter((x) => x.balls >= 6).map((x) => ({ ...x, economy: runRate(x.runs, x.balls) }));
    if (!list.length) return { answer: `No bowler has finished a full over${where}, so I can't compare economy yet.`, facts: {} };
    const b = best(list, 'economy', true)[0];
    return { answer: `${b.name} has the best economy${where}: ${b.economy} runs an over (${b.runs} runs in ${oversWords(b.balls)} overs, counting bowlers with at least 1 over).`, facts: { b, min: 1 } };
  } },
  strike_rate: { about: 'fastest scoring batter', run: ({ t, where }) => {
    const list = t.bat.filter((x) => x.balls >= 10).map((x) => ({ ...x, strikeRate: r2((x.runs * 100) / x.balls) }));
    if (!list.length) return { answer: `No batter has faced 10 balls${where}, so I can't compare strike rates yet.`, facts: { min: 10 } };
    const b = best(list, 'strikeRate')[0];
    return { answer: `${b.name} has the best strike rate${where}: ${b.strikeRate} (${b.runs} runs off ${b.balls} balls, counting batters who faced at least 10).`, facts: { b, min: 10 } };
  } },
  player: { about: "one player's batting and bowling", run: ({ t, args, state, name }) => {
    const team = Object.values(state.teams).find((x) => x.players.some((p) => p.name === args.player));
    if (!team) return null;
    const b = t.bat.find((x) => x.name === args.player); const w = t.bowl.find((x) => x.name === args.player);
    const crease = state.innings.at(-1).batters.some((x) => x.name === args.player && !x.out) && !state.innings.at(-1).done;
    const parts = [];
    if (b) parts.push(`${b.runs} ${b.runs === 1 ? 'run' : 'runs'} off ${plural(b.balls, 'ball')} with ${plural(b.fours, 'four')} and ${plural(b.sixes, 'six')}${b.out ? ` (${b.out})` : crease ? ', still batting' : ', not out'}`);
    if (w) parts.push(`${plural(w.wickets, 'wicket')} for ${plural(w.runs, 'run')} in ${oversWords(w.balls)} overs`);
    if (!parts.length) return { answer: `${args.player} (${name(team.id)}) has not faced or bowled a ball yet in this match.`, facts: {} };
    return { answer: `${args.player} (${name(team.id)}): ${parts.join('. Bowling: ').replace(/^(\d+ wickets?)/, 'Bowling: $1')}.`, facts: { batting: b, bowling: w } };
  } },
  most_sixes: { about: 'who hit the most sixes', run: ({ t, where }) => mostHits(t, 'sixes', 'six', where) },
  most_fours: { about: 'who hit the most fours', run: ({ t, where }) => mostHits(t, 'fours', 'four', where) },
  boundaries: { about: 'how many fours and sixes in total', run: ({ t, where, name }) => ({
    answer: `${t.teams.map((x) => `${name(x.team)}: ${plural(x.fours, 'four')} and ${plural(x.sixes, 'six')}`).join('. ')}${where}.`, facts: { teams: t.teams } }) },
  extras: { about: 'extras, wides and no-balls', run: ({ t, where, name }) => ({
    answer: `Extras${where}: ${t.teams.map((x) => `${name(x.team)} received ${x.extras} (${x.wides} from wides, ${x.noballs} from no-balls)`).join('. ')}.`, facts: { teams: t.teams } }) },
  dot_balls: { about: 'dot balls', run: ({ t, where, name }) => ({
    answer: `Dot balls${where}: ${t.teams.map((x) => `${name(x.team)} faced ${x.dots}`).join(', ')}.`, facts: { teams: t.teams } }) },
  runs_in_overs: { about: 'runs and wickets in chosen overs, or a phase such as the powerplay', run: ({ t, where, name }) => ({
    answer: `${t.teams.map((x) => `${name(x.team)} scored ${plural(x.runs, 'run')} and lost ${plural(x.wickets, 'wicket')}`).join('. ')}${where}.`, facts: { teams: t.teams } }) },
  last_over: { about: 'what happened in the last completed or current over', run: ({ balls, name }) => {
    const end = balls.at(-1); const list = balls.filter((b) => b.innings === end.innings && b.over === end.over);
    const runs = list.reduce((s, b) => s + b.runs, 0); const w = list.filter((b) => b.wicket).length;
    return { answer: `Over ${end.over}${end.endOfOver ? '' : ' (still going)'}, bowled by ${end.bowler}: ${plural(runs, 'run')} and ${plural(w, 'wicket')} for ${name(end.batting)}.`,
      facts: { over: end.over, runs, wickets: w, bowler: end.bowler }, range: list };
  } },
  best_over: { about: 'most expensive over', run: ({ t, where, name }) => {
    const o = best(t.overs, 'runs')[0];
    return { answer: `The biggest over${where} was over ${o.over} of ${name(o.team)}'s innings: ${plural(o.runs, 'run')}, bowled by ${o.bowler}.`, facts: { o } };
  } },
  run_rate: { about: 'current run rate', run: ({ state, name }) => {
    const i = state.innings.filter((x) => x.overRuns.length).at(-1); const rr = runRate(i.runs, i.legalBalls);
    return { answer: `${name(i.batting)} are scoring at ${rr} runs an over (${i.runs} runs in ${oversWords(i.legalBalls)} overs).`, facts: { rr, runs: i.runs, overs: oversWords(i.legalBalls) } };
  } },
  target: { about: 'target, runs needed and required rate', noBalls: true, run: ({ state, name }) => {
    if (state.result) return { answer: `The match is over: ${state.result.text}.`, facts: { result: state.result.text } };
    const i = state.innings[1];
    if (!i) return { answer: `There is no target yet. ${name(state.innings[0].batting)} are still batting first.`, facts: {} };
    const need = i.target - i.runs; const left = state.overs * 6 - i.legalBalls; const rate = r2((need * 6) / left);
    return { answer: `${name(i.batting)} need ${plural(need, 'run')} from ${plural(left, 'ball')}. The target is ${i.target} and the required rate is ${rate}.`, facts: { need, left, rate, target: i.target } };
  } },
  wickets: { about: 'fall of wickets', run: ({ state, name, args }) => {
    const list = state.innings.filter((i) => i.overRuns.length && (!args.team || i.batting === args.team) && (!args.innings || i.number === args.innings));
    const rows = list.map((i) => ({ team: name(i.batting), wickets: i.wickets, fall: i.fallOfWickets.map((f) => `${f.runs}/${f.wicket} (${f.player}, ${f.overs})`) }));
    return { answer: rows.map((r) => `${r.team} have lost ${plural(r.wickets, 'wicket')}${r.fall.length ? `: ${r.fall.join(', ')}` : ''}`).join('. ') + '.', facts: { rows } };
  } },
  last_wicket: { about: 'the latest wicket', run: ({ balls, name }) => {
    const b = balls.filter((x) => x.wicket).at(-1);
    if (!b) return { answer: 'No wicket has fallen yet in this match.', facts: {} };
    return { answer: `The last wicket was ${b.wicket.player} (${name(b.batting)}), ${b.wicket.text}, for ${b.wicket.batterRuns} off ${plural(b.wicket.batterBalls, 'ball')} at ${b.overText}.`,
      facts: { wicket: b.wicket, over: b.overText }, range: [b] };
  } },
  at_crease: { about: 'who is batting and bowling now', run: ({ state }) => {
    const i = state.innings.filter((x) => x.overRuns.length).at(-1);
    const two = i.batters.filter((b) => !b.out).map((b) => `${b.name} ${b.runs} (${b.balls})`);
    return { answer: `At the crease: ${joinNames(two)}. ${i.bowler} is bowling.`, facts: { two, bowler: i.bowler } };
  } },
  partnership: { about: 'current partnership', run: ({ state }) => {
    const i = state.innings.filter((x) => x.overRuns.length).at(-1); const p = i.partnerships.at(-1);
    return { answer: `The current partnership is ${plural(p.runs, 'run')} off ${plural(p.balls, 'ball')}, between ${joinNames(i.batters.filter((b) => !b.out).map((b) => b.name))}.`, facts: { p } };
  } },
  toss: { about: 'who won the toss', noBalls: true, run: ({ state, name }) => ({
    answer: `${name(state.toss.winner)} won the toss and chose to ${state.toss.decision}.`, facts: {} }) },
  venue: { about: 'where the match is played', noBalls: true, run: ({ state }) => ({ answer: `The match is being played at ${state.venue}.`, facts: {} }) },
  teams: { about: 'which teams are playing, or a squad list', noBalls: true, run: ({ state, name, args }) => ({
    answer: args.team ? `${name(args.team)}: ${state.teams[args.team].players.map((p) => p.name).join(', ')}.` : `${Object.values(state.teams).map((x) => x.name).join(' vs ')}.`, facts: {} }) },
  result: { about: 'the result, only if the match is finished', noBalls: true, run: ({ state }) => ({
    answer: state.result ? `${state.result.text}.` : "The match is still going on, so there is no winner yet. I can't predict one.", facts: {}, refused: !state.result }) },
};

function mostHits(t, key, word, where) {
  const b = best(t.bat, key);
  if (!b[0]?.[key]) return { answer: `Nobody has hit a ${word}${where}.`, facts: {} };
  return { answer: `${joinNames(b.map((x) => x.name))} ${b.length > 1 ? 'have each' : 'has'} hit the most ${word === 'six' ? 'sixes' : 'fours'}${where}: ${b[0][key]}.`, facts: { players: b } };
}
