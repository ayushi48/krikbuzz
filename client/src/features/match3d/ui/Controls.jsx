// Start / Pause, Next ball, speed and match length.
import { FORMATS, SPEEDS } from '../constants.js';
import { nextBall, pause, setOvers, start } from '../director.js';
import { store, useUi } from '../store.js';

const seg = (on) => `min-h-9 px-3 rounded-lg text-sm font-semibold transition ${on ? 'bg-turf text-[#03140d]' : 'text-soft hover:text-ink'}`;

export default function Controls() {
  const running = useUi((u) => u.running); const speed = useUi((u) => u.speed); const overs = useUi((u) => u.overs); const over = useUi((u) => u.over);
  const changeFormat = (id) => {
    if (id === overs) return;
    const started = store.get().lines.length > 0 && !over;
    if (!started || window.confirm('Start a new match with this length? The current match will end.')) setOvers(id);
  };
  return (
    <div className="glass rounded-2xl p-3 space-y-3">
      <div className="flex gap-2">
        {running ? <button type="button" className="btn flex-1" onClick={pause}>Pause</button>
          : <button type="button" className="btn flex-1" onClick={start}>{over ? 'New match' : 'Start'}</button>}
        <button type="button" className="btn-plain flex-1" onClick={nextBall} title="Play one ball (N)">Next ball</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Speed" className="flex rounded-xl bg-sunk p-1 ring-1 ring-line">
          {SPEEDS.map((s) => <button key={s} type="button" aria-pressed={speed === s} className={seg(speed === s)} onClick={() => store.set({ speed: s })}>{s}x</button>)}
        </div>
        <div role="group" aria-label="Match length" className="flex rounded-xl bg-sunk p-1 ring-1 ring-line">
          {FORMATS.map((f) => <button key={f.id} type="button" aria-pressed={overs === f.id} className={seg(overs === f.id)} onClick={() => changeFormat(f.id)}>{f.label}</button>)}
        </div>
      </div>
      <p className="text-[11px] text-soft">Keys: <kbd>Space</kbd> start / pause · <kbd>N</kbd> next ball · <kbd>1</kbd>–<kbd>5</kbd> cameras</p>
    </div>);
}
