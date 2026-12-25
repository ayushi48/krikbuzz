// The TV-style score strip along the bottom of the 3D view.
import { oversText } from '@engine/scoring.js';
import { useUi } from '../store.js';

const last = (n = '') => n.split(' ').at(-1);

export default function ScoreBar() {
  const s = useUi((u) => u.snap);
  if (!s) return null;
  const bowlerOvers = s.bowler ? oversText(s.bowler.balls) : '';
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 sm:inset-x-4 sm:bottom-4 flex items-stretch overflow-hidden rounded-xl text-chalk shadow-2xl ring-1 ring-white/10 bg-[#070c18]/90 backdrop-blur-md text-sm sm:text-base">
      <div className="flex items-center gap-2 px-3 sm:px-4 font-board text-xl sm:text-3xl leading-none pt-1" style={{ background: s.bat.colour }}>
        {s.bat.id}<span className="text-white/70 text-base sm:text-xl">v {s.bowl.id}</span>
      </div>
      <div className="flex items-center gap-2 px-3 sm:px-4 border-r border-white/10">
        <span className="font-board text-2xl sm:text-4xl leading-none pt-1 num">{s.runs}-{s.wickets}</span>
        <span className="text-white/70 num">{oversText(s.legalBalls)}<span className="text-white/40">/{s.overs}</span></span>
        {s.freeHit && <span className="ml-1 rounded bg-ball px-1.5 py-0.5 text-[11px] font-semibold tracking-wide animate-pulse">FREE HIT</span>}
      </div>
      <div className="hidden md:flex items-center gap-4 px-4 border-r border-white/10 num whitespace-nowrap">
        {s.batters.map((b) => <span key={b.name} className={b.onStrike ? 'text-white' : 'text-white/60'}>{last(b.name)}{b.onStrike && <span className="text-neon">*</span>} <b>{b.runs}</b><span className="text-white/50">({b.balls})</span></span>)}
      </div>
      {s.bowler && <div className="hidden xl:flex items-center gap-2 px-4 border-r border-white/10 num"><span className="text-willow">{last(s.bowler.name)}</span> {s.bowler.wickets}-{s.bowler.runs} <span className="text-white/50">({bowlerOvers})</span></div>}
      <div className="ml-auto flex items-center px-3 sm:px-4 text-xs sm:text-sm text-white/80 num text-right">
        {s.result ? <span className="text-willow font-semibold">{s.result}</span>
          : s.need !== null ? <span>Need <b className="text-white">{s.need}</b> off {s.left}{s.rrr !== null && <span className="hidden sm:inline text-white/50"> · RRR {s.rrr.toFixed(2)}</span>}</span>
            : <span>CRR <b className="text-white">{s.crr.toFixed(2)}</b></span>}
      </div>
    </div>);
}
