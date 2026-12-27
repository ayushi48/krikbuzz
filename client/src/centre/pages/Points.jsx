// Points tables for the leagues and group stages. They update the moment a match finishes.
import { Link } from 'react-router-dom';
import { SponsorLogo, TeamBadge } from '../components/Brand.jsx';
import { TEAMS } from '../data/teams.js';
import { SERIES } from '../data/world.js';
import { pointsTable } from '../engine/points.js';
import { useAllMatches } from '../store/useMatchData.js';

export function PointsTable({ series, matches }) {
  const teamIds = [...new Set(matches.flatMap(({ e }) => [e.fx.home, e.fx.away]))];
  const rows = pointsTable(teamIds, matches.map(({ e }) => ({ state: e.state })));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm num">
        <thead className="bg-sunk text-xs text-soft"><tr><th className="px-3 py-2 text-left">#</th><th className="px-3 text-left">Team</th>{['P', 'W', 'L', 'NR', 'Pts', 'NRR'].map((h) => <th key={h} className={`px-2 ${h === 'Pts' ? 'text-ink' : ''}`}>{h}</th>)}<th className="px-3 text-left">Form</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.id} className={`border-t border-line/60 ${i < 2 ? 'bg-neon/5' : ''}`}>
            <td className="px-3 py-2">{i + 1}</td>
            <td className="px-3"><span className="flex items-center gap-2"><TeamBadge id={r.id} size={24} /><span className="font-semibold">{TEAMS[r.id].name}</span></span></td>
            <td className="text-center">{r.p}</td><td className="text-center">{r.w}</td><td className="text-center">{r.l}</td><td className="text-center">{r.nr}</td>
            <td className="text-center font-bold">{r.pts}</td><td className={`text-center ${r.nrr > 0 ? 'text-neon' : r.nrr < 0 ? 'text-ball' : ''}`}>{r.nrr >= 0 ? '+' : ''}{r.nrr.toFixed(3)}</td>
            <td className="px-3"><span className="flex gap-1">{r.form.map((x, k) => <span key={k} className={`grid size-5 place-items-center rounded text-[10px] font-bold ${x === 'W' ? 'bg-neon text-[#03140d]' : x === 'L' ? 'bg-ball text-white' : 'bg-sunk'}`}>{x}</span>)}</span></td>
          </tr>))}</tbody>
      </table>
      <p className="px-3 py-2 text-xs text-soft">Top 2 (shaded) go through. NRR = runs per over scored minus runs per over conceded.</p>
    </div>);
}

export default function Points() {
  const all = useAllMatches();
  const tables = Object.values(SERIES).filter((s) => s.table);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-board text-4xl sm:text-5xl leading-none">Points Tables</h1>
      <div className="grid gap-5 xl:grid-cols-2">
        {tables.map((s) => {
          const ms = all.filter(({ e }) => e.fx.series === s.id);
          const done = ms.filter((m) => m.status === 'COMPLETED').length; const live = ms.filter((m) => m.status === 'LIVE').length;
          return (
            <section key={s.id} className="glass rounded-2xl overflow-hidden">
              <header className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-line">
                <h2 className="font-board text-2xl leading-none pt-1">{s.name}</h2>
                <span className="text-xs text-soft">{done} played{live ? ` · ${live} live` : ''}</span>
                <span className="ml-auto"><SponsorLogo id={s.sponsor} size="sm" /></span>
              </header>
              <PointsTable series={s} matches={ms} />
              <div className="px-4 pb-3"><Link to={`/series#${s.id}`} className="text-sm text-neon hover:underline">See the series →</Link></div>
            </section>);
        })}
      </div>
    </div>);
}
