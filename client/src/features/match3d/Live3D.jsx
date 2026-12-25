// The 3D view of the live match, shown on the match page under the scoreboard and graphs.
// It plays the very same balls as the ball-by-ball feed (same runs, wickets, fielders and commentary).
import { lazy, Suspense, useEffect } from 'react';
import { stopSpeaking } from '../../lib/speech.js';
import { CAMERAS } from './constants.js';
import { back10, forward10, goLive, setSource, togglePause } from './director.js';
import './match3d.css';
import { store, useUi } from './store.js';
import LoadingScreen from './ui/LoadingScreen.jsx';
import { CameraBar, DecisionPopup, SlowBadge, Toggles } from './ui/Overlays.jsx';
import PlayerBar from './ui/PlayerBar.jsx';
import ScoreBar from './ui/ScoreBar.jsx';

const Scene = lazy(() => import('./scene/Scene.jsx'));

// Keyboard like a video player, only while the 3D view has focus: K / space pause, J / L 10 s, 1-5 cameras.
function onKey(e) {
  if (e.target.closest('input[type=text], textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'k') { e.preventDefault(); togglePause(); }
  else if (k === 'j' || e.key === 'ArrowLeft') back10();
  else if (k === 'l' || e.key === 'ArrowRight') forward10();
  else if (k === 'g') goLive();
  else if (k >= '1' && k <= String(CAMERAS.length)) store.set({ camera: CAMERAS[Number(k) - 1].id });
}

export default function Live3D({ m, lang, onShown }) {
  useEffect(() => { setSource(m.balls, m.state, lang, m.ballMs); }, [m.balls, m.state, lang, m.ballMs]);
  // Tell the page which ball the 3D has just shown, so the feed and scoreboard reveal it at the same moment.
  // When the fan rewinds or pauses, the page goes back to showing everything live.
  const shown = useUi((u) => u.shown); const live = useUi((u) => u.live); const paused = useUi((u) => u.paused);
  useEffect(() => { onShown?.(live && !paused ? shown : null); }, [shown, live, paused, onShown]);
  useEffect(() => () => onShown?.(null), [onShown]);
  useEffect(() => {
    const f = (e) => { if (e.detail === 'feed') store.set({ speech: false }); }; // the feed's read-aloud took over
    window.addEventListener('krikbuzz:voice', f);
    return () => { window.removeEventListener('krikbuzz:voice', f); stopSpeaking(); };
  }, []);
  return (
    // Big screens: the TV screen is 65% of the window wide, with the settings panel on its right, centred on the page.
    // Phones and tablets: full width, settings above the TV.
    <section aria-label="3D view of the live match" tabIndex={-1} onKeyDown={onKey}
      className="outline-none px-2 lg:px-0 lg:relative lg:left-1/2 lg:-translate-x-1/2 lg:w-[calc(65vw+15rem)] lg:max-w-[98vw]">
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:items-start">
        {/* The TV: dark bezel, a grey control panel with the camera buttons, the glass screen, brand label, power light, stand */}
        <div className="min-w-0">
          <div className="tv-bezel rounded-[20px] sm:rounded-[28px] p-2 sm:p-3 lg:p-3.5 pb-0 sm:pb-0 lg:pb-0">
            <div className="tv-panel mb-2 sm:mb-3 rounded-xl sm:rounded-2xl px-2.5 py-2 sm:px-3 sm:py-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="panel-label">Camera</span>
              <CameraBar />
            </div>
            <div className="relative overflow-hidden rounded-md sm:rounded-lg bg-night ring-1 ring-black">
              <div className="relative h-[46vh] min-h-64 sm:h-[54vh] md:h-[58vh] lg:h-[min(36.5vw,68vh)]">
                <Suspense fallback={null}><Scene /></Suspense>
                <SlowBadge /><DecisionPopup /><ScoreBar />
                <LoadingScreen />
                <div aria-hidden="true" className="tv-glass pointer-events-none absolute inset-0" />
              </div>
              <PlayerBar />
            </div>
            <div className="relative flex h-7 sm:h-9 items-center justify-center">
              <span className="font-board text-[13px] sm:text-[15px] tracking-[.35em] text-white/35 pt-0.5">KRIKBUZZ</span>
              <span aria-hidden="true" className="absolute right-5 sm:right-8 size-1.5 rounded-full bg-neon shadow-[0_0_8px_#2ef2a4]" />
            </div>
          </div>
          <div aria-hidden="true" className="hidden sm:flex flex-col items-center">
            <div className="tv-neck h-5 lg:h-7 w-32 lg:w-44" />
            <div className="tv-base h-2.5 lg:h-3 w-64 lg:w-96 rounded-full" />
          </div>
        </div>
        {/* Settings: on the right of the TV on big screens, above it on phones */}
        <aside aria-label="TV settings" className="tv-panel order-first lg:order-none rounded-2xl p-2.5 sm:p-3 lg:sticky lg:top-20 flex flex-wrap items-center gap-x-3 gap-y-2 lg:block">
          <span className="panel-label lg:block lg:mb-2.5">Settings</span>
          <Toggles />
        </aside>
      </div>
    </section>);
}
