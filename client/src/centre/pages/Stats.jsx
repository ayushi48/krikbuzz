// Stats Corner: a hero banner, a top-3 podium, a sortable table, filters and a shuffle button.
// Every number is worked out live from the ball data of all matches (live ones too).
import { useMemo, useState } from 'react';
import { Avatar, TeamBadge } from '../components/Brand.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import { TEAMS, playerById } from '../data/teams.js';
import { SERIES, SERIES_TYPES } from '../data/world.js';
import { FORMAT_IDS, formatLabel } from '../engine/rules.js';
import { CATEGORIES, computeStats } from '../engine/stats.js';
import { useAllMatches } from '../store/useMatchData.js';

const EMPTY = { series: '', season: '', format: '', type: '', team: '', gender: '' };
const GROUPS = ['Batting', 'Bowling', 'Team', 'Fielding'];
const fmtCell = (row, key) => {
  if (key === 'hs') return row.hsText; if (key === 'bbW') return row.bbi; if (key === 'balls') return row.overs;
  const v = row[key]; return v === null || v === undefined ? '-' : v;
};

export default function Stats() {
  const all = useAllMatches();
  const [draft, setDraft] = useState(EMPTY); const [f, setF] = useState(EMPTY);
  const [cat, setCat] = useState('runs'); const [sort, setSort] = useState(null); const [player, setPlayer] = useState(null);
  const [anim, setAnim] = useState(0);
  const C = CATEGORIES.find((c) => c.id === cat);

  const data = useMemo(() => {
    const ms = all.filter(({ e, status }) => {
      if (status === 'UPCOMING') return false;
      const s = SERIES[e.fx.series];
      return (!f.series || s.id === f.series) && (!f.season || s.season === f.season) && (!f.format || e.fx.format === f.format)
        && (!f.type || s.type === f.type) && (!f.gender || s.gender === f.gender) && (!f.team || e.fx.home === f.team || e.fx.away === f.team);
    }).map(({ e }) => ({ fx: e.fx, state: e.state, balls: e.balls }));
    return computeStats(ms);
  }, [all, f]);

  const rows = useMemo(() => {
    let list = [...(data[C.list] || [])];
    if (f.team) list = list.filter((r) => r.team === f.team);
    if (C.min) list = list.filter(C.min);
    list.sort(C.sort);
    if (sort) { const { key, dir } = sort; list.sort((a, b) => ((a[key] ?? -1e9) > (b[key] ?? -1e9) ? 1 : (a[key] ?? -1e9) < (b[key] ?? -1e9) ? -1 : 0) * dir); }
    return list.slice(0, 50);
  }, [data, C, sort, f.team]);

  const choose = (id) => { setCat(id); setSort(null); setAnim((n) => n + 1); };
  const shuffle = () => { const pool = CATEGORIES.filter((c) => c.id !== cat); choose(pool[Math.floor(Math.random() * pool.length)].id); };
  const seriesName = f.series ? SERIES[f.series].short : f.type || 'All Cricket';
  const season = f.season || '2026-27';
  const top3 = rows.slice(0, 3);
  const sortKey = sort?.key || C.key;
  const sel = (key, label, options) => (
    <label className="flex flex-col gap-1 text-xs"><span className="font-semibold uppercase tracking-wider text-white/60">{label}</span>
      <select value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} className="rounded-lg bg-white/10 px-2 py-1.5 text-sm text-white [&>option]:text-black">
        <option value="">All</option>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select></label>);

  return (
    <div className="flex flex-col gap-5">
      {/* Hero banner with filters */}
      <section className="jumbo relative overflow-hidden rounded-3xl px-5 py-6 sm:px-8">
        <div className="sweep" />
        <p className="text-xs font-bold tracking-[.3em] text-neon">STATS CORNER</p>
        <h1 className="font-board text-4xl sm:text-6xl leading-none mt-1">{C.label} in {seriesName} {season}</h1>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 items-end">
          {sel('series', 'Series', Object.values(SERIES).map((s) => [s.id, s.short]))}
          {sel('season', 'Season', [['2026', '2026'], ['2026-27', '2026-27']])}
          {sel('format', 'Format', FORMAT_IDS.map((x) => [x, formatLabel(x)]))}
          {sel('type', 'Series type', SERIES_TYPES.map((t) => [t, t]))}
          {sel('team', 'Team', Object.values(TEAMS).map((t) => [t.id, t.name]))}
          {sel('gender', 'Gender', [['men', 'Men'], ['women', 'Women']])}
          <button type="button" onClick={() => { setF(draft); setAnim((n) => n + 1); }} className="rounded-xl bg-neon px-4 py-2 font-bold text-[#03140d]">Apply Filters</button>
        </div>
      </section>

      {/* Categories */}
      <div className="flex flex-col gap-2">
        {GROUPS.map((g) => (
          <div key={g} className="flex flex-wrap items-center gap-2">
            <span className="w-20 text-xs font-semibold uppercase tracking-wider text-soft">{g}</span>
            {CATEGORIES.filter((c) => c.group === g).map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => choose(c.id)} className={`rounded-full px-3 py-1 text-sm font-semibold ${cat === c.id ? 'bg-neon text-[#03140d]' : 'glass'}`}>{c.label}</button>)}
          </div>))}
      </div>

      {/* Podium: 1st in the middle and raised */}
      {top3.length > 0 && (
        <section aria-label="Top three" className="grid grid-cols-3 items-end gap-2 sm:gap-4 max-w-3xl mx-auto w-full" key={`${cat}-${anim}`}>
          {[1, 0, 2].map((k) => {
            const r = top3[k]; if (!r) return <div key={k} />;
            const p = C.team ? null : playerById(r.id); const team = r.team;
            const h = k === 0 ? 'pb-10 sm:pb-14' : k === 1 ? 'pb-5 sm:pb-8' : 'pb-3 sm:pb-5';
            return (
              <button key={k} type="button" onClick={() => p && setPlayer(p)} style={{ animationDelay: `${[0.25, 0.1, 0.4][k]}s` }}
                className={`podium-in glass rounded-2xl px-2 pt-4 ${h} flex flex-col items-center text-center ${k === 0 ? 'ring-2 ring-willow' : ''}`}>
                <span className={`font-board text-2xl leading-none ${k === 0 ? 'text-willow' : 'text-soft'}`}>{k + 1}{['st', 'nd', 'rd'][k]}</span>
                {p ? <Avatar player={p} size={k === 0 ? 84 : 64} className="mt-2" /> : <TeamBadge id={team} size={k === 0 ? 84 : 64} className="mt-2" />}
                <span className="mt-2 font-semibold text-sm sm:text-base leading-tight">{p ? p.name : TEAMS[team].name}</span>
                <span className="flex items-center gap-1 text-xs text-soft"><TeamBadge id={team} size={16} />{TEAMS[team].code}</span>
                <span className="mt-1 font-board text-3xl sm:text-4xl leading-none num">{C.stat(r)}</span>
              </button>);
          })}
        </section>)}

      {/* Table */}
      <section className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          {C.team ? (
            <table className="w-full text-sm num">
              <thead className="bg-sunk text-xs text-soft"><tr><th className="px-3 py-2 text-left">No.</th><th className="px-3 text-left">Team</th><th className="px-3 bg-neon/15 text-ink">{C.label}</th><th className="px-3 text-left">Details</th></tr></thead>
              <tbody>{rows.map((r, i) => (
                <tr key={`${r.match}-${r.team}-${i}`} className="border-t border-line/60"><td className="px-3 py-2">{i + 1}</td><td className="px-3"><span className="flex items-center gap-2"><TeamBadge id={r.team} size={22} />{TEAMS[r.team].name}</span></td>
                  <td className="px-3 text-center font-bold bg-neon/10">{C.stat(r)}</td><td className="px-3 text-soft">{r.text || `v ${TEAMS[r.vs]?.code} · ${formatLabel(r.format)} · ${Math.floor(r.balls / 6)}.${r.balls % 6} ov`}</td></tr>))}</tbody>
            </table>
          ) : (
            <table className="w-full text-sm num">
              <thead className="bg-sunk text-xs text-soft">
                <tr><th className="px-3 py-2 text-left">No.</th><th className="px-3 text-left">Player</th><th className="px-3 text-left">Team</th>
                  {(C.cols || [[C.key, C.label], ['mat', 'Mat']]).map(([k, label]) => (
                    <th key={k} className={`px-2 ${sortKey === k ? 'bg-neon/15 text-ink' : ''}`}>
                      <button type="button" onClick={() => setSort({ key: k, dir: sort?.key === k ? -sort.dir : -1 })} className="py-2 font-semibold">{label}{sortKey === k ? (sort?.dir === 1 ? ' ▲' : ' ▼') : ''}</button>
                    </th>))}</tr>
              </thead>
              <tbody>{rows.map((r, i) => {
                const p = playerById(r.id);
                return (
                  <tr key={r.id} className="border-t border-line/60 hover:bg-sunk/60">
                    <td className="px-3 py-1.5">{i + 1}</td>
                    <td className="px-3"><button type="button" onClick={() => setPlayer(p)} className="flex items-center gap-2 font-semibold hover:text-neon text-left"><Avatar player={p} size={28} />{r.name}</button></td>
                    <td className="px-3"><span className="flex items-center gap-1.5"><TeamBadge id={r.team} size={18} />{TEAMS[r.team].code}</span></td>
                    {(C.cols || [[C.key, C.label], ['mat', 'Mat']]).map(([k]) => <td key={k} className={`px-2 text-center ${sortKey === k ? 'bg-neon/10 font-bold' : ''}`}>{fmtCell(r, k)}</td>)}
                  </tr>);
              })}</tbody>
            </table>)}
          {!rows.length && <p className="p-6 text-center text-soft">No numbers yet for these filters.</p>}
        </div>
      </section>

      <button type="button" onClick={shuffle} className="fixed bottom-5 right-5 z-30 rounded-full bg-willow px-5 py-3.5 font-bold text-[#1b1300] shadow-2xl hover:scale-105 transition" aria-label="Shuffle: show a random stat">🔀 Shuffle</button>
      <PlayerModal player={player} onClose={() => setPlayer(null)} />
    </div>);
}
