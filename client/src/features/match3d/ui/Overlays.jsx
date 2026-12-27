// What is drawn over the 3D picture: the big decision popup and the slow-motion badge.
import { useEffect, useState } from 'react';
import { ballLabel } from '../director.js';
import { rt, store, useUi } from '../store.js';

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
  return <div className="pointer-events-none absolute left-1/2 top-15 sm:top-18 z-10 -translate-x-1/2 rounded-full bg-ball/90 px-3 py-1 text-xs font-semibold tracking-widest text-white animate-pulse">● REPLAY · SLOW MOTION</div>;
}

// Highlights of the main match: a title card before each clip, then a small label while it plays.
export function HighlightTitle() {
  const clip = useUi((u) => u.clip); const card = useUi((u) => u.bumper);
  if (!clip) return null;
  if (!card) return <div className="pointer-events-none absolute left-1/2 top-15 sm:top-18 z-10 max-w-[calc(100%-1rem)] -translate-x-1/2 truncate rounded-full bg-[#070c18]/85 px-3 py-1 text-xs sm:text-sm font-semibold text-white"><span className="text-willow">★ Highlights {clip.k + 1}/{clip.n}</span> · {clip.title}</div>;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#17305c,#050913_75%)] px-4 text-center text-white">
      <div key={clip.k} className="pop-in">
        <p className="text-xs sm:text-sm font-semibold tracking-[.3em] text-willow">★ HIGHLIGHT {clip.k + 1} OF {clip.n}</p>
        <p className="mt-2 font-board text-4xl sm:text-6xl leading-none">{clip.title}</p>
        <p className="mt-2 text-sm sm:text-base text-white/75 num">{ballLabel(clip.i).replace('Inns', 'Innings').replace('· ', '· Over ')}</p>
      </div>
    </div>);
}
