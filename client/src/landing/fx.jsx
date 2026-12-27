// Small animation helpers for the landing page.
import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';

// Sections slide up and fade in once, when they scroll into view.
export const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' }, transition: { duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] },
});

// A card that tilts towards the mouse, with a soft light that follows it.
export function Tilt({ children, className = '', max = 8, glow = 'rgba(46,242,164,.16)', ...rest }) {
  const ref = useRef(null);
  const rx = useMotionValue(0); const ry = useMotionValue(0); const gx = useMotionValue(50); const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 220, damping: 18 }); const sry = useSpring(ry, { stiffness: 220, damping: 18 });
  const light = useMotionTemplate`radial-gradient(360px circle at ${gx}% ${gy}%, ${glow}, transparent 60%)`;
  const move = (e) => {
    const r = ref.current.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width; const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 2 * max); rx.set(-(py - 0.5) * 2 * max); gx.set(px * 100); gy.set(py * 100);
  };
  return (
    <motion.div {...rest} style={{ transformPerspective: 1000 }}>
      <motion.div ref={ref} onMouseMove={move} onMouseLeave={() => { rx.set(0); ry.set(0); }} style={{ rotateX: srx, rotateY: sry }} className={`group relative h-full ${className}`}>
        {children}
        <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition duration-300 group-hover:opacity-100" style={{ background: light }} />
      </motion.div>
    </motion.div>
  );
}

// A floodlight glow that follows the mouse (only on computers with a mouse).
export function CursorLight() {
  const x = useMotionValue(-600); const y = useMotionValue(-600);
  const sx = useSpring(x, { stiffness: 150, damping: 25 }); const sy = useSpring(y, { stiffness: 150, damping: 25 });
  useEffect(() => {
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [x, y]);
  const bg = useMotionTemplate`radial-gradient(520px circle at ${sx}px ${sy}px, rgba(255,236,170,.07), transparent 70%)`;
  return <motion.div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 hidden [@media(pointer:fine)]:block" style={{ background: bg }} />;
}

// The words of a title come in one by one.
export function Words({ text, className = '', delay = 0 }) {
  return text.split(' ').map((w, i) => (
    <motion.span key={`${w}-${i}`} className={`inline-block ${className}`} initial={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: delay + i * 0.08, duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}>
      {w}&nbsp;
    </motion.span>
  ));
}

// A number that counts up when it scrolls into view.
export function CountUp({ to, suffix = '', decimals = 0 }) {
  const ref = useRef(null); const seen = useInView(ref, { once: true }); const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    const c = animate(0, to, { duration: 1.6, ease: [0.2, 0.8, 0.2, 1], onUpdate: setV });
    return () => c.stop();
  }, [seen, to]);
  return <span ref={ref} className="num">{v.toLocaleString('en-IN', { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}{suffix}</span>;
}

// Section heading used across the page.
export function Heading({ kicker, title, children }) {
  return (
    <motion.div {...reveal()} className="mx-auto max-w-3xl text-center">
      <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[.2em] text-neon">{kicker}</p>
      <h2 className="mt-4 font-board text-5xl leading-[.95] font-semibold uppercase sm:text-7xl">{title}</h2>
      {children && <p className="mt-4 text-lg text-white/65">{children}</p>}
    </motion.div>
  );
}
