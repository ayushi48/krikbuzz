// React hooks over the Match Centre store.
import { useMemo } from 'react';
import { TEAMS } from '../data/teams.js';
import { SERIES, VENUES } from '../data/world.js';
import { current, oversShort, scoreOf } from '../engine/matchEngine.js';
import { engineOf, statusOf, useCentre, allEngines } from './centreStore.js';

// One match: re-renders when a ball is bowled in it (and once a second, for countdowns).
export function useMatch(id) {
  useCentre((s) => s.revs[id] || 0); useCentre((s) => s.ready);
  const now = useCentre((s) => s.now);
  const e = engineOf(id);
  return e ? { e, status: statusOf(e, now), now } : null;
}

// Every match: re-renders whenever any ball is bowled anywhere.
export function useAllMatches() {
  const rev = useCentre((s) => s.rev); const now = useCentre((s) => s.now); useCentre((s) => s.ready);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => allEngines().map((e) => ({ e, status: statusOf(e, now) })), [rev, Math.floor(now / 5000)]);
}

export const seriesOf = (fx) => SERIES[fx.series];
export const venueOf = (fx) => VENUES[fx.venue];
export const teamsOf = (fx) => [TEAMS[fx.home], TEAMS[fx.away]];
export const matchTitle = (fx) => `${TEAMS[fx.home].name} vs ${TEAMS[fx.away].name}`;

// One line per team for cards and the ticker: { id, code, score, overs, batting }
export function scoreRows(e) {
  const s = e.state; const fx = e.fx;
  const live = !s.result && s.innings[0].legalBalls > 0; const inn = current(s);
  return [fx.home, fx.away].map((id) => {
    const inns = s.innings.filter((i) => i.batting === id && !i.superOver);
    const lastInn = inns.at(-1);
    return { id, code: TEAMS[id].code, name: TEAMS[id].name, score: scoreOf(s, id),
      overs: lastInn && (lastInn.legalBalls || lastInn.done) ? oversShort(lastInn.legalBalls, s.bpo) : null,
      batting: live && inn.batting === id, won: s.result?.winner === id };
  });
}

// "IND need 45 off 30" / "Day 2 · ENG lead by 34" / the result
export function statusLine(e, status) {
  const s = e.state;
  if (status === 'UPCOMING') return s.toss && null;
  if (s.result) return s.result.text;
  const inn = current(s); const code = (id) => TEAMS[id].code;
  if (inn.superOver) return `Super Over · ${code(inn.batting)} batting`;
  if (inn.target) return `${code(inn.batting)} need ${Math.max(0, inn.target - inn.runs)} from ${inn.maxBalls - inn.legalBalls} balls`;
  if (s.format === 'TEST') {
    const tot = (id) => s.innings.filter((i) => i.batting === id).reduce((a, i) => a + i.runs, 0);
    const lead = tot(inn.batting) - tot(inn.bowling);
    return `Day ${s.day} · ${inn.number === 1 ? `${code(inn.batting)} batting first` : lead >= 0 ? `${code(inn.batting)} lead by ${lead}` : `${code(inn.batting)} trail by ${-lead}`}`;
  }
  if (s.innings.length === 1 && !inn.legalBalls) return s.toss.text;
  return `${code(inn.batting)} batting · CRR ${inn.legalBalls ? ((inn.runs * 6) / inn.legalBalls).toFixed(2) : '0.00'}`;
}

export function countdown(ms) {
  if (ms <= 0) return 'Starting…';
  const s = Math.floor(ms / 1000); const d = Math.floor(s / 86400); const h = Math.floor((s % 86400) / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
  if (d) return `${d}d ${h}h ${m}m`;
  if (h) return `${h}h ${m}m ${String(sec).padStart(2, '0')}s`;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}
