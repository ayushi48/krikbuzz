import { useEffect, useRef } from 'react';

export const Card = ({ title, children, className = '', action }) => (
  <section className={`enter glass rounded-2xl p-4 sm:p-5 ${className}`}>
    {(title || action) && <div className="flex items-center justify-between gap-3 mb-3">{title && <h2 className="font-board text-[1.7rem] leading-none font-medium tracking-wide uppercase">{title}</h2>}{action}</div>}
    {children}
  </section>
);
export const Note = ({ children, bad, role }) => <p role={role ?? (bad ? 'alert' : 'status')} className={`text-sm ${bad ? 'text-cherry font-medium' : 'text-soft'}`}>{children}</p>;
export const Skeleton = ({ rows = 4 }) => (
  <div role="status" aria-label="Loading" className="space-y-3">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-12 rounded-xl bg-line/60 animate-pulse motion-reduce:animate-none" />)}</div>
);

// Tabs with the arrow keys, as screen readers expect.
export function Tabs({ label, tabs, value, onChange, className = '', tabClass, panelId = 'panel' }) {
  const refs = useRef({});
  const key = (e) => {
    const i = tabs.findIndex((t) => t.id === value);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); const next = tabs[(to + tabs.length) % tabs.length].id; onChange(next); refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={className} onKeyDown={key}>
      {tabs.map((t) => (
        <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} type="button" role="tab" id={`${panelId}-tab-${t.id}`} aria-controls={panelId}
          aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)} className={tabClass(t.id === value)}>{t.label}</button>
      ))}
    </div>
  );
}
export const segClass = (on) => `min-h-11 px-3 rounded-xl font-semibold transition ${on ? 'tab-on' : 'text-soft hover:bg-sunk hover:text-ink'}`;

export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] max-h-[85vh] rounded-2xl bg-card text-ink p-0">
      {open && <div className="p-5"><div className="flex items-center justify-between mb-4"><h2 className="font-board text-3xl leading-none font-medium tracking-wide uppercase">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="size-11 -mr-2 text-2xl rounded-xl hover:bg-sunk">×</button></div>{children}</div>}
    </dialog>
  );
}
