// Stats Corner numbers, worked out from the ball data of every match (live ones included), never stored.
// matches: [{ fx, series, state, balls }]
const r2 = (n) => Math.round(n * 100) / 100;

export function computeStats(matches) {
  const bat = new Map(); const bowl = new Map(); const field = new Map(); const teamInns = []; const wins = [];
  const get = (map, p, team, init) => { if (!map.has(p.id)) map.set(p.id, { id: p.id, name: p.name, team, ...init() }); return map.get(p.id); };
  for (const { fx, state, balls } of matches) {
    if (!state.innings[0]?.legalBalls && !balls.length) continue;
    const byName = {};
    for (const t of Object.values(state.teams)) for (const p of t.players) byName[`${t.id}|${p.name}`] = { p, team: t.id };
    const seen = new Set();
    for (const inn of state.innings) {
      if (inn.superOver) continue;
      if (inn.legalBalls || inn.done) teamInns.push({ team: inn.batting, vs: inn.bowling, runs: inn.runs, wickets: inn.wickets, balls: inn.legalBalls, bpo: state.bpo, match: fx.id, format: state.format, done: inn.done });
      for (const b of inn.batters) {
        const who = byName[`${inn.batting}|${b.name}`]; if (!who) continue;
        const s = get(bat, who.p, who.team, () => ({ mat: new Set(), inns: 0, runs: 0, balls: 0, outs: 0, hs: 0, hsNo: false, h: 0, f: 0, fours: 0, sixes: 0 }));
        if (!b.balls && !b.out) continue;
        s.inns += 1; s.runs += b.runs; s.balls += b.balls; s.fours += b.fours; s.sixes += b.sixes;
        if (b.out) s.outs += 1;
        if (b.runs > s.hs || (b.runs === s.hs && !b.out)) { s.hs = b.runs; s.hsNo = !b.out; }
        if (b.runs >= 100) s.h += 1; else if (b.runs >= 50) s.f += 1;
      }
      for (const b of inn.bowlers) {
        const who = byName[`${inn.bowling}|${b.name}`]; if (!who) continue;
        const s = get(bowl, who.p, who.team, () => ({ mat: new Set(), balls: 0, runs: 0, wkts: 0, bbW: -1, bbR: 0, five: 0 }));
        s.balls += b.balls; s.runs += b.runs; s.wkts += b.wickets;
        if (b.wickets > s.bbW || (b.wickets === s.bbW && b.runs < s.bbR)) { s.bbW = b.wickets; s.bbR = b.runs; }
        if (b.wickets >= 5) s.five += 1;
      }
    }
    // Matches played: everyone in both XIs once the match has started.
    for (const t of Object.values(state.teams)) for (const p of t.players) {
      if (seen.has(p.id)) continue; seen.add(p.id);
      get(bat, p, t.id, () => ({ mat: new Set(), inns: 0, runs: 0, balls: 0, outs: 0, hs: 0, hsNo: false, h: 0, f: 0, fours: 0, sixes: 0 })).mat.add(fx.id);
      if (bowl.has(p.id)) bowl.get(p.id).mat.add(fx.id);
      get(field, p, t.id, () => ({ mat: new Set(), catches: 0, wk: 0 })).mat.add(fx.id);
    }
    for (const b of balls) {
      const w = b.wicket; if (!w?.fielder || b.superOver) continue;
      const who = byName[`${b.bowling}|${w.fielder}`]; if (!who) continue;
      const s = get(field, who.p, who.team, () => ({ mat: new Set(), catches: 0, wk: 0 }));
      const keeper = state.teams[b.bowling].players[4]?.name === w.fielder;
      if (w.type === 'caught' && !keeper) s.catches += 1;
      if (keeper && (w.type === 'caught' || w.type === 'stumped')) s.wk += 1;
    }
    for (const t of Object.values(state.teams)) for (const p of t.players) if (bowl.has(p.id)) bowl.get(p.id).mat.add(fx.id);
    if (state.result?.winner) wins.push({ team: state.result.winner, text: state.result.text, runs: state.result.runs || 0, wickets: state.result.wickets || 0, innings: !!state.result.innings, match: fx.id });
  }
  const batting = [...bat.values()].filter((s) => s.inns > 0).map((s) => ({ ...s, mat: s.mat.size, avg: s.outs ? r2(s.runs / s.outs) : s.runs ? r2(s.runs) : 0,
    sr: s.balls ? r2((s.runs * 100) / s.balls) : 0, hsText: `${s.hs}${s.hsNo ? '*' : ''}` }));
  const bowling = [...bowl.values()].filter((s) => s.balls > 0).map((s) => ({ ...s, mat: s.mat.size, overs: `${Math.floor(s.balls / 6)}.${s.balls % 6}`,
    avg: s.wkts ? r2(s.runs / s.wkts) : null, econ: r2((s.runs * 6) / s.balls), sr: s.wkts ? r2(s.balls / s.wkts) : null, bbi: s.bbW >= 0 ? `${s.bbW}/${s.bbR}` : '-' }));
  const fielding = [...field.values()].map((s) => ({ ...s, mat: s.mat.size })).filter((s) => s.catches || s.wk);
  return { batting, bowling, fielding, teamInns, wins };
}

const BAT_COLS = [['runs', 'Runs'], ['mat', 'Mat'], ['inns', 'Inns'], ['hs', 'HS'], ['avg', 'Avg'], ['sr', 'SR'], ['h', '100'], ['f', '50'], ['fours', '4s'], ['sixes', '6s']];
const BOWL_COLS = [['wkts', 'Wkts'], ['mat', 'Mat'], ['balls', 'Overs'], ['runs', 'Runs'], ['bbW', 'BBI'], ['avg', 'Avg'], ['econ', 'Econ'], ['sr', 'SR'], ['five', '5W']];
const asc = (k) => (a, b) => (a[k] ?? 1e9) - (b[k] ?? 1e9);
const desc = (k) => (a, b) => (b[k] ?? -1) - (a[k] ?? -1);
// Each category: which list, the column it ranks by, which way, and who qualifies.
export const CATEGORIES = [
  { id: 'runs', group: 'Batting', label: 'Most Runs', list: 'batting', key: 'runs', sort: desc('runs'), cols: BAT_COLS, stat: (s) => s.runs },
  { id: 'hs', group: 'Batting', label: 'Highest Score', list: 'batting', key: 'hs', sort: desc('hs'), cols: BAT_COLS, stat: (s) => s.hsText },
  { id: 'avg', group: 'Batting', label: 'Best Average', list: 'batting', key: 'avg', sort: desc('avg'), cols: BAT_COLS, stat: (s) => s.avg, min: (s) => s.inns >= 1 && s.runs >= 20 },
  { id: 'sr', group: 'Batting', label: 'Best Strike Rate', list: 'batting', key: 'sr', sort: desc('sr'), cols: BAT_COLS, stat: (s) => s.sr, min: (s) => s.balls >= 10 },
  { id: 'h', group: 'Batting', label: 'Most 100s', list: 'batting', key: 'h', sort: (a, b) => b.h - a.h || b.runs - a.runs, cols: BAT_COLS, stat: (s) => s.h },
  { id: 'f', group: 'Batting', label: 'Most 50s', list: 'batting', key: 'f', sort: (a, b) => b.f - a.f || b.runs - a.runs, cols: BAT_COLS, stat: (s) => s.f },
  { id: 'fours', group: 'Batting', label: 'Most 4s', list: 'batting', key: 'fours', sort: desc('fours'), cols: BAT_COLS, stat: (s) => s.fours },
  { id: 'sixes', group: 'Batting', label: 'Most 6s', list: 'batting', key: 'sixes', sort: desc('sixes'), cols: BAT_COLS, stat: (s) => s.sixes },
  { id: 'wkts', group: 'Bowling', label: 'Most Wickets', list: 'bowling', key: 'wkts', sort: (a, b) => b.wkts - a.wkts || a.runs - b.runs, cols: BOWL_COLS, stat: (s) => s.wkts },
  { id: 'bbi', group: 'Bowling', label: 'Best Figures', list: 'bowling', key: 'bbW', sort: (a, b) => b.bbW - a.bbW || a.bbR - b.bbR, cols: BOWL_COLS, stat: (s) => s.bbi },
  { id: 'econ', group: 'Bowling', label: 'Best Economy', list: 'bowling', key: 'econ', sort: asc('econ'), cols: BOWL_COLS, stat: (s) => s.econ, min: (s) => s.balls >= 12 },
  { id: 'bavg', group: 'Bowling', label: 'Best Bowling Average', list: 'bowling', key: 'avg', sort: asc('avg'), cols: BOWL_COLS, stat: (s) => s.avg, min: (s) => s.wkts >= 1 },
  { id: 'five', group: 'Bowling', label: 'Most 5-Wicket Hauls', list: 'bowling', key: 'five', sort: (a, b) => b.five - a.five || b.wkts - a.wkts, cols: BOWL_COLS, stat: (s) => s.five },
  { id: 'hitot', group: 'Team', label: 'Highest Total', list: 'teamInns', key: 'runs', sort: desc('runs'), team: true, stat: (s) => `${s.runs}/${s.wickets}` },
  { id: 'lotot', group: 'Team', label: 'Lowest Total', list: 'teamInns', key: 'runs', sort: asc('runs'), team: true, stat: (s) => `${s.runs}/${s.wickets}`, min: (s) => s.done && s.wickets >= 10 },
  { id: 'bigwin', group: 'Team', label: 'Biggest Win', list: 'wins', key: 'runs', sort: (a, b) => (b.innings - a.innings) || b.runs - a.runs || b.wickets - a.wickets, team: true, stat: (s) => s.text.replace(/^.* won by /, '') },
  { id: 'catches', group: 'Fielding', label: 'Most Catches', list: 'fielding', key: 'catches', sort: desc('catches'), stat: (s) => s.catches, min: (s) => s.catches > 0 },
  { id: 'wk', group: 'Fielding', label: 'Wicketkeeper Dismissals', list: 'fielding', key: 'wk', sort: desc('wk'), stat: (s) => s.wk, min: (s) => s.wk > 0 },
];

// Player of the Match: runs + 22 a wicket + 8 a catch or stumping, with a bonus for the winning side.
export function playerOfMatch(state, balls) {
  if (!state.result) return null;
  const score = {};
  const add = (team, name, n) => { const k = `${team}|${name}`; score[k] = (score[k] || 0) + n; };
  for (const inn of state.innings) {
    for (const b of inn.batters) add(inn.batting, b.name, b.runs + (b.runs >= 50 ? 10 : 0) + (b.balls ? (b.runs / b.balls - 1.1) * 8 : 0));
    for (const b of inn.bowlers) add(inn.bowling, b.name, b.wickets * 22 - Math.max(0, b.runs - b.balls * 1.3) * 0.4);
  }
  for (const b of balls) if (b.wicket?.fielder) add(b.bowling, b.wicket.fielder, 8);
  const win = state.result.winner;
  const best = Object.entries(score).sort((a, b) => (b[1] + (b[0].startsWith(`${win}|`) ? 15 : 0)) - (a[1] + (a[0].startsWith(`${win}|`) ? 15 : 0)))[0];
  if (!best) return null;
  const [team, name] = best[0].split('|');
  const p = state.teams[team].players.find((x) => x.name === name);
  const bat = state.innings.flatMap((i) => (i.batting === team ? i.batters.filter((x) => x.name === name) : []));
  const bowl = state.innings.flatMap((i) => (i.bowling === team ? i.bowlers.filter((x) => x.name === name) : []));
  const line = [bat.length && bat.map((x) => `${x.runs}${x.out ? '' : '*'} (${x.balls})`).join(' & '), bowl.length && bowl.map((x) => `${x.wickets}/${x.runs}`).join(' & ')].filter(Boolean).join(' · ');
  return { id: p?.id, name, team, line };
}
