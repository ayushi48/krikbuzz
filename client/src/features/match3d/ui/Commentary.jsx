// Ball-by-ball commentary, newest first.
import { useUi } from '../store.js';

const TONE = { out: 'border-l-ball', six: 'border-l-willow', four: 'border-l-neon', extra: 'border-l-s1', plain: 'border-l-line' };

export default function Commentary() {
  const lines = useUi((u) => u.lines);
  if (!lines.length) return <p className="p-4 text-sm text-soft">Press <b>Start</b> or <b>Next ball</b> and the commentary appears here.</p>;
  return (
    <ol className="divide-y divide-line/60" aria-live="polite">
      {lines.map((l, i) => {
        const [head, ...rest] = l.text.split(', ');
        return (
          <li key={l.id} className={`border-l-4 px-3 py-2.5 text-sm ${TONE[l.tone] || TONE.plain} ${i === 0 ? 'enter bg-sunk/60' : ''}`}>
            <span className="font-semibold num">{head}</span>{rest.length ? `, ${rest.join(', ')}` : ''}
          </li>);
      })}
    </ol>);
}
