// Controls of the 3D view: the camera picker, and the settings menu behind the gear in the player bar.
import { useEffect, useRef, useState } from 'react';
import { canSpeak } from '../../../lib/speech.js';
import { CAMERAS } from '../constants.js';
import { setMuted, setSpeech, unlockAudio } from '../director.js';
import { LEVELS, chooseQuality } from '../quality.js';
import { store, useUi } from '../store.js';

const Svg = ({ children, className = 'size-5' }) => <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
const ICONS = {
  night: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />,
  sound: <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>,
  replay: <><path d="M4 12a8 8 0 1 0 2.3-5.6" /><path d="M4 4v4h4" /><path d="M10 9l5 3-5 3z" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.1 14H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1A2 2 0 1 1 7 4.2l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1A2 2 0 1 1 19.8 7l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
};

export function CameraPicker({ className = '' }) {
  const simple = useUi((u) => u.gfx) === 0; const chosen = useUi((u) => u.camera);
  const list = simple ? CAMERAS.filter((c) => ['broadcast', 'top', 'follow'].includes(c.id)) : CAMERAS; const camera = list.some((c) => c.id === chosen) ? chosen : 'broadcast';
  return (
    <div role="group" aria-label="Camera" className={`${className} max-w-[calc(100%-1rem)] flex gap-0.5 overflow-x-auto [scrollbar-width:none] rounded-xl bg-[#070c18]/75 p-1 ring-1 ring-white/10 backdrop-blur-md shadow-lg`}>
      {list.map((c) => <button key={c.id} type="button" aria-pressed={camera === c.id} onClick={() => store.set({ camera: c.id })}
        className={`shrink-0 min-h-9 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-semibold whitespace-nowrap transition ${camera === c.id ? 'bg-neon text-[#03140d]' : 'text-white/75 hover:text-white hover:bg-white/10'}`}>{c.label}</button>)}
    </div>);
}

function Switch({ icon, label, hint, on, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} title={hint} onClick={onChange} className="flex w-full items-center gap-3 min-h-11 px-3 rounded-xl text-left text-sm font-medium text-white/90 hover:bg-white/10 transition">
      <span className={on ? 'text-neon' : 'text-white/50'}><Svg>{ICONS[icon]}</Svg></span>
      <span className="flex-1">{label}</span>
      <span aria-hidden="true" className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? 'bg-neon' : 'bg-white/20'}`}><i className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-4' : ''}`} /></span>
    </button>);
}

export function SettingsMenu() {
  const [open, setOpen] = useState(false); const box = useRef(null); const gear = useRef(null);
  const night = useUi((u) => u.night); const muted = useUi((u) => u.muted); const autoReplay = useUi((u) => u.autoReplay); const speech = useUi((u) => u.speech); const gfxChoice = useUi((u) => u.gfxChoice);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); gear.current?.focus(); } };
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    // Space must press the focused button here, not pause the match (the 3D view's own shortcut).
    <div ref={box} className="relative ml-auto" onKeyDown={(e) => { if (e.key === ' ') e.stopPropagation(); }}>
      <button ref={gear} type="button" aria-label="Settings" title="Settings" aria-expanded={open} aria-controls="tv-settings" onClick={() => setOpen(!open)}
        className={`grid place-items-center min-h-10 min-w-8 sm:min-w-10 rounded-lg transition ${open ? 'bg-white/15 text-white' : 'text-white/85 hover:text-white hover:bg-white/10'}`}>
        <Svg className={`size-5 transition-transform duration-300 ${open ? 'rotate-60' : ''}`}>{ICONS.gear}</Svg>
      </button>
      {open && <div id="tv-settings" role="group" aria-label="3D view settings" className="bar-menu enter absolute bottom-full right-0 z-40 mb-3 w-60 rounded-2xl bg-[#0b1222]/95 p-1.5 ring-1 ring-white/15 shadow-2xl backdrop-blur-xl">
        <Switch icon="night" label="Night match" on={night} onChange={() => store.set({ night: !night })} />
        <Switch icon="sound" label="Stadium sound" on={!muted} onChange={() => { unlockAudio(); setMuted(!muted); }} />
        <Switch icon="replay" label="Replays" hint="Slow motion and replay angle on sixes and wickets" on={autoReplay} onChange={() => store.set({ autoReplay: !autoReplay })} />
        {canSpeak() && <Switch icon="mic" label="Commentator" hint="Speaks the big moments like a TV commentator" on={speech} onChange={() => setSpeech(!speech)} />}
        <label className="mt-1 flex min-h-11 items-center justify-between gap-3 border-t border-white/10 px-3 pt-1 text-sm font-medium text-white/90" title="Auto lowers the graphics by itself on a slow computer">Graphics
          <select value={gfxChoice} onChange={(e) => chooseQuality(e.target.value)} className="min-h-9 rounded-lg bg-white/10 px-2 text-white [&>option]:text-black">{LEVELS.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>
        </label>
      </div>}
    </div>);
}
