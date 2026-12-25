// The 3D TV for one Match Centre match. It reuses the site's single 3D stadium (one scene, only the watched match
// renders) and hands the director this match's balls. While watching live, the director asks the store for each
// next ball, so the match moves at the pace of the 3D picture.
import { lazy, Suspense, useEffect, useMemo } from 'react';
import { stopSpeaking } from '../../lib/speech.js';
import { CAMERAS } from '../../features/match3d/constants.js';
import { back10, forward10, goLive, playClips, releaseFeed, setFeed, togglePause, unlockAudio } from '../../features/match3d/director.js';
import { speakCall } from '../../features/match3d/engine/callouts.js';
import '../../features/match3d/match3d.css';
import { badgeTexture } from '../../features/match3d/scene/textures.js';
import { rt, store, useUi } from '../../features/match3d/store.js';
import LoadingScreen from '../../features/match3d/ui/LoadingScreen.jsx';
import { CameraBar, DecisionPopup, Toggles } from '../../features/match3d/ui/Overlays.jsx';
import PlayerBar from '../../features/match3d/ui/PlayerBar.jsx';
import { TEAMS } from '../data/teams.js';
import { SERIES, SPONSORS, sponsorById } from '../data/world.js';
import { breakNote } from '../engine/matchEngine.js';
import { useCentre } from '../store/centreStore.js';
import BigScreen from './BigScreen.jsx';
import TvOverlay from './TvOverlay.jsx';

const Scene = lazy(() => import('../../features/match3d/scene/Scene.jsx'));
const LED = SPONSORS.map((s) => ({ name: s.name, bg: s.bg, fg: s.fg }));

// Between overs: an ad on the big screen (3.5 s); at the drinks break: the FitFuel Strategic Timeout (5 s).
function adBreak(ball) {
  if (!ball.endOfOver || ball.endOfInnings) return null;
  if (ball.drinks) return { ms: 5000, sponsor: 'fitfuel', title: 'FitFuel Strategic Timeout' };
  return { ms: 3500, sponsor: SPONSORS[(ball.over * 3 + ball.innings) % SPONSORS.length].id, title: 'Between overs' };
}
// The commentator voice reads the same short lines as the commentary tab.
const speak = (ball) => speakCall({ text: [...(ball.pre || []), ball.commentary.en.replace(/^SO /, 'Super over, ').replace(/^(\d+)\.(\d) /, ''), ...(ball.post || [])].join(' '), big: !!ball.wicket || ball.batRuns >= 4 }, 'en');

function onKey(e) {
  if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'k') { e.preventDefault(); togglePause(); }
  else if (k === 'j' || e.key === 'ArrowLeft') back10();
  else if (k === 'l' || e.key === 'ArrowRight') forward10();
  else if (k === 'g') goLive();
  else if (k >= '1' && k <= String(CAMERAS.length)) store.set({ camera: CAMERAS[Number(k) - 1].id });
}

export default function CentreStage({ e, status, balls, states, potm, clips }) {
  const fx = e.fx; const run = useCentre((s) => s.run); const demoSpeed = useCentre((s) => s.demoSpeed);
  const bowlNext = useCentre((s) => s.bowlNext);
  const series = SERIES[fx.series];
  const home = TEAMS[fx.home]; const away = TEAMS[fx.away];

  // Shirt sponsors (chest badges) and the day / night look.
  useEffect(() => {
    rt.sponsorBadges = Object.fromEntries(Object.values(e.state.teams).map((t) => [t.id, badgeTexture(sponsorById(t.sponsor))]));
    store.set({ night: fx.light !== 'Day', speed: 1, paused: false });
  }, [fx.id, fx.light, e.state.teams]);

  useEffect(() => {
    setFeed({ key: `${fx.id}:${run}`, balls, states, lang: 'en', ballMs: 8000 / demoSpeed, live: status === 'LIVE',
      onNeedBall: () => bowlNext(fx.id), adBreak, note: breakNote, speak });
  }, [fx.id, run, balls, states, status, demoSpeed, bowlNext]);
  useEffect(() => () => { releaseFeed(); stopSpeaking(); rt.sponsorBadges = null; }, []);

  const screenMode = useUi((u) => (u.clip ? 'highlights' : u.replay ? 'replay' : 'live'));
  const bigMoments = useMemo(() => clips.filter((c) => c.type === 'wicket' || c.type === 'six' || c.type === 'four' || c.type === 'win'), [clips]);
  const replayLastBig = () => { unlockAudio(); const c = bigMoments.at(-1); if (c) playClips([c.i], { titles: [c.title], sponsor: 'skyjet' }); };
  const playAll = () => { unlockAudio(); if (clips.length) playClips(clips.map((c) => c.i), { titles: clips.map((c) => c.title), sponsor: 'skyjet' }); };

  return (
    <section aria-label="3D match view" tabIndex={-1} onKeyDown={onKey} className="outline-none">
      <div className="tv-bezel rounded-[20px] sm:rounded-[26px] p-2 sm:p-3 pb-0 sm:pb-0">
        <div className="tv-panel mb-2 rounded-xl px-2.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="panel-label">Camera</span>
          <div className="min-w-0 max-w-full"><CameraBar /></div>
        </div>
        <div className="relative overflow-hidden rounded-md sm:rounded-lg bg-night ring-1 ring-black">
          <div className="relative h-[44vh] min-h-64 sm:h-[52vh] lg:h-[min(34vw,64vh)]">
            <Suspense fallback={null}><Scene Screen={BigScreen} ads={LED} logo={sponsorById(series.sponsor)} /></Suspense>
            <DecisionPopup />
            <TvOverlay balls={balls} format={fx.format} colours={[home.primary, away.primary]} potm={potm} status={status} />
            <LoadingScreen />
            <div aria-hidden="true" className="tv-glass pointer-events-none absolute inset-0" />
          </div>
          <PlayerBar />
        </div>
        <div className="relative flex h-7 sm:h-8 items-center justify-center">
          <span className="font-board text-[13px] sm:text-[15px] tracking-[.35em] text-white/35 pt-0.5">KRIKBUZZ</span>
          <span aria-hidden="true" className="absolute right-5 sm:right-8 size-1.5 rounded-full bg-neon shadow-[0_0_8px_#2ef2a4]" />
        </div>
      </div>
      {/* The stadium big screen's own controls, and the 3D view settings */}
      <div className="tv-panel mt-3 rounded-2xl p-2.5 flex flex-wrap items-center gap-2">
        <span className="panel-label">Big screen</span>
        <div role="group" aria-label="Big screen" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={screenMode === 'live'} className={`shine ${screenMode === 'live' ? 'on' : ''} min-h-9 px-3 rounded-xl text-xs sm:text-sm font-bold`} onClick={() => { unlockAudio(); goLive(); }}>● LIVE</button>
          <button type="button" aria-pressed={screenMode === 'replay'} disabled={!bigMoments.length} className={`shine ${screenMode === 'replay' ? 'on' : ''} min-h-9 px-3 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50`} onClick={replayLastBig}>⟲ Replay</button>
          <button type="button" aria-pressed={screenMode === 'highlights'} disabled={!clips.length} className={`shine ${screenMode === 'highlights' ? 'on' : ''} min-h-9 px-3 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50`} onClick={playAll}>★ Highlights</button>
        </div>
        <span className="hidden sm:block h-6 w-px bg-black/20 mx-1" />
        <div className="min-w-0 max-w-full"><Toggles /></div>
      </div>
    </section>);
}
