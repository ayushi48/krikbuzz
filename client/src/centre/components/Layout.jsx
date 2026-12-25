// The Match Centre frame: header with navigation, demo speed and "Restart all matches", the live ticker, and a footer.
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { DEMO_SPEEDS, useCentre } from '../store/centreStore.js';
import { scoreRows, useAllMatches } from '../store/useMatchData.js';
import { LiveDot, SponsorLogo } from './Brand.jsx';

export function Ticker() {
  const all = useAllMatches().filter((m) => m.status !== 'UPCOMING').sort((a, b) => (a.status === 'LIVE' ? -1 : 1) - (b.status === 'LIVE' ? -1 : 1));
  if (!all.length) return null;
  return (
    <div className="ticker relative overflow-hidden border-y border-line bg-plate text-chalk" aria-label="Live scores ticker">
      <div className="absolute left-0 inset-y-0 z-10 flex items-center gap-1.5 bg-ball px-3 text-xs font-bold tracking-widest"><LiveDot className="[&>span]:bg-white" />SCORES</div>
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

const NAV = [['/matches', 'Matches'], ['/stats', 'Stats Corner'], ['/points', 'Points Table'], ['/series', 'Series']];

export default function Layout() {
  const demoSpeed = useCentre((s) => s.demoSpeed); const setDemoSpeed = useCentre((s) => s.setDemoSpeed); const restartAll = useCentre((s) => s.restartAll);
  const [menu, setMenu] = useState(false);
  const restart = () => { if (window.confirm('Restart all 20 matches from the beginning? Scores, stats and points tables start again.')) restartAll(); };
  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main" className="skip">Skip to content</a>
      <header className="sticky top-0 z-40 glass !border-x-0 !border-t-0">
        <div className="mx-auto max-w-[1500px] px-3 sm:px-5 h-14 flex items-center gap-3">
          <Link to="/matches" className="flex items-center gap-2 font-board text-2xl leading-none pt-1 tracking-wide">
            <span className="grid size-8 place-items-center rounded-lg bg-neon text-[#03140d] text-lg">K</span>
            <span>KRIKBUZZ <span className="text-neon">MATCH CENTRE</span></span>
          </Link>
          <nav aria-label="Match Centre" className="ml-4 hidden lg:flex gap-1">
            {NAV.map(([to, label]) => <NavLink key={to} to={to} className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-neon/15 text-neon' : 'text-soft hover:text-ink'}`}>{label}</NavLink>)}
            <a href="/live" className="rounded-lg px-3 py-1.5 text-sm font-semibold text-soft hover:text-ink">Real live match ↗</a>
          </nav>
          <div className="ml-auto hidden md:flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-soft">Demo speed
              <select value={demoSpeed} onChange={(e) => setDemoSpeed(Number(e.target.value))} className="rounded-lg border border-line bg-card px-2 py-1 text-sm text-ink">
                {DEMO_SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
              </select>
            </label>
            <button type="button" onClick={restart} className="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:border-ball hover:text-ball">↻ Restart All Matches</button>
          </div>
          <button type="button" className="ml-auto md:ml-2 lg:hidden rounded-lg border border-line px-3 py-1.5 text-sm" aria-expanded={menu} onClick={() => setMenu(!menu)}>☰ Menu</button>
        </div>
        {menu && (
          <div className="lg:hidden border-t border-line px-3 py-3 flex flex-col gap-2">
            {NAV.map(([to, label]) => <NavLink key={to} to={to} onClick={() => setMenu(false)} className="rounded-lg px-3 py-2 font-semibold hover:bg-sunk">{label}</NavLink>)}
            <a href="/live" className="rounded-lg px-3 py-2 font-semibold hover:bg-sunk">Real live match ↗</a>
            <div className="flex items-center gap-2 md:hidden">
              <label className="flex items-center gap-1.5 text-sm text-soft">Demo speed
                <select value={demoSpeed} onChange={(e) => setDemoSpeed(Number(e.target.value))} className="rounded-lg border border-line bg-card px-2 py-1 text-ink">
                  {DEMO_SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
                </select>
              </label>
              <button type="button" onClick={restart} className="ml-auto rounded-lg border border-line px-3 py-1.5 text-sm font-semibold">↻ Restart</button>
            </div>
          </div>)}
        <Ticker />
      </header>
      <main id="main" className="flex-1 mx-auto w-full max-w-[1500px] px-3 sm:px-5 py-5">
        <Outlet />
      </main>
      <footer className="border-t border-line py-5 text-center text-xs text-soft">
        <span className="inline-flex items-center gap-2">Powered by <SponsorLogo id="zippay" size="sm" /></span>
        <p className="mt-2">Demo data: every player, stadium, league and sponsor here is made up. Matches are simulated in your browser.</p>
      </footer>
    </div>);
}
