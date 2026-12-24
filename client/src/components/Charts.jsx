import { useState } from 'react';
import { Card } from './ui.jsx';

// Phones get a narrower drawing, so the text stays readable instead of shrinking.
const W = typeof window !== 'undefined' && window.innerWidth < 640 ? 350 : 640; const H = 230; const L = 34; const R = 14; const T = 14; const B = 26;
const xOf = (i, n) => L + (i * (W - L - R)) / n;
const yOf = (v, max) => T + (1 - v / max) * (H - T - B);
const niceMax = (v, step) => Math.max(step, Math.ceil((v * 1.05) / step) * step);
const COLOURS = ['var(--s1)', 'var(--s2)'];

function Frame({ ticks, max, overs, label, children, onMove, onLeave, centre = 0 }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full h-auto block touch-pan-y" onPointerMove={onMove} onPointerLeave={onLeave}>
      {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={yOf(t, max)} y2={yOf(t, max)} stroke="var(--line)" /><text x={L - 6} y={yOf(t, max) + 4} textAnchor="end" fontSize="13" fill="var(--soft)">{t}</text></g>)}
      {[1, 5, 10, 15, 20].filter((o) => o <= overs).map((o) => <text key={o} x={xOf(o - centre, overs)} y={H - 6} textAnchor="middle" fontSize="13" fill="var(--soft)">{o}</text>)}
      {children}
    </svg>);
}
const Legend = ({ rows, bar }) => <ul className="flex flex-wrap gap-x-5 gap-y-1 mb-2 text-sm">{rows.map((r, i) => <li key={r} className="flex items-center gap-2"><span aria-hidden="true" className={bar ? 'size-3 rounded-sm' : 'w-5 h-0.5'} style={{ background: COLOURS[i] }} />{r}</li>)}</ul>;
const over = (e, overs) => { const r = e.currentTarget.getBoundingClientRect(); return Math.round(Math.min(overs, Math.max(0, ((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * overs))); };

export default function Charts({ m }) {
  const { state, balls } = m; const n = state.overs;
  const [hover, setHover] = useState(null); const [bar, setBar] = useState(null);
  const inns = state.innings.filter((i) => i.overRuns.length);
  if (!inns.length) return <Card title="Graphs"><p className="text-soft">Graphs start with the first ball.</p></Card>;
  const names = inns.map((i) => state.teams[i.batting].name);

  // Worm: running total ball by ball. x = overs bowled
  const worm = inns.map((i) => [{ x: 0, runs: 0 }, ...balls.filter((b) => b.innings === i.number).map((b) => ({ x: b.score.legalBalls / 6, runs: b.score.runs, out: b.wicket }))]);
  const max = niceMax(Math.max(...inns.map((i) => i.runs)), 40);
  const at = (pts, o) => pts.filter((p) => p.x <= o).at(-1);
  // Win chance always from the side of the team that bats first
  const first = state.innings[0].batting;
  const win = balls.filter((b) => b.winChance).map((b) => ({ x: (b.innings - 1) * n + b.score.legalBalls / 6, pct: b.winChance.team === first ? b.winChance.pct : 100 - b.winChance.pct }));
  const now = win.at(-1); const barMax = niceMax(Math.max(...inns.flatMap((i) => i.overRuns)), 6);
  const other = Object.keys(state.teams).find((t) => t !== first);
  const slot = (W - L - R) / n; const pad = slot < 20 ? 1 : 3; const bw = (slot - pad * 2 - 2) / 2;

  return (
    <div className="space-y-4">
      <Card title="Win chance">
        <p className="mb-2">{state.teams[first].name} <strong className="num">{now.pct}%</strong>, {state.teams[other].name} <strong className="num">{100 - now.pct}%</strong></p>
        <svg viewBox={`0 0 ${W} 170`} role="img" aria-label={`Win chance for ${state.teams[first].name}, now ${now.pct} percent`} className="w-full h-auto block">
          {[0, 50, 100].map((t) => <g key={t}><line x1={L} x2={W - R} y1={12 + (1 - t / 100) * 130} y2={12 + (1 - t / 100) * 130} stroke="var(--line)" /><text x={L - 4} y={16 + (1 - t / 100) * 130} textAnchor="end" fontSize="13" fill="var(--soft)">{t}</text></g>)}
          <line x1={xOf(n, n * 2)} x2={xOf(n, n * 2)} y1="12" y2="142" stroke="var(--soft)" strokeDasharray="3 4" />
          <text x={xOf(n / 2, n * 2)} y="163" textAnchor="middle" fontSize="13" fill="var(--soft)">Innings 1</text><text x={xOf(n * 1.5, n * 2)} y="163" textAnchor="middle" fontSize="13" fill="var(--soft)">Innings 2</text>
          <polyline fill="none" stroke="var(--s1)" strokeWidth="2" strokeLinejoin="round" points={win.map((p) => `${xOf(p.x, n * 2)},${12 + (1 - p.pct / 100) * 130}`).join(' ')} />
          <circle cx={xOf(now.x, n * 2)} cy={12 + (1 - now.pct / 100) * 130} r="5" fill="var(--s1)" stroke="var(--card)" strokeWidth="2" />
        </svg>
        <p className="text-sm text-soft mt-1">The line shows {state.teams[first].name}. It is a formula using runs, balls and wickets left, not an AI guess.</p>
      </Card>

      <Card title="Runs through the innings">
        <Legend rows={names} />
        <Frame max={max} overs={n} ticks={[0, max / 2, max]} label={`Total runs by over. ${inns.map((i, k) => `${names[k]} ${i.runs}`).join(', ')}`} onMove={(e) => setHover(over(e, n))} onLeave={() => setHover(null)}>
          {hover !== null && <line x1={xOf(hover, n)} x2={xOf(hover, n)} y1={T} y2={H - B} stroke="var(--soft)" />}
          {worm.map((pts, k) => <g key={k}><polyline fill="none" stroke={COLOURS[k]} strokeWidth="2" strokeLinejoin="round" points={pts.map((p) => `${xOf(p.x, n)},${yOf(p.runs, max)}`).join(' ')} />
            {pts.filter((p) => p.out).map((p, j) => <circle key={j} cx={xOf(p.x, n)} cy={yOf(p.runs, max)} r="4.5" fill={COLOURS[k]} stroke="var(--card)" strokeWidth="2" />)}</g>)}
        </Frame>
        <p className="text-sm text-soft min-h-6" aria-live="off">{hover === null ? 'Dots are wickets. Touch the graph to compare any over.' : `After ${hover} overs: ${worm.map((p, k) => { const v = p.at(-1).x >= hover || inns[k].done ? at(p, hover) : null; return v ? `${names[k]} ${v.runs}` : null; }).filter(Boolean).join(', ') || 'not bowled yet'}`}</p>
      </Card>

      <Card title="Runs in each over">
        <Legend rows={names} bar />
        <Frame centre={0.5} max={barMax} overs={n} ticks={[0, barMax / 2, barMax]} label="Runs scored in each over, both innings" onLeave={() => setBar(null)}>
          {inns.map((i, k) => i.overRuns.map((r, o) => {
            const x = L + o * slot + pad + k * (bw + 2); const y = yOf(r, barMax); const h = H - B - y; const c = Math.min(4, h, bw / 2);
            return <path key={`${k}-${o}`} fill={COLOURS[k]} opacity={bar === null || bar === o ? 1 : 0.45} d={`M${x},${H - B}v${-(h - c)}q0,${-c} ${c},${-c}h${bw - 2 * c}q${c},0 ${c},${c}v${h - c}z`} />;
          }))}
          {Array.from({ length: n }, (_, o) => <rect key={o} x={L + o * slot} y={T} width={slot} height={H - B - T} fill="transparent" onPointerEnter={() => setBar(o)} onPointerDown={() => setBar(o)} />)}
        </Frame>
        <p className="text-sm text-soft min-h-6">{bar === null ? 'Touch a bar to see the runs.' : `Over ${bar + 1}: ${inns.map((i, k) => (i.overRuns[bar] === undefined ? null : `${names[k]} ${i.overRuns[bar]}`)).filter(Boolean).join(', ') || 'not bowled yet'}`}</p>
        <details className="mt-2"><summary className="min-h-11 flex items-center cursor-pointer font-semibold text-turf">See as a table</summary>
          <table className="w-full text-sm num"><thead><tr className="text-left text-soft"><th className="py-1">Over</th>{names.map((x) => <th key={x}>{x}</th>)}</tr></thead>
            <tbody>{Array.from({ length: Math.max(...inns.map((i) => i.overRuns.length)) }, (_, o) => <tr key={o} className="border-t border-line"><td className="py-1">{o + 1}</td>{inns.map((i) => <td key={i.number}>{i.overRuns[o] ?? ''}</td>)}</tr>)}</tbody></table></details>
      </Card>
    </div>
  );
}
