// The Match Centre frame: header with navigation, the live ticker, and a footer with the demo speed and "Restart all matches".
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { HOME, MORE, NAV, goHome } from '../../lib/nav.js';
import { getToken } from '../../lib/api.js';
import { DEMO_SPEEDS, useCentre } from '../store/centreStore.js';
import { scoreRows, useAllMatches } from '../store/useMatchData.js';
import ThemeButton from '../../components/ThemeButton.jsx';
import { LiveDot } from './Brand.jsx';

export function Ticker() {
  const all = useAllMatches().filter((m) => m.status !== 'UPCOMING').sort((a, b) => (a.status === 'LIVE' ? -1 : 1) - (b.status === 'LIVE' ? -1 : 1));
  if (!all.length) return null;
  return (
    <div className="ticker relative overflow-hidden border-y border-line bg-plate text-chalk" aria-label="Live scores ticker">
      <div className="on-dark absolute left-0 inset-y-0 z-10 flex items-center gap-1.5 bg-ball text-white px-3 text-xs font-bold tracking-widest"><LiveDot className="[&>span]:bg-white" />SCORES</div>
      <div className="whitespace-nowrap py-1.5 text-sm">
        <div className="ticker-track">
          {all.map(({ e, status }) => {
            const r = scoreRows(e);
            return (
              <Link key={e.fx.id} to={`/match/${e.fx.id}`} className="inline-flex items-center gap-2 hover:text-neon">
                {status === 'LIVE' ? <span className="text-ball font-bold">●</span> : <span className="text-white/40">FT</span>}
                <b>{r[0].code}</b> <span className="num">{r[0].score ?? '-'}</span> <span className="text-white/40">v</span> <b>{r[1].code}</b> <span className="num">{r[1].score ?? '-'}</span>
                <span className="text-white/50">{e.fx.format}</span>
              </Link>);
          })}
        </div>
      </div>
    </div>);
}

const ALL = [...NAV, ...MORE];

const link = ({ isActive }) => `flex min-h-11 items-center rounded-xl px-3 lg:px-2 xl:px-3 font-semibold whitespace-nowrap transition ${isActive ? 'bg-turf/15 text-turf' : 'text-soft hover:bg-sunk hover:text-ink'}`;
// Home is the live match page, which is loaded as a full page.
const NavItem = ({ to, children, onClick }) => (to === HOME ? <a href={HOME} onClick={goHome} className={link({ isActive: false })}>{children}</a> : <NavLink to={to} onClick={onClick} className={link}>{children}</NavLink>);

export default function Layout() {
  const demoSpeed = useCentre((s) => s.demoSpeed); const setDemoSpeed = useCentre((s) => s.setDemoSpeed); const restartAll = useCentre((s) => s.restartAll);
  const [menu, setMenu] = useState(false); const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname, hash]); // a new page starts at the top
  const restart = () => { if (window.confirm('Restart all 20 matches from the beginning? Scores, stats and points tables start again.')) restartAll(); };
  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main" className="skip">Skip to content</a>
      <header className="sticky top-0 z-40 glass !border-x-0 !border-t-0">
        <div className="mx-auto max-w-[1500px] px-3 sm:px-5 h-14 flex items-center gap-3">
          <a href="/" aria-label="Krikbuzz Live home page" className="flex min-h-11 shrink-0 items-center gap-2"><span aria-hidden="true" className="seam relative size-7 rounded-full" />
            <span className="font-board text-[1.4rem] sm:text-[1.7rem] leading-none font-semibold pt-1 tracking-wide whitespace-nowrap">KRIKBUZZ <span className="text-gradient">LIVE</span></span></a>
          <nav aria-label="Main" className="ml-3 hidden lg:flex">{ALL.map(([to, label]) => <NavItem key={to} to={to}>{label}</NavItem>)}</nav>
          <ThemeButton className="ml-auto hidden lg:grid" />
          {!getToken() && <div className="ml-auto lg:ml-0 flex items-center gap-1.5"><a href="/live?auth=login" className="btn-plain inline-flex shrink-0 items-center whitespace-nowrap px-3">Log in</a><a href="/live?auth=signup" className="btn-plain hidden shrink-0 items-center whitespace-nowrap px-3 md:inline-flex">Sign up</a></div>}
          <a href="/live" className={`btn ${getToken() ? 'ml-auto ' : ''}lg:ml-0 inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3 sm:px-4`}><span className="live-dot" /><span><span className="lg:max-xl:hidden">Watch </span><span className="lg:max-xl:capitalize">live</span></span></a>
          <button type="button" className="btn-plain shrink-0 lg:hidden" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button>
        </div>
        {menu && <nav aria-label="Main" className="lg:hidden grid grid-cols-2 gap-1 border-t border-line px-3 py-3">{ALL.map(([to, label]) => <NavItem key={to} to={to} onClick={() => setMenu(false)}>{label}</NavItem>)}<ThemeButton text className="text-soft" /></nav>}
        <Ticker />
      </header>
      <main id="main" className="flex-1 mx-auto w-full max-w-[1500px] px-3 sm:px-5 py-5">
        <Outlet />
      </main>
      <footer className="border-t border-line py-5 px-3 text-center text-xs text-soft">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-3 text-sm">
          <label className="flex items-center gap-2">Demo speed
            <select value={demoSpeed} onChange={(e) => setDemoSpeed(Number(e.target.value))} className="min-h-10 rounded-lg border border-line bg-card px-2 text-ink">
              {DEMO_SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
            </select>
          </label>
          <button type="button" onClick={restart} className="min-h-10 rounded-lg border border-line px-3 font-semibold hover:border-ball hover:text-ball">↻ Restart all matches</button>
        </div>
        <p>Demo data: every player, stadium, league and sponsor here is made up. Matches are simulated in your browser.</p>
      </footer>
    </div>);
}
