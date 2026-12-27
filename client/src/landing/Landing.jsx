// The landing page at "/". The match itself is at "/live".
import { useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { MORE, NAV } from '../lib/nav.js';
import { getToken } from '../lib/api.js';
import ThemeButton from '../components/ThemeButton.jsx';
import { useLive } from './useLive.js';
import { CursorLight } from './fx.jsx';
import Hero from './Hero.jsx';
import { AiGuard, Cta, Features, LifeOfBall, Numbers, Reconnect, Scale, Ticker } from './Sections.jsx';

// Links to the parts of this page, shown in the footer. The top bar has the same links as every other page.
const SECTIONS = [['#how', 'How it works'], ['#reconnect', 'Never miss a ball'], ['#features', 'Features'], ['#ai', 'Trusted AI'], ['#scale', 'Scale']];

// A cricket ball rolls along the top edge as you scroll down the page.
function ScrollPitch() {
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 26 });
  return (
    <div className="relative h-[3px] bg-white/5" aria-hidden="true">
      <motion.div className="absolute inset-y-0 left-0 bg-linear-to-r from-neon to-willow" style={{ width: useTransform(p, (v) => `${v * 100}%`) }} />
      <motion.span className="seam absolute -top-[7px] size-[17px] rounded-full" style={{ left: useTransform(p, (v) => `calc(${v * 100}% - ${v * 17}px)`), rotate: useTransform(p, (v) => v * 2160) }} />
    </div>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-page/60 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
        <a href="/" className="flex items-center gap-2"><span aria-hidden="true" className="seam relative size-8 rounded-full" />
          <span className="whitespace-nowrap font-board text-2xl font-semibold leading-none tracking-wide pt-1 sm:text-3xl">KRIKBUZZ <span className="text-gradient">LIVE</span></span></a>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map(([h, l]) => <a key={h} href={h} className="flex min-h-11 items-center whitespace-nowrap rounded-xl px-3 font-semibold text-white/65 transition hover:bg-white/5 hover:text-white">{l}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeButton className="hidden lg:grid" />
          {!getToken() && <><a href="/live?auth=login" className="flex min-h-11 items-center whitespace-nowrap rounded-xl border border-white/15 px-3 font-semibold text-white/85 transition hover:border-white/40 sm:px-4">Log in</a>
            <a href="/live?auth=signup" className="hidden min-h-11 items-center whitespace-nowrap rounded-xl border border-white/15 px-4 font-semibold text-white/85 transition hover:border-white/40 md:flex">Sign up</a></>}
          <a href="/live" className="btn inline-flex items-center gap-2 whitespace-nowrap px-3 sm:px-[18px]"><span className="live-dot" /> Watch live</a>
          <button type="button" className="grid size-11 place-items-center rounded-xl border border-white/10 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">{open ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-white/5 lg:hidden" aria-label="Main">
            <div className="grid grid-cols-2 gap-1 px-5 py-3">{[...NAV, ...MORE].map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)} className="rounded-xl px-3 py-2.5 text-white/75 hover:bg-white/5">{l}</a>)}<ThemeButton text className="text-white/75" /></div>
          </motion.nav>
        )}
      </AnimatePresence>
      <ScrollPitch />
    </header>
  );
}

export default function Landing() {
  const live = useLive();
  return (
    <MotionConfig reducedMotion="user">
      <div className="landing relative min-h-dvh overflow-x-clip bg-page text-white">
        <a href="/live" className="skip">Skip to the live match</a>
        <CursorLight />
        <Header />
        <main>
          <Hero live={live} />
          <Numbers />
          <Ticker live={live} />
          <LifeOfBall />
          <Reconnect />
          <Features />
          <AiGuard />
          <Scale />
          <Cta live={live} />
        </main>
        <footer className="border-t border-white/10 py-10">
          <nav aria-label="On this page" className="mx-auto mb-6 flex max-w-6xl flex-wrap justify-center gap-x-6 gap-y-2 px-5 text-sm text-white/65 sm:justify-start">
            {SECTIONS.map(([h, l]) => <a key={h} href={h} className="transition hover:text-white">{l}</a>)}
          </nav>
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-white/45 sm:flex-row">
            <p>Krikbuzz Live · The match is made by our own simulator. All teams and players are made up.</p>
            <a href="/live" className="inline-flex items-center gap-1 font-semibold text-neon hover:underline">Open the match <ArrowRight size={14} /></a>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
