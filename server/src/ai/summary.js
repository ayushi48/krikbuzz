// When an innings ends: a headline and 3 highlights. Facts are picked by code, the AI only words them.
import { col } from '../db.js';
import { oversWords, runRate } from '../engine/scoring.js';
import { bus } from '../realtime/bus.js';
import { TEAMS } from '../engine/teams.js';
import { askLlmJson, aiStats, hasLlm } from './llm.js';
import { checkNames, checkNumbers } from './guard.js';

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function inningsFacts(state, number) {
  const i = state.innings[number - 1]; const name = (id) => state.teams[id].name;
  const top = [...i.batters].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
  const bowl = [...i.bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];
  const pairs = i.partnerships.map((p, k) => ({ ...p, wicket: k + 1 })).sort((a, b) => b.runs - a.runs)[0];
  const over = Math.max(...i.overRuns); const at = i.overRuns.indexOf(over) + 1;
  const third = pairs.runs >= over * 2
    ? `The best partnership was ${pairs.runs} runs off ${pairs.balls} balls for the ${pairs.wicket}${{ 1: 'st', 2: 'nd', 3: 'rd' }[pairs.wicket] || 'th'} wicket.`
    : `Over ${at} was the biggest over with ${over} runs.`;
  return {
    headline: number === 2 && state.result ? `${state.result.text}.`
      : `${name(i.batting)} finish on ${i.runs}/${i.wickets} in ${oversWords(i.legalBalls)} overs, at ${runRate(i.runs, i.legalBalls)} an over.`,
    highlights: [
      `${top.name} led the batting with ${top.runs} off ${top.balls} balls (${count(top.fours, 'four', 'fours')}, ${count(top.sixes, 'six', 'sixes')}).`,
      `${bowl.name} took ${bowl.wickets} for ${bowl.runs} in ${oversWords(bowl.balls)} overs.`,
      third,
    ],
  };
}

export async function summariseInnings(matchId, state, innings) {
  const facts = inningsFacts(state, innings);
  let doc = { ...facts, source: 'code' };
  if (hasLlm()) {
    const out = await askLlmJson({ who: 'background', timeoutMs: 12000, maxTokens: 900,
      system: 'Rewrite this cricket innings summary in lively English. Keep the same facts in the same order, keep every number and name exactly, add nothing. '
        + 'Reply with ONLY {"headline":"...","highlights":["...","...","..."]}', user: JSON.stringify(facts) });
    const players = TEAMS.flatMap((t) => t.players.map((p) => p.name));
    // Each line is checked against its OWN fact, so numbers cannot move from one player to another.
    const same = (t, f) => typeof t === 'string' && t.length < 300 && checkNumbers(t, f).ok && checkNames(t, f, players);
    if (out && Array.isArray(out.highlights) && out.highlights.length === 3 && same(out.headline, facts.headline)
      && out.highlights.every((h, k) => same(h, facts.highlights[k]))) doc = { headline: out.headline, highlights: out.highlights, source: 'ai' };
    else if (out) aiStats.blockedByNumberCheck += 1;
  }
  const summary = { matchId, loop: state.loop, innings, team: state.teams[state.innings[innings - 1].batting].name, ...doc };
  await col('summaries').updateOne({ matchId, loop: state.loop, innings }, { $set: { ...summary, at: new Date() } }, { upsert: true });
  bus.toRoom(matchId, { type: 'summary', ...summary });
}
