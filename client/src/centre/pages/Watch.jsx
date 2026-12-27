// The watch page (/match/:id): the 3D stadium, match controls and the side panel.
// Upcoming: countdown, probable XIs and "Start now". Completed: result, Player of the Match, scorecard, highlights.
import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { goLive, setMuted, togglePause, unlockAudio } from '../../features/match3d/director.js';
import { store, useUi } from '../../features/match3d/store.js';
import { AdLabel, FormatBadge, LiveDot, SponsorLogo, TeamBadge } from '../components/Brand.jsx';
import MatchChat from '../components/MatchChat.jsx';
import MatchTabs, { Squads } from '../components/MatchTabs.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import { FIXTURES, istLabel } from '../data/fixtures.js';
import { TEAMS } from '../data/teams.js';
import { buildHighlights } from '../engine/highlights.js';
import { playerOfMatch } from '../engine/stats.js';
import { useCentre } from '../store/centreStore.js';
import { countdown, matchTitle, scoreRows, seriesOf, statusLine, useMatch, venueOf } from '../store/useMatchData.js';

const CentreStage = lazy(() => import('../three/CentreStage.jsx'));
const SPEEDS = [1, 2, 4];

function Controls({ id, status }) {
  const paused = useUi((u) => u.paused); const speed = useUi((u) => u.speed); const muted = useUi((u) => u.muted); const live = useUi((u) => u.live);
  const skipOver = useCentre((s) => s.skipOver); const navigate = useNavigate();
  const b = 'rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-neon disabled:opacity-40';
  return (
    <div className="glass rounded-2xl p-2.5 flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 text-sm"><span className="text-soft">Switch match</span>
        <select value={id} onChange={(ev) => navigate(`/match/${ev.target.value}`)} className="max-w-[60vw] rounded-xl border border-line bg-card px-2 py-2 text-ink">
          {FIXTURES.map((f) => <option key={f.id} value={f.id}>{TEAMS[f.home].code} v {TEAMS[f.away].code} · {f.format} · {f.label}</option>)}
        </select>
      </label>
      <button type="button" className={b} onClick={() => { unlockAudio(); togglePause(); }} disabled={status === 'UPCOMING'}>{paused ? '▶ Resume' : '❚❚ Pause'}</button>
      <div role="group" aria-label="Speed" className="flex rounded-xl border border-line p-0.5">
        {SPEEDS.map((s) => <button key={s} type="button" aria-pressed={speed === s} onClick={() => store.set({ speed: s })} className={`rounded-lg px-2.5 py-1.5 text-sm font-bold ${speed === s ? 'bg-neon text-[#03140d]' : 'text-soft'}`}>{s}x</button>)}
      </div>
      <button type="button" className={b} disabled={status !== 'LIVE'} onClick={() => { skipOver(id); goLive(); }} title="Bowl the rest of this over at once">⏭ Skip to end of over</button>
      <button type="button" className={b} onClick={() => { unlockAudio(); setMuted(!muted); }}>{muted ? '🔇 Unmute' : '🔊 Mute'}</button>
      {!live && status !== 'UPCOMING' && <button type="button" className="rounded-xl bg-ball px-3 py-2 text-sm font-bold text-white" onClick={goLive}>● Go live</button>}
    </div>);
}

function Header({ e, status }) {
  const fx = e.fx; const series = seriesOf(fx); const v = venueOf(fx); const rows = scoreRows(e);
  return (
    <section className="jumbo relative overflow-hidden rounded-3xl p-4 sm:p-5" style={{ '--team': TEAMS[fx.home].primary }}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
        <FormatBadge format={fx.format} /><span className="font-semibold text-white">{series.name}</span><span>· {fx.label}</span>
        <span className="hidden sm:inline">· {v.name}, {v.city}</span>
        <span className="ml-auto flex items-center gap-2">Title sponsor <SponsorLogo id={series.sponsor} size="sm" /></span>
      </div>
      <div className="mt-3 flex items-center gap-3 sm:gap-5">
        {rows.map((r, k) => (
          <div key={r.id} className={`flex items-center gap-2 sm:gap-3 ${k ? 'flex-row-reverse text-right ml-auto' : ''}`}>
            <TeamBadge id={r.id} size={52} />
            <div><div className="font-board text-2xl sm:text-3xl leading-none pt-1">{r.code} {r.batting && <span className="text-neon text-lg">●</span>}</div>
              <div className="font-board text-3xl sm:text-4xl leading-none num">{r.score ?? '—'}{r.overs && <span className="text-base text-white/60"> ({r.overs})</span>}</div></div>
          </div>))}
      </div>
      <p className="mt-2 text-center text-sm">
        {status === 'LIVE' && <span className="inline-flex items-center gap-1.5 font-semibold text-neon"><LiveDot />{statusLine(e, status)}</span>}
        {status === 'COMPLETED' && <span className="font-semibold text-willow">{e.state.result.text}</span>}
        {status === 'UPCOMING' && <span className="text-white/70">{istLabel(e.startAt)}</span>}
      </p>
    </section>);
}

function Upcoming({ e, now, onPlayer }) {
  const startNow = useCentre((s) => s.startNow);
  return (
    <div className="flex flex-col gap-4">
      <div className="glass rounded-2xl p-6 text-center">
        <p className="text-xs font-bold tracking-[.3em] text-soft">MATCH STARTS IN</p>
        <p className="font-board text-6xl sm:text-7xl leading-none mt-2 num">{countdown(e.startAt - now)}</p>
        <p className="mt-1 text-soft">{istLabel(e.startAt)} · {e.fx.weather}</p>
        <button type="button" onClick={() => startNow(e.fx.id)} className="mt-4 rounded-xl bg-neon px-5 py-2.5 font-bold text-[#03140d]">▶ Start Now</button>
      </div>
      <div className="glass rounded-2xl"><h2 className="px-4 pt-3 font-board text-2xl leading-none">Probable XIs</h2><Squads fx={e.fx} onPlayer={onPlayer} label="Probable XI + bench" /></div>
    </div>);
}

export default function Watch() {
  const { id } = useParams(); const m = useMatch(id); const ensureStates = useCentre((s) => s.ensureStates);
  const [player, setPlayer] = useState(null);
  const shownSeq = useUi((u) => (u.live && !u.paused && u.shown ? u.shown.seq : null));
  const e = m?.e; const status = m?.status;
  const states = e ? ensureStates(id) : null;
  // While the 3D view is live, the commentary, scorecard and graphs reveal each ball when the 3D shows its result.
  const visible = useMemo(() => {
    if (!e) return { balls: [], state: null, states: [] };
    if (shownSeq === null || shownSeq >= e.balls.at(-1)?.seq || e.balls.length - e.balls.findIndex((b) => b.seq === shownSeq) > 4) return { balls: e.balls, state: e.state, states };
    const n = e.balls.findIndex((b) => b.seq === shownSeq) + 1;
    return { balls: e.balls.slice(0, n), state: states[n], states: states.slice(0, n + 1) };
  }, [e, e?.balls, shownSeq, states]);
  const clips = useMemo(() => buildHighlights(visible.balls), [visible.balls]);
  const allClips = useMemo(() => buildHighlights(e?.balls || []), [e?.balls]);
  const potm = useMemo(() => (e?.state.result ? playerOfMatch(e.state, e.balls) : null), [e, e?.state.result, e?.balls]);
  if (!m) return <p className="glass rounded-2xl p-6">Match not found. <Link to="/matches" className="text-neon underline">Back to matches</Link></p>;

  return (
    <div className="flex flex-col gap-4">
      <nav className="text-sm text-soft"><Link to="/matches" className="hover:text-ink">Matches</Link> › {matchTitle(e.fx)}</nav>
      <Header e={visible.state && visible.state !== e.state ? { ...e, state: visible.state } : e} status={status} />
      <Controls id={id} status={status} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,30rem)] items-start">
        <div className="min-w-0 max-w-full flex flex-col gap-4">
          {status === 'UPCOMING' && <Upcoming e={e} now={m.now} onPlayer={setPlayer} />}
          {status !== 'UPCOMING' && (
            <Suspense fallback={<div className="bg-night h-[50vh] rounded-3xl grid place-items-center text-white/60">Loading the stadium…</div>}>
              <CentreStage e={e} status={status} balls={e.balls} states={states} potm={potm} clips={allClips} />
            </Suspense>)}
          {status === 'COMPLETED' && (
            <div className="glass rounded-2xl p-4 flex flex-wrap items-center gap-3">
              <span className="text-2xl">🏆</span>
              <div><p className="font-semibold text-willow">{e.state.result.text}</p>{potm && <p className="text-sm">Player of the Match: <button type="button" className="font-semibold underline" onClick={() => setPlayer(TEAMS[potm.team].squad.find((p) => p.id === potm.id))}>{potm.name}</button> · {potm.line}</p>}</div>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-soft">Player of the Match by <SponsorLogo id="orbit" size="sm" /></span>
            </div>)}
          <MatchChat key={id} id={id} title={matchTitle(e.fx)} />
        </div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-32">
          <MatchTabs e={e} status={status} balls={visible.balls} state={visible.state} states={visible.states} clips={clips} potm={potm} onPlayer={setPlayer} />
          <div className="relative rounded-2xl overflow-hidden p-4 text-white bg-gradient-to-r from-[#18a34a] to-[#0b3d1f]">
            <AdLabel /><SponsorLogo id="fitfuel" /><p className="mt-1 font-board text-2xl leading-none">Fuel your game. Every over.</p>
          </div>
        </div>
      </div>
      <PlayerModal player={player} onClose={() => setPlayer(null)} />
    </div>);
}
