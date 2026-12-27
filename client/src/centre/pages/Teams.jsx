// Teams: every side, and a page for each one with its squad and matches.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar, TeamBadge } from '../components/Brand.jsx';
import { Chips } from '../components/Chips.jsx';
import MatchCard from '../components/MatchCard.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import { TEAMS, teamList } from '../data/teams.js';
import { VENUES } from '../data/world.js';
import { useCentre } from '../store/centreStore.js';
import { useAllMatches } from '../store/useMatchData.js';

const GROUPS = [['int', 'International', (t) => t.kind === 'International' && t.gender === 'men'], ['women', 'Women', (t) => t.gender === 'women'], ['KPL', 'KPL', (t) => t.league === 'KPL'], ['BBA', 'BBA', (t) => t.league === 'BBA']];

export default function Teams() {
  const [group, setGroup] = useState('int'); const list = teamList().filter(GROUPS.find(([id]) => id === group)[2]);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-board text-4xl sm:text-5xl leading-none">Teams</h1>
      <Chips label="Group of teams" options={GROUPS} value={group} onChange={setGroup} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{list.map((t) => (
        <li key={t.id}><Link to={`/teams/${t.id}`} className="glass flex items-center gap-4 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-turf">
          <TeamBadge id={t.id} size={52} /><span className="min-w-0"><span className="block truncate font-semibold">{t.name}</span><span className="block truncate text-sm text-soft">{VENUES[t.home].city}</span></span></Link></li>))}</ul>
    </div>);
}

export function Team() {
  const { id } = useParams(); const t = TEAMS[id]; const all = useAllMatches(); const now = useCentre((s) => s.now); const [player, setPlayer] = useState(null);
  if (!t) return <p className="glass rounded-2xl p-6">Team not found. <Link to="/teams" className="text-turf underline">See all teams</Link></p>;
  const order = { LIVE: 0, UPCOMING: 1, COMPLETED: 2 };
  const ms = all.filter(({ e }) => e.fx.home === id || e.fx.away === id).sort((a, b) => order[a.status] - order[b.status] || a.e.startAt - b.e.startAt);
  return (
    <div className="flex flex-col gap-5">
      <nav className="text-sm text-soft"><Link to="/teams" className="hover:text-ink">Teams</Link> › {t.name}</nav>
      <header className="jumbo relative flex items-center gap-5 overflow-hidden rounded-3xl p-5 sm:p-7" style={{ '--team': t.primary }}>
        <TeamBadge id={id} size={76} /><div><h1 className="font-board text-4xl sm:text-5xl leading-none">{t.name}</h1><p className="mt-1 text-white/70">Home: {VENUES[t.home].name}, {VENUES[t.home].city}</p></div>
      </header>
      <h2 className="font-board text-3xl leading-none">Matches</h2>
      {ms.length ? <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{ms.map(({ e, status }) => <MatchCard key={e.fx.id} e={e} status={status} now={now} />)}</div> : <p className="text-soft">No matches this week.</p>}
      <h2 className="font-board text-3xl leading-none">Squad</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{t.squad.map((p) => (
        <li key={p.id}><button type="button" onClick={() => setPlayer(p)} className="glass flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:border-turf">
          <Avatar player={p} size={48} /><span className="min-w-0"><span className="block truncate font-semibold">{p.name}</span><span className="block truncate text-sm text-soft">{p.role} · {p.battingStyle}</span></span></button></li>))}</ul>
      <PlayerModal player={player} onClose={() => setPlayer(null)} />
    </div>);
}
