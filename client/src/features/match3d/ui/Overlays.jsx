// Camera buttons and toggles (outside the TV, on the page), and what is drawn on the TV screen:
// the big decision popup and the slow-motion badge.
import { useEffect, useState } from 'react';
import { canSpeak } from '../../../lib/speech.js';
import { CAMERAS } from '../constants.js';
import { setMuted, setSpeech, unlockAudio } from '../director.js';
import { rt, store, useUi } from '../store.js';

// Shiny metal buttons with a light sweep across them (see match3d.css), green when switched on.
const chip = (on) => `shine ${on ? 'on' : ''} inline-flex items-center gap-1.5 min-h-9 sm:min-h-10 px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap`;

export function CameraBar() {
  const camera = useUi((u) => u.camera);
  return (
    <div role="group" aria-label="Camera" className="flex flex-wrap gap-2">
      {CAMERAS.map((c) => <button key={c.id} type="button" aria-pressed={camera === c.id} className={chip(camera === c.id)} onClick={() => store.set({ camera: c.id })}>{c.label}</button>)}
    </div>);
}

export function Toggles() {
  const night = useUi((u) => u.night); const muted = useUi((u) => u.muted); const autoReplay = useUi((u) => u.autoReplay); const speech = useUi((u) => u.speech);
  return (
    <div role="group" aria-label="3D view settings" className="flex flex-wrap gap-2 lg:flex-col lg:flex-nowrap lg:[&>button]:w-full lg:[&>button]:justify-start">
      <button type="button" className={chip(false)} onClick={() => store.set({ night: !night })} aria-label={night ? 'Switch to day' : 'Switch to night'}>{night ? '☀ Day' : '☾ Night'}</button>
      <button type="button" aria-pressed={!muted} className={chip(!muted)} onClick={() => { unlockAudio(); setMuted(!muted); }}>{muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <button type="button" aria-pressed={autoReplay} className={chip(autoReplay)} onClick={() => store.set({ autoReplay: !autoReplay })} title="Slow motion and replay angle on sixes and wickets">Replays {autoReplay ? 'on' : 'off'}</button>
      {canSpeak() && <button type="button" aria-pressed={speech} className={chip(speech)} onClick={() => setSpeech(!speech)} title="Speaks the big moments like a TV commentator: boundaries, wickets, milestones, end of each over">🎙 Commentator {speech ? 'on' : 'off'}</button>}
    </div>);
}

const TONE = { out: 'from-ball to-[#8a0f2a]', six: 'from-willow to-[#c77700] text-[#1b1300]', four: 'from-neon to-[#0b7a57] text-[#03140d]', nb: 'from-s1 to-[#1559a8]' };

export function DecisionPopup() {
  const popup = useUi((u) => u.popup); const over = useUi((u) => u.over); const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!popup) { setShown(null); return undefined; }
    setShown(popup);
    if (over && popup.text === 'MATCH OVER') return undefined; // the result stays up
    const long = ['TOSS', 'INNINGS BREAK'].includes(popup.text);
    const id = setTimeout(() => setShown(null), long ? 3800 : 2300);
    return () => clearTimeout(id);
  }, [popup, over]);
  if (!shown) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center px-4">
      <div key={shown.id} className={`pop-in rounded-3xl bg-gradient-to-br px-8 sm:px-12 py-4 sm:py-6 text-center text-white shadow-2xl ring-4 ring-white/20 ${TONE[shown.tone] || TONE.nb}`}>
        <div className="font-board text-6xl sm:text-8xl leading-none pt-2 tracking-wide drop-shadow">{shown.text}</div>
        {shown.sub && <div className="mt-1 text-sm sm:text-lg font-semibold opacity-90 max-w-md">{shown.sub}</div>}
      </div>
    </div>);
}

// "REPLAY · SLOW MOTION" while a big moment plays slowly. Read from the scene a few times a second.
export function SlowBadge() {
  const [on, setOn] = useState(false);
  useEffect(() => { const id = setInterval(() => setOn(rt.slow < 0.8), 120); return () => clearInterval(id); }, []);
  if (!on) return null;
  return <div className="pointer-events-none absolute left-1/2 top-3 sm:top-4 z-10 -translate-x-1/2 rounded-full bg-ball/90 px-3 py-1 text-xs font-semibold tracking-widest text-white animate-pulse">● REPLAY · SLOW MOTION</div>;
}

