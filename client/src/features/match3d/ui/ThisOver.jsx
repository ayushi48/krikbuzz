// The balls of the current over: • 1 4 W wd 6
import { oversText } from '@engine/scoring.js';
import { useUi } from '../store.js';

const TONE = { out: 'bg-ball text-white', six: 'bg-willow text-[#1b1300]', four: 'bg-neon text-[#03140d]', extra: 'bg-s1/20 text-s1 ring-1 ring-s1/40', plain: 'bg-sunk text-ink ring-1 ring-line' };

export default function ThisOver() {
  const marks = useUi((u) => u.thisOver); const s = useUi((u) => u.snap);
  const overNo = s ? Math.floor(s.legalBalls / 6) + (s.legalBalls % 6 || !marks.length ? 1 : 0) : 1;
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <div className="flex items-center justify-between text-xs uppercase tracking-wider text-soft"><span>This over{marks.length ? ` · over ${overNo}` : ''}</span>{s && <span className="num">{oversText(s.legalBalls)} ov</span>}</div>
      <div className="mt-2 flex flex-wrap gap-1.5 min-h-9" aria-live="polite">
        {marks.length ? marks.map((m, i) => <span key={i} className={`grid place-items-center min-w-9 h-9 px-1.5 rounded-full font-board text-lg leading-none pt-1 enter ${TONE[m.tone]}`}>{m.m}</span>)
          : <span className="text-sm text-soft self-center">New over coming up</span>}
      </div>
    </div>);
}
