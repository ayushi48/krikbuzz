// The 3D view of the live match, shown on the match page under the scoreboard and graphs.
// It plays the very same balls as the ball-by-ball feed (same runs, wickets, fielders and commentary).
import { lazy, Suspense, useEffect } from 'react';
import { stopSpeaking } from '../../lib/speech.js';
import { CAMERAS } from './constants.js';
import { back10, forward10, goLive, setSource, togglePause } from './director.js';
import './match3d.css';
import { store, useUi } from './store.js';
import LoadingScreen from './ui/LoadingScreen.jsx';
import { CameraBar, Caption, DecisionPopup, SlowBadge, Toggles } from './ui/Overlays.jsx';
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
    <section aria-label="3D view of the live match" tabIndex={-1} onKeyDown={onKey} className="overflow-hidden lg:rounded-3xl ring-1 ring-line bg-night shadow-2xl outline-none">
      <div className="relative h-[56vh] min-h-72 max-h-[520px] sm:h-[60vh] lg:h-[min(68vh,640px)] lg:max-h-none">
        <Suspense fallback={null}><Scene /></Suspense>
        <CameraBar /><Toggles /><SlowBadge /><DecisionPopup /><Caption /><ScoreBar />
        <LoadingScreen />
      </div>
      <PlayerBar />
    </section>);
}
