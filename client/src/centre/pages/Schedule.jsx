// Schedule: matches being played and still to come, day by day, with the time in India and in GMT.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LiveDot } from '../components/Brand.jsx';
import { Chips, KINDS, kindOf } from '../components/Chips.jsx';
import { dayGroup, dayIndex } from '../data/fixtures.js';
import { formatLabel } from '../engine/rules.js';
import { useCentre } from '../store/centreStore.js';
import { countdown, matchTitle, seriesOf, useAllMatches, venueOf } from '../store/useMatchData.js';

const time = (t, timeZone) => new Intl.DateTimeFormat('en-IN', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).format(t).toUpperCase();
const day = (t) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(t);

export default function Schedule() {
  const all = useAllMatches(); const now = useCentre((s) => s.now); const [kind, setKind] = useState('all');
  const days = new Map();
  for (const m of all.filter((x) => x.status !== 'COMPLETED' && (kind === 'all' || kindOf(seriesOf(x.e.fx)) === kind)).sort((a, b) => a.e.startAt - b.e.startAt)) {
    const k = dayIndex(m.e.startAt); if (!days.has(k)) days.set(k, []); days.get(k).push(m);
  }
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-board text-4xl sm:text-5xl leading-none">Cricket Schedule</h1>
      <Chips label="Kind of cricket" options={KINDS} value={kind} onChange={setKind} />
      {!days.size && <p className="glass rounded-2xl p-6 text-center text-soft">No matches coming up here.</p>}
      {[...days].map(([k, ms]) => (
        <section key={k} className="glass overflow-hidden rounded-2xl">
          <h2 className="flex flex-wrap justify-between gap-x-4 bg-turf/10 px-4 py-3 font-semibold sm:px-5">{day(ms[0].e.startAt)}<span className="font-normal text-soft">{['Today', 'Tomorrow', 'Yesterday'].find((d) => d === dayGroup(ms[0].e.startAt, now))}</span></h2>
          <ul>{ms.map(({ e, status }) => { const fx = e.fx; const v = venueOf(fx); const s = seriesOf(fx);
            return (
              <li key={fx.id} className="grid gap-x-6 gap-y-2 border-t border-line px-4 py-4 sm:px-5 md:grid-cols-[1fr_1.4fr_12rem]">
                <Link to={`/series#${s.id}`} className="font-semibold hover:underline">{s.name}</Link>
                <div><Link to={`/match/${fx.id}`} className="font-medium hover:underline">{matchTitle(fx)}, {fx.label}</Link><p className="text-sm text-soft">{formatLabel(fx.format)} · {v.name}, {v.city}</p></div>
                <div className="num">{status === 'LIVE' ? <span className="flex items-center gap-2 font-semibold text-cherry"><LiveDot />Live now</span> : <span className="font-medium">{time(e.startAt, 'Asia/Kolkata')} IST</span>}
                  <p className="text-sm text-soft">{status === 'LIVE' ? `Started ${time(e.startAt, 'Asia/Kolkata')} IST` : `${time(e.startAt, 'UTC')} GMT · in ${countdown(e.startAt - now)}`}</p></div>
              </li>); })}</ul>
        </section>))}
    </div>);
}
