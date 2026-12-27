// The 3D stadium for one Match Centre match. It reuses the site's single 3D stadium (one scene, only the watched match
// renders) and hands the director this match's balls. While watching live, the director asks the store for each
// next ball, so the match moves at the pace of the 3D picture.
import { useEffect, useMemo } from 'react';
import { stopSpeaking } from '../../lib/speech.js';
import { CAMERAS } from '../../features/match3d/constants.js';
import { back10, forward10, goLive, playClips, releaseFeed, setFeed, setSpeech, togglePause, unlockAudio } from '../../features/match3d/director.js';
import { speakCall } from '../../features/match3d/engine/callouts.js';
import '../../features/match3d/match3d.css';
import { badgeTexture } from '../../features/match3d/scene/textures.js';
import StadiumView from '../../features/match3d/StadiumView.jsx';
import { rt, store, useUi } from '../../features/match3d/store.js';
import LoadingScreen from '../../features/match3d/ui/LoadingScreen.jsx';
import { CameraPicker, SettingsMenu } from '../../features/match3d/ui/Controls.jsx';
import { DecisionPopup } from '../../features/match3d/ui/Overlays.jsx';
import PlayerBar from '../../features/match3d/ui/PlayerBar.jsx';
import { TEAMS } from '../data/teams.js';
import { SERIES, SPONSORS, sponsorById } from '../data/world.js';
import { breakNote } from '../engine/matchEngine.js';
import { useCentre } from '../store/centreStore.js';
import BigScreen from './BigScreen.jsx';
import TvOverlay from './TvOverlay.jsx';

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

  // Read aloud beside LIVE: the voice reads every ball's commentary line. Turning it on reads the ball on screen at once.
  const aloud = useUi((u) => u.speech);
  const toggleAloud = () => { setSpeech(!aloud); const seq = store.get().shown?.seq; const b = balls.findLast((x) => x.seq <= seq); if (!aloud && b) speak(b); };

  const screenMode = useUi((u) => (u.clip ? 'highlights' : u.replay ? 'replay' : 'live'));
  const bigMoments = useMemo(() => clips.filter((c) => c.type === 'wicket' || c.type === 'six' || c.type === 'four' || c.type === 'win'), [clips]);
  const replayLastBig = () => { unlockAudio(); const c = bigMoments.at(-1); if (c) playClips([c.i], { titles: [c.title], sponsor: 'skyjet' }); };
  const playAll = () => { unlockAudio(); if (clips.length) playClips(clips.map((c) => c.i), { titles: clips.map((c) => c.title), sponsor: 'skyjet' }); };

  return (
    <section aria-label="3D match view" tabIndex={-1} onKeyDown={onKey} className="outline-none">
      <div className="relative overflow-hidden rounded-2xl lg:rounded-3xl bg-night ring-1 ring-line shadow-2xl">
          <div className="relative h-[44vh] min-h-64 sm:h-[52vh] lg:h-[min(34vw,64vh)]">
            <div className="absolute inset-0 isolate"><StadiumView Screen={BigScreen} ads={LED} logo={sponsorById(series.sponsor)} /></div>
            <DecisionPopup />
            <TvOverlay balls={balls} format={fx.format} colours={[home.primary, away.primary]} potm={potm} status={status} />
            <LoadingScreen />
          </div>
          <PlayerBar settings={<SettingsMenu />} aloud={aloud} onAloud={toggleAloud} onHighlights={playAll} />
      </div>
      {/* The stadium big screen's own controls, and the 3D view settings */}
      <div className="glass mt-3 rounded-2xl p-2.5 flex flex-wrap items-center gap-2">
        <CameraPicker />
        <div role="group" aria-label="Big screen" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={screenMode === 'live'} className={`${screenMode === 'live' ? 'bg-neon text-[#03140d]' : 'bg-sunk border border-line hover:border-turf'} min-h-9 px-3 rounded-xl text-xs sm:text-sm font-bold`} onClick={() => { unlockAudio(); goLive(); }}>● LIVE</button>
          <button type="button" aria-pressed={screenMode === 'replay'} disabled={!bigMoments.length} className={`${screenMode === 'replay' ? 'bg-neon text-[#03140d]' : 'bg-sunk border border-line hover:border-turf'} min-h-9 px-3 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50`} onClick={replayLastBig}>⟲ Replay</button>
          <button type="button" aria-pressed={screenMode === 'highlights'} disabled={!clips.length} className={`${screenMode === 'highlights' ? 'bg-neon text-[#03140d]' : 'bg-sunk border border-line hover:border-turf'} min-h-9 px-3 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50`} onClick={playAll}>★ Highlights</button>
        </div>
      </div>
    </section>);
}
