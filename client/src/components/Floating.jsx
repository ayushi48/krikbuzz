// Emoji reactions from everyone watching, floating up the page.
import { useEffect, useRef, useState } from 'react';

export default function Floating({ onReaction }) {
  const [list, setList] = useState([]); const n = useRef(0);
  useEffect(() => onReaction((emoji) => { const id = n.current += 1; setList((l) => [...l.slice(-20), { id, emoji, x: 5 + Math.random() * 85 }]); setTimeout(() => setList((l) => l.filter((r) => r.id !== id)), 2400); }), [onReaction]);
  return <div aria-hidden="true" className="fixed inset-x-0 bottom-20 pointer-events-none z-40">{list.map((r) => <span key={r.id} className="floaty absolute bottom-0 text-3xl" style={{ left: `${r.x}%` }}>{r.emoji}</span>)}</div>;
}
