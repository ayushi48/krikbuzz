// A fixture card: logos, codes, live score, LIVE pulse / countdown / result, series, format, IST time, venue,
// title sponsor and a Watch Live / Highlights button.
import { Link } from 'react-router-dom';
import { istLabel } from '../data/fixtures.js';
import { countdown, scoreRows, seriesOf, statusLine, venueOf } from '../store/useMatchData.js';
import { FormatBadge, LiveDot, SponsorLogo, TeamBadge } from './Brand.jsx';

export default function MatchCard({ e, status, now }) {
  const fx = e.fx; const series = seriesOf(fx); const venue = venueOf(fx); const rows = scoreRows(e);
  const line = statusLine(e, status);
  return (
    <article className="group relative glass rounded-2xl p-4 flex flex-col gap-3 hover:-translate-y-0.5 hover:shadow-xl transition">
      <header className="flex items-center gap-2 text-xs text-soft">
        <FormatBadge format={fx.format} />
        <span className="truncate font-semibold text-ink">{series.short}</span>
        <span className="truncate">· {fx.label}</span>
        <span className="ml-auto shrink-0">
          {status === 'LIVE' && <span className="inline-flex items-center gap-1.5 rounded-full bg-ball/15 px-2 py-0.5 font-bold text-ball"><LiveDot />LIVE</span>}
          {status === 'UPCOMING' && <span className="rounded-full bg-s1/15 px-2 py-0.5 font-semibold text-s1 num">{countdown(e.startAt - now)}</span>}
          {status === 'COMPLETED' && <span className="rounded-full bg-sunk px-2 py-0.5 font-semibold">RESULT</span>}
        </span>
      </header>
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.id} className={`flex items-center gap-3 ${status === 'COMPLETED' && !r.won ? 'opacity-60' : ''}`}>
            <TeamBadge id={r.id} size={34} />
            <span className="font-board text-xl leading-none pt-1 w-12">{r.code}</span>
            <span className="truncate text-sm text-soft hidden sm:inline">{r.name}</span>
            <span className="ml-auto font-board text-2xl leading-none pt-1 num">
              {r.score ?? <span className="text-soft text-base">{status === 'UPCOMING' ? '' : 'Yet to bat'}</span>}
              {r.overs && <span className="ml-1 text-sm text-soft">({r.overs})</span>}
            </span>
            {r.batting && <span className="text-neon" title="Batting">●</span>}
          </div>))}
      </div>
      <p className={`min-h-5 text-sm ${status === 'COMPLETED' ? 'text-willow font-semibold' : status === 'LIVE' ? 'text-neon' : 'text-soft'}`}>
        {line || `${istLabel(e.startAt)}`}
      </p>
      <div className="text-xs text-soft flex flex-wrap gap-x-3 gap-y-1">
        <span>🗓 {istLabel(e.startAt)}</span>
        <span className="truncate">📍 {venue.name}, {venue.city}</span>
        <span>{fx.light === 'Day' ? '☀' : fx.light === 'Night' ? '☾' : '◐'} {fx.light}</span>
      </div>
      <footer className="mt-auto flex items-center gap-2 pt-1">
        <SponsorLogo id={series.sponsor} size="sm" />
        <Link to={`/match/${fx.id}`} className={`ml-auto inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold ${status === 'LIVE' ? 'bg-ball text-white' : status === 'COMPLETED' ? 'bg-willow text-[#1b1300]' : 'bg-s1 text-white'}`}>
          {status === 'LIVE' ? '▶ Watch Live' : status === 'COMPLETED' ? '★ Highlights' : 'Match Centre'}
        </Link>
      </footer>
    </article>);
}
