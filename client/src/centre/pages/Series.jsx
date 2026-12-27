// Every series: title sponsor, type, format, gender, its matches and (for leagues and groups) the table.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FormatBadge, SponsorLogo } from '../components/Brand.jsx';
import MatchCard from '../components/MatchCard.jsx';
import { SERIES } from '../data/world.js';
import { useCentre } from '../store/centreStore.js';
import { useAllMatches } from '../store/useMatchData.js';
import { PointsTable } from './Points.jsx';

export default function Series() {
  const all = useAllMatches(); const now = useCentre((s) => s.now); const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash]);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-board text-4xl sm:text-5xl leading-none">Series</h1>
      <nav aria-label="Jump to series" className="flex flex-wrap gap-2">
        {Object.values(SERIES).map((s) => <a key={s.id} href={`#${s.id}`} className="glass rounded-full px-3 py-1 text-sm font-semibold hover:text-neon">{s.short}</a>)}
      </nav>
      {Object.values(SERIES).map((s) => {
        const ms = all.filter(({ e }) => e.fx.series === s.id);
        return (
          <section key={s.id} id={s.id} className="flex flex-col gap-3 scroll-mt-32">
            <header className="glass rounded-2xl p-4 flex flex-wrap items-center gap-3">
              <div>
                <h2 className="font-board text-3xl leading-none pt-1">{s.name}</h2>
                <p className="text-sm text-soft flex flex-wrap items-center gap-2"><FormatBadge format={s.format} />{s.type} · {s.kind} · {s.gender === 'women' ? 'Women' : 'Men'} · Season {s.season}</p>
              </div>
              <span className="ml-auto flex items-center gap-2 text-xs text-soft">Title sponsor <SponsorLogo id={s.sponsor} /></span>
            </header>
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{ms.map(({ e, status }) => <MatchCard key={e.fx.id} e={e} status={status} now={now} />)}</div>
            {s.table && <div className="glass rounded-2xl overflow-hidden"><PointsTable series={s} matches={ms} /></div>}
          </section>);
      })}
    </div>);
}
