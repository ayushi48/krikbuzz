// /3d: a full 3D cricket match simulator. It runs in the browser only and never touches the live match.
import { lazy, Suspense, useEffect, useState } from 'react';
import { stopSpeaking } from '../../lib/speech.js';
import { CAMERAS } from './constants.js';
import { newGame, nextBall, pause, start } from './director.js';
import './match3d.css';
import { store, useUi } from './store.js';
import Commentary from './ui/Commentary.jsx';
import Controls from './ui/Controls.jsx';
import LoadingScreen from './ui/LoadingScreen.jsx';
import Lineups from './ui/Lineups.jsx';
import { CameraBar, DecisionPopup, SlowBadge, Toggles } from './ui/Overlays.jsx';
import ScoreBar from './ui/ScoreBar.jsx';
import ThisOver from './ui/ThisOver.jsx';

const Scene = lazy(() => import('./scene/Scene.jsx'));

function useKeys() {
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Space') { e.preventDefault(); (store.get().running ? pause : start)(); }
      else if (e.key === 'n' || e.key === 'N') nextBall();
      else if (e.key >= '1' && e.key <= String(CAMERAS.length)) store.set({ camera: CAMERAS[Number(e.key) - 1].id });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function Match3DPage() {
  const [tab, setTab] = useState('commentary'); const snap = useUi((u) => u.snap);
  useKeys();
  useEffect(() => {
    document.title = '3D Match Simulator · Krikbuzz Live'; document.documentElement.dataset.theme = 'dark';
    if (!store.get().snap) newGame(store.get().overs);
    return () => { pause(); stopSpeaking(); };
  }, []);
  const tabBtn = (id, label) => <button type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
    className={`min-h-10 flex-1 rounded-lg text-sm font-semibold transition ${tab === id ? 'bg-turf text-[#03140d]' : 'text-soft hover:text-ink'}`}>{label}</button>;

  return (
    <div className="min-h-dvh text-ink">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-page/75 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1800px] items-center gap-3 px-3 sm:px-4">
          <a href="/live" className="flex min-h-11 items-center gap-2 shrink-0" aria-label="Back to the live match"><span aria-hidden="true" className="seam relative size-7 rounded-full" />
            <span className="font-board text-[1.4rem] sm:text-[1.7rem] leading-none font-semibold pt-1 tracking-wide whitespace-nowrap">KRIKBUZZ <span className="text-gradient">3D</span></span></a>
          <span className="hidden sm:inline text-sm text-soft truncate">Live Match Simulator{snap ? ` · ${snap.venue}` : ''}</span>
          <a href="/live" className="btn-plain ml-auto inline-flex items-center text-sm">← Live match</a>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1800px] gap-3 p-2 sm:p-3 lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="relative h-[58vh] min-h-80 overflow-hidden rounded-2xl bg-night ring-1 ring-line lg:h-[calc(100dvh-5.25rem)]" aria-label="3D view">
          <Suspense fallback={null}><Scene /></Suspense>
          <CameraBar /><Toggles /><SlowBadge /><DecisionPopup /><ScoreBar />
          <LoadingScreen />
        </section>
        <aside className="flex flex-col gap-3 lg:h-[calc(100dvh-5.25rem)] min-h-0">
          <Controls />
          <ThisOver />
          <div className="glass flex min-h-[50vh] lg:min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
            <div role="tablist" className="m-2 flex gap-1 rounded-xl bg-sunk p-1 ring-1 ring-line">{tabBtn('commentary', 'Commentary')}{tabBtn('lineups', 'Line-ups')}</div>
            <div className="m3d-panel flex-1 overflow-y-auto">{tab === 'commentary' ? <Commentary /> : <Lineups />}</div>
          </div>
        </aside>
      </main>
    </div>);
}
