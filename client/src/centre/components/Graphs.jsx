// Match graphs drawn as SVG: worm (runs by over), Manhattan (runs per over, wickets marked), wagon wheel (where
// every scoring shot went, from the same direction the 3D view uses) and win probability through the match.
import { useMemo, useState } from 'react';
import { winChance } from '../engine/matchEngine.js';

const COLS = ['#38bdf8', '#fb923c', '#a78bfa', '#2ef2a4'];
const box = 'glass rounded-2xl p-3';

function overSeries(balls) {
  const by = new Map();
  for (const b of balls) {
    if (b.superOver) continue;
    if (!by.has(b.innings)) by.set(b.innings, { innings: b.innings, team: b.batting, overs: [] });
    const s = by.get(b.innings); const o = (s.overs[b.over - 1] ||= { runs: 0, wkts: 0 });
    o.runs += b.runs; if (b.wicket) o.wkts += 1;
  }
  return [...by.values()];
}

function Axis({ w, h, maxX, maxY, xLabel }) {
  const ys = [0, 0.25, 0.5, 0.75, 1].map((k) => Math.round(maxY * k));
  return (
    <g className="text-[9px]" fill="currentColor">
      {ys.map((y) => <g key={y}><line x1="28" x2={w} y1={h - 18 - (y / maxY) * (h - 30)} y2={h - 18 - (y / maxY) * (h - 30)} stroke="currentColor" strokeOpacity="0.12" /><text x="24" y={h - 15 - (y / maxY) * (h - 30)} textAnchor="end" opacity="0.6">{y}</text></g>)}
      <text x={w / 2} y={h - 3} textAnchor="middle" opacity="0.6">{xLabel} (1–{maxX})</text>
    </g>);
}

export function Worm({ balls, teams }) {
  const series = overSeries(balls); const w = 520; const h = 220;
  const maxX = Math.max(1, ...series.map((s) => s.overs.length)); let maxY = 10;
  const lines = series.map((s) => { let c = 0; const pts = s.overs.map((o, i) => { c += o?.runs || 0; return [i + 1, c, o?.wkts || 0]; }); maxY = Math.max(maxY, c); return { ...s, pts }; });
  const X = (x) => 28 + (x / maxX) * (w - 36); const Y = (y) => h - 18 - (y / maxY) * (h - 30);
  return (
    <figure className={box}><figcaption className="text-sm font-semibold mb-1">Worm</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full text-soft" role="img" aria-label="Worm chart: runs by over for each innings">
        <Axis w={w} h={h} maxX={maxX} maxY={maxY} xLabel="Overs" />
        {lines.map((l, k) => <g key={l.innings}>
          <polyline fill="none" stroke={COLS[k % 4]} strokeWidth="2.5" points={[[0, 0], ...l.pts].map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} />
          {l.pts.filter((p) => p[2]).map(([x, y]) => <circle key={x} cx={X(x)} cy={Y(y)} r="3.5" fill="#ff3358" stroke="#fff" strokeWidth="1" />)}
        </g>)}
      </svg>
      <Legend items={lines.map((l, k) => [COLS[k % 4], `${teams[l.team]?.code} inns ${l.innings}`])} />
    </figure>);
}

export function Manhattan({ balls, teams }) {
  const series = overSeries(balls); const w = 520; const h = 220;
  const maxX = Math.max(1, ...series.map((s) => s.overs.length)); const maxY = Math.max(8, ...series.flatMap((s) => s.overs.map((o) => o?.runs || 0)));
  const n = series.length || 1; const bw = (w - 36) / maxX;
  return (
    <figure className={box}><figcaption className="text-sm font-semibold mb-1">Manhattan</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full text-soft" role="img" aria-label="Manhattan chart: runs in each over">
        <Axis w={w} h={h} maxX={maxX} maxY={maxY} xLabel="Overs" />
        {series.map((s, k) => s.overs.map((o, i) => {
          if (!o) return null; const bh = (o.runs / maxY) * (h - 30); const x = 28 + i * bw + (k * bw) / n;
          return <g key={`${k}-${i}`}><rect x={x + 0.5} y={h - 18 - bh} width={Math.max(1, bw / n - 1)} height={bh} fill={COLS[k % 4]} rx="1" />
            {o.wkts > 0 && <circle cx={x + bw / n / 2} cy={h - 24 - bh} r="3" fill="#ff3358" />}</g>;
        }))}
      </svg>
      <Legend items={series.map((s, k) => [COLS[k % 4], `${teams[s.team]?.code} inns ${s.innings}`])} />
    </figure>);
}

export function WagonWheel({ balls, teams }) {
  const inns = [...new Set(balls.filter((b) => !b.superOver).map((b) => b.innings))];
  const [pick, setPick] = useState(null); const sel = pick ?? inns.at(-1) ?? 1;
  const shots = balls.filter((b) => b.innings === sel && b.batRuns > 0 && b.dir !== null && b.dir !== undefined);
  const team = balls.find((b) => b.innings === sel)?.batting;
  const R = 100; const cx = 110; const cy = 110;
  const tone = (r) => (r === 6 ? '#a78bfa' : r === 4 ? '#38bdf8' : r >= 2 ? '#ffc83d' : '#94a3c2');
  return (
    <figure className={box}>
      <figcaption className="flex items-center gap-2 text-sm font-semibold mb-1">Wagon wheel
        <span className="ml-auto flex gap-1">{inns.map((i) => <button key={i} type="button" onClick={() => setPick(i)} className={`rounded px-2 py-0.5 text-xs ${i === sel ? 'bg-neon text-[#03140d]' : 'bg-sunk'}`}>Inns {i}</button>)}</span>
      </figcaption>
      <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-[300px]" role="img" aria-label={`Wagon wheel for ${teams[team]?.name || ''}`}>
        <circle cx={cx} cy={cy} r={R} fill="#1f6d32" /><circle cx={cx} cy={cy} r={R * 0.45} fill="none" stroke="#ffffff55" strokeDasharray="3 3" />
        <rect x={cx - 4} y={cy - 18} width="8" height="36" fill="#cdb27b" />
        <text x={cx - R + 8} y={cy + 4} fontSize="8" fill="#ffffffaa">OFF</text><text x={cx + R - 22} y={cy + 4} fontSize="8" fill="#ffffffaa">LEG</text>
        {shots.map((b) => {
          const len = b.batRuns >= 4 ? R : R * (0.3 + 0.18 * b.batRuns); const a = (b.dir * Math.PI) / 180;
          // Seen from behind the bowler: straight (0) is up, off side (minus) is left.
          return <line key={b.seq} x1={cx} y1={cy + 12} x2={cx + Math.sin(a) * len} y2={cy + 12 - Math.cos(a) * len} stroke={tone(b.batRuns)} strokeWidth={b.batRuns >= 4 ? 1.6 : 1} strokeOpacity="0.9" />;
        })}
      </svg>
      <Legend items={[['#94a3c2', '1s'], ['#ffc83d', '2s & 3s'], ['#38bdf8', '4s'], ['#a78bfa', '6s']]} />
    </figure>);
}

export function WinProbability({ states, teams }) {
  const pts = useMemo(() => {
    if (!states?.length) return [];
    const step = Math.max(1, Math.floor(states.length / 160));
    const out = []; for (let i = 0; i < states.length; i += step) out.push(winChance(states[i]));
    out.push(winChance(states.at(-1))); return out;
  }, [states]);
  const first = states?.[0]?.order[0]; const second = states?.[0]?.order[1];
  const w = 520; const h = 180; const X = (i) => 10 + (i / Math.max(1, pts.length - 1)) * (w - 20); const Y = (p) => 10 + ((100 - p) / 100) * (h - 30);
  return (
    <figure className={box}><figcaption className="text-sm font-semibold mb-1">Win probability <span className="text-soft font-normal">· {teams[first]?.code} {pts.at(-1) ?? 50}% · {teams[second]?.code} {100 - (pts.at(-1) ?? 50)}%</span></figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Win probability through the match">
        <line x1="10" x2={w - 10} y1={Y(50)} y2={Y(50)} stroke="currentColor" strokeOpacity="0.2" strokeDasharray="4 4" />
        <polygon fill={teams[first]?.primary || '#38bdf8'} fillOpacity="0.25" points={`${X(0)},${Y(50)} ${pts.map((p, i) => `${X(i)},${Y(p)}`).join(' ')} ${X(pts.length - 1)},${Y(50)}`} />
        <polyline fill="none" stroke={teams[first]?.primary || '#38bdf8'} strokeWidth="2.5" points={pts.map((p, i) => `${X(i)},${Y(p)}`).join(' ')} />
        <text x="12" y="20" fontSize="10" fill="currentColor" opacity="0.7">{teams[first]?.code} 100%</text>
        <text x="12" y={h - 22} fontSize="10" fill="currentColor" opacity="0.7">{teams[second]?.code} 100%</text>
      </svg>
    </figure>);
}

const Legend = ({ items }) => <div className="mt-1 flex flex-wrap gap-3 text-xs text-soft">{items.map(([c, t]) => <span key={t} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: c }} />{t}</span>)}</div>;
