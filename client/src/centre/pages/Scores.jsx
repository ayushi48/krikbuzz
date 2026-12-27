// Live scores: current matches as Live / Recent / Upcoming, grouped by series, with quick links into each match.
import { Link, useSearchParams } from 'react-router-dom';
import { FormatBadge, LiveDot, TeamBadge } from '../components/Brand.jsx';
import { Chips, KINDS, LineTabs, kindOf } from '../components/Chips.jsx';
import { istLabel } from '../data/fixtures.js';
import { useLive } from '../../landing/useLive.js';
import { useCentre } from '../store/centreStore.js';
import { countdown, matchTitle, scoreRows, seriesOf, statusLine, useAllMatches, venueOf } from '../store/useMatchData.js';

const TABS = [['live', 'Live', 'LIVE'], ['recent', 'Recent', 'COMPLETED'], ['upcoming', 'Upcoming', 'UPCOMING']];
const LINKS = {
  LIVE: [['Live Score', ''], ['Scorecard', 'Scorecard'], ['Commentary', 'Commentary'], ['Squads', 'Squads']],
  COMPLETED: [['Result', ''], ['Scorecard', 'Scorecard'], ['Commentary', 'Commentary'], ['Highlights', 'Highlights']],
  UPCOMING: [['Preview', ''], ['Squads', 'Squads'], ['Match Info', 'Match Info']],
};
export const matchLink = (id, tab) => `/match/${id}${tab ? `?tab=${encodeURIComponent(tab)}` : ''}`;

function MatchRow({ e, status, now }) {
  const fx = e.fx; const v = venueOf(fx);
  return (
    <article aria-label={matchTitle(fx)} className="border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
      <p className="flex flex-wrap items-center gap-2 text-sm text-soft"><FormatBadge format={fx.format} />{fx.label} · {v.city}, {v.name}</p>
      <Link to={matchLink(fx.id)} aria-label={`Open ${matchTitle(fx)}`} className="group mt-3 block max-w-xl space-y-2">
        {scoreRows(e).map((r) => (
          <span key={r.id} className={`flex items-center gap-3 ${status === 'LIVE' && !r.batting ? 'text-soft' : status === 'COMPLETED' && !r.won ? 'text-soft' : ''}`}>
            <TeamBadge id={r.id} size={28} /><span className="font-semibold group-hover:underline">{r.name}</span>
            <span className="ml-auto num font-semibold">{r.score ?? (status === 'LIVE' ? <span className="text-sm font-normal text-soft">Yet to bat</span> : '')}{r.overs && <span className="ml-1.5 text-sm font-normal text-soft">({r.overs})</span>}</span>
          </span>))}
      </Link>
      <p className={`mt-3 flex items-center gap-2 text-sm font-medium ${status === 'LIVE' ? 'text-cherry' : status === 'COMPLETED' ? 'text-turf' : 'text-soft'}`}>
        {status === 'LIVE' && <LiveDot />}{status === 'UPCOMING' ? <>{istLabel(e.startAt)} · starts in <span className="num">{countdown(e.startAt - now)}</span></> : statusLine(e, status)}</p>
      <ul className="mt-2 flex flex-wrap text-sm font-semibold text-s1">
        {LINKS[status].map(([text, tab], i) => <li key={text} className={i ? 'ml-3 border-l border-line pl-3' : ''}><Link to={matchLink(fx.id, tab)} className="inline-block py-1.5 hover:underline">{text}</Link></li>)}
      </ul>
    </article>);
}

// The main match, played by the server: the same score as the live match page (Home).
function MainMatch({ m }) {
  const inn = m.innings.at(-1); const teams = Object.values(m.teams); const s = inn.score;
  const first = m.innings.find((i) => i.number === 1); const chasing = inn.number === 2 && first;
  const need = chasing ? Math.max(0, first.score.runs + 1 - s.runs) : 0; const left = Math.max(0, (m.maxBalls || 120) - s.legalBalls);
  const code = m.teams[inn.batting]?.id;
  const line = m.result?.text || (chasing ? `${code} need ${need} from ${left} balls` : `${code} batting · CRR ${s.legalBalls ? ((s.runs * 6) / s.legalBalls).toFixed(2) : '0.00'}`);
  return (
    <section aria-label="Krikbuzz T20 Live" className="glass overflow-hidden rounded-2xl ring-1 ring-turf/40">
      <h2><a href="/live" className="flex items-center justify-between gap-3 bg-turf/20 px-4 py-3 font-semibold uppercase tracking-wide hover:bg-turf/30 sm:px-5">Krikbuzz T20 Live<span aria-hidden="true" className="text-xl leading-none">›</span></a></h2>
      <div className="px-4 py-4 sm:px-5">
        <p className="flex flex-wrap items-center gap-2 text-sm text-soft"><FormatBadge format="T20" />Main match · {m.venue}</p>
        <a href="/live" aria-label="Open the main live match" className="group mt-3 block max-w-xl space-y-2">
          {teams.map((t) => {
            const i = m.innings.find((x) => x.batting === t.id);
            return (
              <span key={t.id} className={`flex items-center gap-3 ${inn.batting === t.id ? '' : 'text-soft'}`}>
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: t.colour }}>{t.id}</span><span className="font-semibold group-hover:underline">{t.name}</span>
                <span className="ml-auto num font-semibold">{i ? <>{i.score.runs}/{i.score.wickets}<span className="ml-1.5 text-sm font-normal text-soft">({i.score.overs})</span></> : <span className="text-sm font-normal text-soft">Yet to bat</span>}</span>
              </span>);
          })}
        </a>
        <p className="mt-3 flex items-center gap-2 text-sm font-medium text-cherry"><LiveDot />{line}</p>
        <a href="/live" className="mt-2 inline-block py-1.5 text-sm font-semibold text-s1 hover:underline">Watch in the stadium</a>
      </div>
    </section>);
}

export default function Scores() {
  const main = useLive(); const hasMain = main.innings.length > 0;
  const all = useAllMatches(); const now = useCentre((s) => s.now);
  const [params, setParams] = useSearchParams();
  const tab = TABS.find(([id]) => id === params.get('tab')) || TABS[0]; const kind = KINDS.some(([id]) => id === params.get('type')) ? params.get('type') : 'all';
  const go = (patch) => setParams({ tab: tab[0], type: kind, ...patch }, { replace: true });
  const list = all.filter((m) => m.status === tab[2] && (kind === 'all' || kindOf(seriesOf(m.e.fx)) === kind))
    .sort((a, b) => (tab[0] === 'upcoming' ? a.e.startAt - b.e.startAt : b.e.startAt - a.e.startAt));
  const showMain = hasMain && tab[0] === 'live' && (kind === 'all' || kind === 'league');
  const groups = new Map();
  for (const m of list) { const s = seriesOf(m.e.fx); if (!groups.has(s.id)) groups.set(s.id, { s, ms: [] }); groups.get(s.id).ms.push(m); }
  const done = all.filter((m) => m.status === 'COMPLETED').sort((a, b) => b.e.startAt - a.e.startAt).slice(0, 4);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-board text-4xl sm:text-5xl leading-none">Live Cricket Scores</h1>
      <LineTabs label="Current matches" value={tab[0]} onChange={(id) => go({ tab: id })} options={TABS.map(([id, text, st]) => [id, text, all.filter((m) => m.status === st).length + (id === 'live' && hasMain ? 1 : 0)])} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Chips label="Kind of cricket" options={KINDS} value={kind} onChange={(id) => go({ type: id })} />
          {showMain && <MainMatch m={main} />}
          {!groups.size && !showMain && <p className="glass rounded-2xl p-6 text-center text-soft">No {tab[1].toLowerCase()} matches here right now.</p>}
          {[...groups.values()].map(({ s, ms }) => (
            <section key={s.id} aria-label={s.name} className="glass overflow-hidden rounded-2xl">
              <h2><Link to={`/series#${s.id}`} className="flex items-center justify-between gap-3 bg-turf/10 px-4 py-3 font-semibold uppercase tracking-wide hover:bg-turf/20 sm:px-5">{s.name}<span aria-hidden="true" className="text-xl leading-none">›</span></Link></h2>
              {ms.map((m) => <MatchRow key={m.e.fx.id} {...m} now={now} />)}
            </section>))}
        </div>
        <aside className="flex flex-col gap-4">
          <a href="/live" className="jumbo relative block overflow-hidden rounded-2xl p-5 transition hover:-translate-y-0.5">
            <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-ball"><LiveDot />ALWAYS LIVE</span>
            <span className="mt-2 block font-board text-3xl leading-none">Krikbuzz T20 Live</span>
            <span className="mt-1 block text-sm text-white/70">The main match, with predictions, fan chat and the 3D stadium.</span>
          </a>
          {done.length > 0 && <section className="glass overflow-hidden rounded-2xl">
            <h2 className="px-4 pt-4 pb-2 font-board text-2xl leading-none">Highlights</h2>
            <ul>{done.map(({ e }) => <li key={e.fx.id} className="border-t border-line"><Link to={matchLink(e.fx.id, 'Highlights')} className="flex items-center gap-3 px-4 py-3 hover:bg-sunk">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-turf/15 text-turf">▶</span><span className="min-w-0"><span className="block truncate font-semibold">{matchTitle(e.fx)}</span><span className="block truncate text-sm text-soft">{e.state.result.text}</span></span></Link></li>)}</ul>
          </section>}
        </aside>
      </div>
    </div>);
}
