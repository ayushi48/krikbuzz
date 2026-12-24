// Small live graphs for the Stadium layout: run worm, win chance, runs per over, scoring mix and a mini scoreboard.
import { useState } from 'react';
import { currentInnings, oversText } from '@engine/scoring.js';
import { Card, Tabs, segClass } from './ui.jsx';

const COLOURS = ['var(--s1)', 'var(--s2)'];
const nice = (v, step) => Math.max(step, Math.ceil((v * 1.05) / step) * step);
// The innings on screen: the newest one that has a ball, so the gap between innings still shows the last one.
export const shownInnings = (state) => [...state.innings].reverse().find((i) => i.overRuns.length) || currentInnings(state);

// Win chance of the batting side, from the newest ball. Null before the first ball.
export function winNow(m) {
  const b = m.balls.findLast((x) => x.winChance); if (!b) return null;
  const inn = shownInnings(m.state); const bat = inn.batting; const bowl = inn.bowling;
  const pct = b.winChance.team === bat ? b.winChance.pct : 100 - b.winChance.pct;
  return { bat: m.state.teams[bat], bowl: m.state.teams[bowl], pct };
}

export function WinBar({ m }) {
  const w = winNow(m); if (!w) return null;
  return (
    <div className="mt-4" aria-label={`Win chance: ${w.bat.name} ${w.pct} percent, ${w.bowl.name} ${100 - w.pct} percent`} role="img">
      <div className="relative h-2.5 rounded-full overflow-hidden bg-ball/35">
        <i className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-neon to-[#19c7ff] shadow-[0_0_14px_rgba(46,242,164,.6)] transition-[width] duration-1000" style={{ width: `${w.pct}%` }} />
      </div>
      <div className="flex justify-between text-[13px] text-chalk/70 mt-1.5 num"><span>{w.bat.name} <b className="text-chalk">{w.pct}%</b></span><span><b className="text-chalk">{100 - w.pct}%</b> {w.bowl.name}</span></div>
    </div>);
}

// ---------- Run worm, both innings ----------
function Worm({ m }) {
  const { state, balls } = m; const n = state.overs; const W = 520; const H = 220; const L = 32; const R = 10; const T = 10; const B = 24;
  const inns = state.innings.filter((i) => i.overRuns.length);
  const max = nice(Math.max(...inns.map((i) => Math.max(i.runs, i.target || 0))), 40);
  const x = (o) => L + (o / n) * (W - L - R); const y = (v) => T + (1 - v / max) * (H - T - B);
  const [hover, setHover] = useState(null);
  const pts = inns.map((i) => [{ x: 0, runs: 0 }, ...balls.filter((b) => b.innings === i.number).map((b) => ({ x: b.score.legalBalls / 6, runs: b.score.runs, out: b.wicket }))]);
  const target = inns.find((i) => i.target)?.target;
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.round(Math.min(n, Math.max(0, ((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * n)))); };
  const at = (p, o) => p.filter((q) => q.x <= o).at(-1);
  return (<>
    <ul className="flex flex-wrap gap-x-5 gap-y-1 mb-1 text-sm">{inns.map((i, k) => <li key={i.number} className="flex items-center gap-2"><span aria-hidden="true" className="w-5 h-0.5" style={{ background: COLOURS[k] }} />{state.teams[i.batting].name} <b className="num">{i.runs}/{i.wickets}</b></li>)}</ul>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Total runs by over. ${inns.map((i) => `${state.teams[i.batting].name} ${i.runs}`).join(', ')}`} className="w-full h-auto block touch-pan-y" onPointerMove={move} onPointerLeave={() => setHover(null)}>
      <defs>{COLOURS.map((c, k) => <linearGradient key={k} id={`worm${k}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".28" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient>)}</defs>
      {[0, max / 2, max].map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" /><text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--soft)">{t}</text></g>)}
      {[5, 10, 15, 20].filter((o) => o <= n).map((o) => <text key={o} x={x(o)} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--soft)">{o}</text>)}
      {target && <g><line x1={L} x2={W - R} y1={y(target)} y2={y(target)} stroke="var(--color-willow)" strokeDasharray="4 5" opacity=".7" /><text x={W - R} y={y(target) - 5} textAnchor="end" fontSize="12" fill="var(--color-willow)">Target {target}</text></g>}
      {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--soft)" />}
      {pts.map((p, k) => { const line = p.map((q) => `${x(q.x)},${y(q.runs)}`).join(' '); const end = p.at(-1);
        return <g key={k}><polygon fill={`url(#worm${k})`} points={`${x(0)},${y(0)} ${line} ${x(end.x)},${y(0)}`} />
          <polyline fill="none" stroke={COLOURS[k]} strokeWidth="2.5" strokeLinejoin="round" points={line} />
          {p.filter((q) => q.out).map((q, j) => <circle key={j} cx={x(q.x)} cy={y(q.runs)} r="4.5" fill="var(--color-ball)" stroke="var(--card)" strokeWidth="2" />)}
          {k === pts.length - 1 && <circle cx={x(end.x)} cy={y(end.runs)} r="5" fill={COLOURS[k]} className="animate-pulse" />}</g>; })}
    </svg>
    <p className="text-sm text-soft min-h-6">{hover === null ? 'Red dots are wickets. Touch the graph to compare any over.' : `After ${hover} overs: ${pts.map((p, k) => { const v = p.at(-1).x >= hover || inns[k].done ? at(p, hover) : null; return v ? `${state.teams[inns[k].batting].name} ${v.runs}` : null; }).filter(Boolean).join(', ') || 'not bowled yet'}`}</p>
  </>);
}

// ---------- Win chance through the match ----------
function WinLine({ m }) {
  const { state, balls } = m; const n = state.overs; const W = 520; const H = 200; const L = 32; const R = 10; const T = 10; const B = 26;
  const first = state.innings[0].batting; const other = Object.keys(state.teams).find((t) => t !== first);
  const pts = balls.filter((b) => b.winChance).map((b) => ({ x: (b.innings - 1) * n + b.score.legalBalls / 6, pct: b.winChance.team === first ? b.winChance.pct : 100 - b.winChance.pct }));
  if (!pts.length) return <p className="text-soft py-10 text-center">Starts with the first ball.</p>;
  const x = (o) => L + (o / (n * 2)) * (W - L - R); const y = (p) => T + (1 - p / 100) * (H - T - B); const now = pts.at(-1);
  const line = pts.map((p) => `${x(p.x)},${y(p.pct)}`).join(' ');
  return (<>
    <p className="mb-1 text-sm">{state.teams[first].name} <strong className="num">{now.pct}%</strong> · {state.teams[other].name} <strong className="num">{100 - now.pct}%</strong></p>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Win chance for ${state.teams[first].name}, now ${now.pct} percent`} className="w-full h-auto block">
      <rect x={L} y={T} width={W - L - R} height={y(50) - T} fill="var(--s1)" opacity=".06" /><rect x={L} y={y(50)} width={W - L - R} height={y(0) - y(50)} fill="var(--s2)" opacity=".06" />
      {[0, 50, 100].map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray={t === 50 ? '3 4' : undefined} /><text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--soft)">{t}</text></g>)}
      <line x1={x(n)} x2={x(n)} y1={T} y2={H - B} stroke="var(--soft)" strokeDasharray="3 4" />
      <text x={x(n / 2)} y={H - 7} textAnchor="middle" fontSize="12" fill="var(--soft)">Innings 1</text><text x={x(n * 1.5)} y={H - 7} textAnchor="middle" fontSize="12" fill="var(--soft)">Innings 2</text>
      <polyline fill="none" stroke="var(--s1)" strokeWidth="2.5" strokeLinejoin="round" points={line} />
      <circle cx={x(now.x)} cy={y(now.pct)} r="5" fill="var(--s1)" stroke="var(--card)" strokeWidth="2" />
    </svg>
    <p className="text-sm text-soft">Above the middle line {state.teams[first].name} are ahead. A formula from runs, balls and wickets left.</p>
  </>);
}

// ---------- How the runs came: dots, 1s, 2s, 4s, 6s, extras ----------
function RunMix({ m }) {
  const inn = shownInnings(m.state); const list = m.balls.filter((b) => b.innings === inn.number);
  const rows = [
    ['Dots', list.filter((b) => !b.extra && !b.wicket && b.batRuns === 0).length, 'var(--soft)'],
    ['1s', list.filter((b) => b.batRuns === 1).length, '#9fd3ff'], ['2s', list.filter((b) => b.batRuns === 2 || b.batRuns === 3).length, 'var(--s1)'],
    ['4s', list.filter((b) => b.batRuns === 4).length, 'var(--color-neon)'], ['6s', list.filter((b) => b.batRuns === 6).length, 'var(--color-willow)'],
    ['Extras', list.filter((b) => b.extra).length, 'var(--s2)'], ['Wickets', list.filter((b) => b.wicket).length, 'var(--color-ball)'],
  ];
  const top = Math.max(1, ...rows.map((r) => r[1])); const bnd = list.reduce((s, b) => s + (b.batRuns >= 4 ? b.batRuns : 0), 0);
  return (<>
    <p className="text-sm mb-2">{m.state.teams[inn.batting].name}: <strong className="num">{bnd}</strong> of <strong className="num">{inn.runs}</strong> runs in boundaries{inn.runs ? ` (${Math.round((bnd * 100) / inn.runs)}%)` : ''}</p>
    <ul className="space-y-1.5">{rows.map(([k, v, c]) => <li key={k} className="grid grid-cols-[4.2rem_1fr_2rem] items-center gap-2 text-sm">
      <span className="text-soft">{k}</span><span className="h-3.5 rounded-full bg-sunk overflow-hidden"><i className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(v / top) * 100}%`, background: c }} /></span><b className="num text-right">{v}</b></li>)}</ul>
  </>);
}

// Quick numbers for the innings on screen, under the graph.
function Strip({ m }) {
  const inn = shownInnings(m.state); const list = m.balls.filter((b) => b.innings === inn.number); const p = inn.partnerships.at(-1);
  const best = inn.overRuns.length ? Math.max(...inn.overRuns) : 0;
  const rows = [['Fours', list.filter((b) => b.batRuns === 4).length], ['Sixes', list.filter((b) => b.batRuns === 6).length],
    ['Dot balls', list.filter((b) => !b.extra && !b.wicket && b.batRuns === 0).length], ['Partnership', `${p.runs} (${p.balls})`], ['Best over', best]];
  return <dl className="mt-auto pt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">{rows.map(([k, v]) => <div key={k} className="rounded-xl bg-sunk border border-line px-2.5 py-1.5">
    <dt className="text-[10.5px] uppercase tracking-[.12em] text-soft leading-tight">{k}</dt><dd className="font-board text-2xl leading-none num mt-1">{v}</dd></div>)}</dl>;
}

const VIEWS = [{ id: 'worm', label: 'Runs' }, { id: 'win', label: 'Win %' }, { id: 'mix', label: 'Scoring' }];
export function LiveGraphs({ m, className = '' }) {
  const [view, setView] = useState('worm');
  return (
    <Card title="Graphs" className={`flex flex-col ${className}`} action={<Tabs label="Graph" tabs={VIEWS} value={view} onChange={setView} panelId="graph-panel" className="flex gap-0.5" tabClass={(on) => `${segClass(on)} text-sm px-2.5! min-h-9! whitespace-nowrap`} />}>
      <div id="graph-panel" role="tabpanel" aria-labelledby={`graph-panel-tab-${view}`}>
        {!m.balls.length ? <p className="text-soft py-10 text-center">Graphs start with the first ball.</p> : view === 'worm' ? <Worm m={m} /> : view === 'win' ? <WinLine m={m} /> : <RunMix m={m} />}
      </div>
      {m.balls.length > 0 && <Strip m={m} />}
    </Card>);
}

// ---------- Runs per over (Manhattan) for the innings on screen ----------
export function Manhattan({ m }) {
  const { state, balls } = m; const inn = shownInnings(state); const n = state.overs;
  const wk = Array.from({ length: n }, (_, o) => balls.filter((b) => b.innings === inn.number && b.over === o + 1 && b.wicket).length);
  const max = nice(Math.max(...inn.overRuns, 6), 6); const cur = inn.done ? -1 : inn.overRuns.length - 1;
  const [pick, setPick] = useState(null);
  return (
    <Card title="Runs per over" action={<span className="text-xs text-soft flex items-center gap-1.5"><span className="size-2 rounded-full bg-ball" />wicket</span>}>
      <div className="flex items-end gap-[3px] h-32 pt-3" role="img" aria-label={`Runs in each over for ${state.teams[inn.batting].name}: ${inn.overRuns.join(', ')}`} onPointerLeave={() => setPick(null)}>
        {Array.from({ length: n }, (_, o) => { const r = inn.overRuns[o]; const on = o === cur;
          return <div key={o} className="flex-1 h-full flex flex-col justify-end" onPointerEnter={() => setPick(o)} onPointerDown={() => setPick(o)}>
            <div className={`relative rounded-t-md rounded-b-sm transition-[height] duration-700 min-h-1 ${r === undefined ? 'bg-line/40' : on ? 'bg-linear-to-b from-neon to-neon/25 shadow-[0_0_14px_rgba(46,242,164,.45)]' : 'bg-linear-to-b from-[#19c7ff] to-[#19c7ff]/25'} ${pick !== null && pick !== o ? 'opacity-50' : ''}`} style={{ height: `${r === undefined ? 3 : Math.max(4, (r / max) * 100)}%` }}>
              {wk[o] > 0 && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 flex gap-px">{Array.from({ length: wk[o] }, (_, j) => <i key={j} className="size-1.5 rounded-full bg-ball shadow-[0_0_6px_#ff3358]" />)}</span>}
            </div></div>; })}
      </div>
      <div className="flex gap-[3px] text-[10px] text-soft mt-1 num">{Array.from({ length: n }, (_, o) => <span key={o} className="flex-1 text-center">{(o + 1) % 5 === 0 || o === 0 ? o + 1 : ''}</span>)}</div>
      <p className="text-sm text-soft min-h-6 mt-1">{pick === null ? `${state.teams[inn.batting].name}, innings ${inn.number}. Touch a bar.` : inn.overRuns[pick] === undefined ? `Over ${pick + 1}: not bowled yet` : `Over ${pick + 1}: ${inn.overRuns[pick]} runs${wk[pick] ? `, ${wk[pick]} wicket${wk[pick] > 1 ? 's' : ''}` : ''}`}</p>
    </Card>);
}

// ---------- Mini scoreboard: batters at the crease and bowlers of this innings ----------
export function MiniScore({ m }) {
  const { state } = m; const inn = shownInnings(state);
  const bats = inn.batters.map((b, k) => ({ ...b, k })); const bowl = [...inn.bowlers].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs).slice(0, 4);
  const th = 'py-1 px-1 font-semibold text-soft text-right first:text-left text-xs uppercase tracking-wider'; const td = 'py-1.5 px-1 text-right num';
  return (
    <Card title="Scoreboard" action={<strong className="font-board text-2xl leading-none num font-medium">{inn.runs}/{inn.wickets} <span className="text-soft text-lg">({oversText(inn.legalBalls)})</span></strong>}>
      <table className="w-full text-sm"><caption className="sr-only">{state.teams[inn.batting].name} batting</caption>
        <thead><tr className="border-b border-line"><th className={th}>Batter</th><th className={th}>R</th><th className={th}>B</th><th className={th}>4s</th><th className={th}>6s</th><th className={th}>SR</th></tr></thead>
        <tbody>{bats.map((b) => <tr key={b.name} className={`border-b border-line/60 ${b.out ? 'text-soft' : ''}`}>
          <th scope="row" className="py-1.5 px-1 text-left font-medium truncate max-w-32">{b.name}{!b.out && b.k === inn.striker && !inn.done && <span aria-label="on strike" className="text-willow"> *</span>}</th>
          <td className={`${td} font-bold ${b.out ? '' : 'text-ink'}`}>{b.runs}</td><td className={td}>{b.balls}</td><td className={td}>{b.fours}</td><td className={td}>{b.sixes}</td><td className={td}>{b.balls ? Math.round((b.runs * 100) / b.balls) : 0}</td></tr>)}</tbody></table>
      <table className="w-full text-sm mt-3"><caption className="sr-only">{state.teams[inn.bowling].name} bowling</caption>
        <thead><tr className="border-b border-line"><th className={th}>Bowler</th><th className={th}>O</th><th className={th}>R</th><th className={th}>W</th><th className={th}>Econ</th></tr></thead>
        <tbody>{bowl.map((b) => <tr key={b.name} className="border-b border-line/60"><th scope="row" className="py-1.5 px-1 text-left font-medium truncate max-w-32">{b.name}{b.name === inn.bowler && !inn.done && <span className="text-turf"> ●</span>}</th>
          <td className={td}>{oversText(b.balls)}</td><td className={td}>{b.runs}</td><td className={`${td} font-bold`}>{b.wickets}</td><td className={td}>{b.balls ? ((b.runs * 6) / b.balls).toFixed(1) : '0.0'}</td></tr>)}</tbody></table>
    </Card>);
}
