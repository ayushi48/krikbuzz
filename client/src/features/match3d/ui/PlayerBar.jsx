// Video-player controls under the 3D view, like YouTube: a timeline of the whole match (wickets, sixes and fours
// marked), back 10 s, replay the last ball, forward 10 s, speed, and a LIVE button to jump back to the newest ball.
import { useState } from 'react';
import { SPEEDS } from '../constants.js';
import { back10, ballLabel, forward10, goLive, replayLast, scrubTo, togglePause, unlockAudio } from '../director.js';
import { store, useUi } from '../store.js';

const TICK = { out: 'bg-ball', six: 'bg-willow', four: 'bg-neon', innings: 'bg-white' };
const Icon = ({ d, label }) => <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><title>{label}</title>{d}</svg>;
const btn = 'grid place-items-center min-h-10 min-w-10 rounded-lg text-white/85 hover:text-white hover:bg-white/10 transition';

export default function PlayerBar() {
  const live = useUi((u) => u.live); const paused = useUi((u) => u.paused); const cursor = useUi((u) => u.cursor);
  const total = useUi((u) => u.total); const marks = useUi((u) => u.marks); const speed = useUi((u) => u.speed);
  const [hover, setHover] = useState(null);
  const max = Math.max(1, total - 1); const at = Math.min(cursor, max); const pct = live ? 100 : (at / max) * 100;
  const behind = Math.max(0, total - 1 - cursor);
  const act = (f) => () => { unlockAudio(); f(); };
  const onMove = (e) => { const r = e.currentTarget.getBoundingClientRect(); const u = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); setHover({ u, i: Math.round(u * max) }); };

  return (
    <div className="bg-[#070c18] text-white px-2 sm:px-3 pt-2 pb-1.5 select-none">
      {/* Timeline */}
      <div className="relative h-5 group" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 group-hover:h-2 transition-all rounded-full bg-white/15 overflow-hidden">
          <div className="h-full bg-ball" style={{ width: `${pct}%` }} />
        </div>
        {marks.map((mk) => <span key={`${mk.i}-${mk.tone}`} title={mk.label} className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-[3px] rounded-full ${TICK[mk.tone]}`} style={{ left: `${(mk.i / max) * 100}%` }} />)}
        <span className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3.5 rounded-full bg-ball ring-2 ring-white shadow" style={{ left: `${pct}%` }} />
        {hover && <span className="pointer-events-none absolute -top-7 -translate-x-1/2 whitespace-nowrap rounded bg-black/85 px-2 py-0.5 text-xs num" style={{ left: `${hover.u * 100}%` }}>{ballLabel(hover.i)}</span>}
        <input type="range" min={0} max={max} step={1} value={live ? max : at} disabled={!total}
          onChange={(e) => { unlockAudio(); scrubTo(Number(e.target.value)); }}
          aria-label="Match timeline: pick any ball to watch from there" aria-valuetext={live ? 'Live' : ballLabel(at)}
          className="absolute inset-0 w-full opacity-0 cursor-pointer" />
      </div>
      {/* Buttons */}
      <div className="mt-1 flex items-center gap-0.5 sm:gap-1">
        <button type="button" className={btn} onClick={act(togglePause)} aria-label={paused ? 'Play' : 'Pause'} title={paused ? 'Play (k)' : 'Pause (k)'}>
          <Icon label={paused ? 'Play' : 'Pause'} d={paused ? <path d="M7 4v16l13-8z" fill="currentColor" /> : <><rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none" /><rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none" /></>} />
        </button>
        <button type="button" className={btn} onClick={act(back10)} disabled={!total} aria-label="Back 10 seconds" title="Back 10 seconds (4 balls)">
          <span className="relative"><Icon label="Back 10 seconds" d={<><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>} /><span className="absolute inset-0 grid place-items-center text-[8px] font-bold pt-px">10</span></span>
        </button>
        <button type="button" className={btn} onClick={act(replayLast)} disabled={!total} aria-label="Replay the last ball" title="Replay the last ball">
          <Icon label="Replay" d={<><path d="M4 12a8 8 0 1 0 2.3-5.6" /><path d="M4 4v4h4" /><path d="M10 9l5 3-5 3z" fill="currentColor" /></>} />
        </button>
        <button type="button" className={btn} onClick={act(forward10)} disabled={live || !total} aria-label="Forward 10 seconds" title="Forward 10 seconds (4 balls)">
          <span className="relative"><Icon label="Forward 10 seconds" d={<><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>} /><span className="absolute inset-0 grid place-items-center text-[8px] font-bold pt-px">10</span></span>
        </button>
        <div role="group" aria-label="Playback speed" className="ml-1 hidden sm:flex rounded-lg bg-white/10 p-0.5">
          {SPEEDS.map((s) => <button key={s} type="button" aria-pressed={speed === s} title={live ? 'Speed applies when you watch from the past' : `${s}x speed`}
            className={`min-h-8 px-2 rounded-md text-xs font-semibold ${speed === s ? 'bg-white text-black' : 'text-white/70 hover:text-white'}`} onClick={() => store.set({ speed: s })}>{s}x</button>)}
        </div>
        <span className="ml-2 text-xs sm:text-sm text-white/75 num truncate">{total ? ballLabel(Math.min(cursor, total - 1)) : 'Waiting for the first ball'}{!live && behind > 0 && <span className="hidden sm:inline text-white/50"> · {behind} ball{behind === 1 ? '' : 's'} behind live</span>}</span>
        <button type="button" onClick={act(goLive)} aria-pressed={live} title={live ? 'You are watching live' : 'Go back to live'}
          className={`ml-auto flex items-center gap-1.5 min-h-9 px-3 rounded-lg text-xs sm:text-sm font-bold tracking-wide transition ${live ? 'text-white' : 'bg-white/10 text-white/80 hover:bg-ball hover:text-white'}`}>
          <span aria-hidden="true" className={`size-2 rounded-full ${live ? 'bg-ball animate-pulse' : 'bg-white/50'}`} />{live ? 'LIVE' : 'GO LIVE'}
        </button>
      </div>
    </div>);
}
