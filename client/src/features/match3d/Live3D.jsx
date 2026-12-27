// The 3D view of the live match, shown on the match page under the scoreboard and graphs.
// It plays the very same balls as the ball-by-ball feed (same runs, wickets, fielders and commentary).
import { useEffect, useState } from 'react';
import { stopSpeaking } from '../../lib/speech.js';
import { CAMERAS } from './constants.js';
import { back10, catchUp, forward10, goLive, playHighlights, setSource, togglePause } from './director.js';
import './match3d.css';
import StadiumView from './StadiumView.jsx';
import { store, useUi } from './store.js';
import LoadingScreen from './ui/LoadingScreen.jsx';
import { CameraPicker, SettingsMenu } from './ui/Controls.jsx';
import { DecisionPopup, HighlightTitle, SlowBadge } from './ui/Overlays.jsx';
import PlayerBar from './ui/PlayerBar.jsx';
import ScoreBar from './ui/ScoreBar.jsx';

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

export default function Live3D({ m, lang, onShown, aloud, setAloud }) {
  useEffect(() => { setSource(m.balls, m.state, lang, m.ballMs); }, [m.balls, m.state, lang, m.ballMs]);
  // Tell the page which ball the 3D has on screen, so the scoreboard and feed always match it, also when paused or rewound.
  // If the 3D cannot start on this device, the page shows the live score by itself after 12 s.
  const shown = useUi((u) => u.shown); const loaded = useUi((u) => u.loaded); const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), 12000); return () => clearTimeout(t); }, []);
  // While highlights play in the stadium, the scoreboard and feed keep following the live match.
  const clips = useUi((u) => Boolean(u.clip));
  useEffect(() => { onShown?.(!clips && (loaded || !late) ? shown : null); }, [shown, loaded, late, clips, onShown]);
  useEffect(() => {
    const f = () => { if (!document.hidden) catchUp(); };
    f(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => () => onShown?.(null), [onShown]);
  useEffect(() => {
    const f = (e) => { if (e.detail === 'feed') store.set({ speech: false }); }; // the feed's read-aloud took over
    window.addEventListener('krikbuzz:voice', f);
    return () => { window.removeEventListener('krikbuzz:voice', f); stopSpeaking(); };
  }, []);
  return (
    // The stadium fills the width of the page. The cameras sit on the picture; the settings are behind the gear below it.
    <section aria-label="3D view of the live match" tabIndex={-1} onKeyDown={onKey} className="outline-none px-2 lg:px-0">
      <div className="relative overflow-hidden rounded-2xl lg:rounded-3xl bg-night ring-1 ring-line shadow-2xl">
        <div className="relative h-[46vh] min-h-64 sm:h-[54vh] md:h-[58vh] lg:h-[min(46vw,78vh)]">
          {/* Its own layer, so player names in the scene never cover the controls */}
          <div className="absolute inset-0 isolate"><StadiumView /></div>
          <CameraPicker className="absolute left-2 top-2 sm:left-4 sm:top-4 z-10" /><SlowBadge /><HighlightTitle /><DecisionPopup /><ScoreBar />
          <LoadingScreen />
        </div>
        <PlayerBar settings={<SettingsMenu />} aloud={aloud} onAloud={() => setAloud(!aloud)} onHighlights={playHighlights} />
      </div>
    </section>);
}
