// The sections below the first screen. Every claim here is something the app really does.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, BellRing, CheckCircle2, Cpu, Database, Languages, LineChart, MessagesSquare, Mic, Radio, RefreshCw, Send, Server, ShieldCheck, Smartphone, Trophy, WifiOff, XCircle, Zap } from 'lucide-react';
import { CountUp, Heading, Tilt, reveal } from './fx.jsx';

// An accent colour used as text: darker on the light theme, so it stays readable.
const tint = (c) => `color-mix(in srgb, ${c} var(--tint), #06182c)`;

// ---------- Numbers (from the load test in the README) ----------
export function Numbers() {
  const items = [
    { v: <CountUp to={38} suffix=" ms" />, k: 'Slowest delivery with 1,000 fans connected' },
    { v: <CountUp to={0} />, k: 'Balls missed or out of order in that test' },
    { v: <CountUp to={3} suffix=" s" />, k: 'At most between two balls, all day, every day' },
    { v: <CountUp to={3} />, k: 'Commentary languages for every ball' },
  ];
  return (
    <section id="numbers" className="relative border-y border-white/10 bg-white/[.02] py-14">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-5 lg:grid-cols-4">
        {items.map((s, i) => (
          <motion.div key={s.k} {...reveal(i * 0.08)} className="text-center">
            <p className="font-board text-6xl font-semibold leading-none text-gradient sm:text-7xl">{s.v}</p>
            <p className="mx-auto mt-2 max-w-[14rem] text-sm text-white/60">{s.k}</p>
          </motion.div>
        ))}
      </div>
      <p className="mt-8 text-center text-xs text-white/35">Load test: two servers joined by Redis, on one 2-core machine. Run it yourself: <code>npm run load</code></p>
    </section>
  );
}

// ---------- Live commentary ticker ----------
export function Ticker({ live }) {
  const lines = live.balls.length
    ? live.balls.map((b) => `${b.overText} · ${b.commentary?.en || ''}`)
    : ['Every ball saved, then sent', 'Missed balls replayed in order', 'Numbers counted by code, never by the AI', 'English · हिन्दी · Hinglish'];
  const row = [...lines, ...lines];
  return (
    <div className="relative overflow-hidden border-b border-white/10 bg-linear-to-r from-neon/10 via-transparent to-willow/10 py-4" aria-label="Latest commentary">
      <div className="marquee gap-10 whitespace-nowrap font-board text-2xl uppercase tracking-wide text-white/80">
        {row.map((l, i) => <span key={i} className="flex items-center gap-10"><span className="seam relative inline-block size-4 rounded-full" />{l}</span>)}
      </div>
    </div>
  );
}

// ---------- The life of a ball: scrolling moves the ball through four steps ----------
const STEPS = [
  { icon: Cpu, t: 'Bowled', d: 'The match runner decides what happens. scoring.js works out the new score. The very same file runs in your browser.', tag: 'simulator.js + scoring.js', c: '#38bdf8' },
  { icon: Database, t: 'Saved first', d: 'The ball is written to MongoDB with the next sequence number, before anyone sees it. So a replay can never have a hole.', tag: 'MongoDB · unique seq', c: '#2ef2a4' },
  { icon: Send, t: 'Announced', d: 'Only then does it go out over WebSocket, and through Redis to every other server.', tag: 'ws + Redis pub/sub', c: '#ffc83d' },
  { icon: Smartphone, t: 'On every screen', d: 'Every fan gets it in well under a second. Commentary, predictions and alerts follow in the background, so nothing can slow the next ball.', tag: 'under 1 s, in order', c: '#ff5c7a' },
];
export function LifeOfBall() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const left = useTransform(p, (v) => `${v * 100}%`); const spin = useTransform(p, (v) => v * 1440);
  const [step, setStep] = useState(0);
  useMotionValueEvent(p, 'change', (v) => setStep(Math.min(3, Math.round(v * 3))));
  const s = STEPS[step];
  return (
    <section id="how" ref={ref} className="relative h-[280vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="grid-bg absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-5xl px-5">
          <Heading kicker="How it works" title={<>The life of <span className="text-gradient">a ball</span></>}>Keep scrolling. This is the trip every ball takes, every 3 seconds or faster.</Heading>
          <div className="relative mx-10 mt-16 h-2 rounded-full bg-white/10 sm:mx-16">
            <motion.div className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-s1 via-neon to-ball" style={{ width: left }} />
            {STEPS.map((x, i) => (
              <span key={x.t} className="absolute top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border transition-all duration-500 sm:size-14"
                style={{ left: `${(i / 3) * 100}%`, background: i <= step ? x.c : 'var(--card)', borderColor: i <= step ? x.c : 'var(--line)', boxShadow: i <= step ? `0 0 30px ${x.c}88` : 'none', color: i <= step ? '#050913' : 'var(--soft)' }}>
                <x.icon size={22} />
              </span>))}
            <motion.span aria-hidden="true" className="seam absolute -top-9 size-7 -translate-x-1/2 rounded-full" style={{ left, rotate: spin }} />
            {STEPS.map((x, i) => <span key={x.t} className={`absolute top-10 w-24 -translate-x-1/2 text-center text-[11px] font-semibold uppercase leading-tight tracking-[.12em] transition sm:w-36 sm:text-sm ${i === step ? 'text-white' : 'text-white/35'}`} style={{ left: `${(i / 3) * 100}%` }}>{x.t}</span>)}
          </div>
          <div className="mx-auto mt-24 min-h-44 max-w-2xl">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -20, filter: 'blur(6px)' }} transition={{ duration: 0.35 }}
                className="glass rounded-3xl p-6 text-center" style={{ borderColor: `${s.c}55` }}>
                <p className="font-board text-sm uppercase tracking-[.3em]" style={{ color: tint(s.c) }}>Step 0{step + 1}</p>
                <h3 className="mt-1 font-board text-4xl uppercase">{s.t}</h3>
                <p className="mt-2 text-white/70">{s.d}</p>
                <code className="mt-3 inline-block rounded-full bg-white/5 px-3 py-1 text-xs text-white/60 ring-1 ring-white/10">{s.tag}</code>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------- Lose the network, miss nothing ----------
const N = 12; const FIRST = 55;
// One frame of the little film: how many balls the server and the phone have, and what the network is doing.
function frame(s) {
  if (s <= 4) return { server: s + 1, phone: s + 1, net: 'online' };
  if (s <= 10) return { server: s + 1, phone: 5, net: 'offline' };
  if (s === 11) return { server: 12, phone: 5, net: 'back' };
  if (s <= 17) return { server: 12, phone: s - 6, net: 'replay' };
  return { server: 12, phone: 12, net: 'live' };
}
export function Reconnect() {
  const ref = useRef(null); const seen = useInView(ref, { margin: '-100px' }); const [s, setS] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    const t = setTimeout(() => setS((x) => (x >= 23 ? 0 : x + 1)), s >= 12 && s <= 17 ? 260 : s === 11 ? 1100 : 650);
    return () => clearTimeout(t);
  }, [s, seen]);
  const f = frame(s);
  const msg = { online: ['Connected', 'Balls arrive live, one by one.', 'text-neon'], offline: ['Network lost', 'The match goes on. The server keeps saving every ball.', 'text-[#ff8aa0]'],
    back: [`Back online · since=${FIRST + 4}`, 'The phone tells the server the last ball it has.', 'text-willow'], replay: ['Replaying missed balls', 'Oldest first. A live ball never jumps the queue.', 'text-willow'],
    live: ['Caught up', '6 missed balls replayed, in order. Live again.', 'text-neon'] }[f.net];
  const tile = (i, have, replayed) => (
    <span key={i} className={`grid h-10 place-items-center rounded-lg text-xs font-semibold num transition-all duration-300 sm:h-11 ${!have ? 'border border-dashed border-white/15 text-white/20'
      : replayed ? 'bg-willow text-[#241a00] shadow-[0_0_16px_rgba(255,200,61,.5)]' : 'bg-neon/90 text-[#03140d]'}`}>{FIRST + i}</span>);
  return (
    <section id="reconnect" className="relative py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2">
        <motion.div {...reveal()}>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-willow">Bad network? No problem</p>
          <h2 className="mt-3 font-board text-5xl uppercase leading-[.95] sm:text-7xl">Lose the signal.<br /><span className="text-gradient">Miss nothing.</span></h2>
          <p className="mt-5 text-lg text-white/65">Every ball has a sequence number. When your phone comes back, it says "I have up to 59", and gets 60, 61, 62... in order, before any new live ball. If there is a gap, it simply asks again.</p>
          <ul className="mt-6 space-y-2 text-white/75">
            {['Saved before it is sent, so storage is never behind the live feed', 'The last 400 balls come from memory, so 1,000 fans can return at once', 'Opens offline with the last saved scorecard'].map((x) => <li key={x} className="flex gap-2"><CheckCircle2 size={20} className="mt-0.5 shrink-0 text-neon" />{x}</li>)}
          </ul>
        </motion.div>
        <motion.div {...reveal(0.15)} ref={ref} className="glass rounded-3xl p-5 sm:p-7" aria-label="Animation: a phone loses its connection and gets every missed ball back in order">
          <div className="flex items-center justify-between">
            <p className={`flex items-center gap-2 font-semibold ${msg[2]}`}>{f.net === 'offline' ? <WifiOff size={18} /> : f.net === 'back' || f.net === 'replay' ? <RefreshCw size={18} className="animate-spin" /> : <span className="live-dot ok" />}{msg[0]}</p>
            <span className="text-xs text-white/40 num">ball #{FIRST + f.server - 1}</span>
          </div>
          <p className="mt-1 min-h-12 text-sm text-white/60">{msg[1]}</p>
          <p className="mt-4 flex items-center gap-2 text-xs uppercase tracking-[.16em] text-white/45"><Server size={14} /> Server, saved</p>
          <div className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-12">{Array.from({ length: N }, (_, i) => tile(i, i < f.server, false))}</div>
          <p className="mt-5 flex items-center gap-2 text-xs uppercase tracking-[.16em] text-white/45"><Smartphone size={14} /> Your phone</p>
          <div className={`mt-2 grid grid-cols-6 gap-1.5 transition sm:grid-cols-12 ${f.net === 'offline' ? 'opacity-50 grayscale' : ''}`}>{Array.from({ length: N }, (_, i) => tile(i, i < f.phone, i >= 5 && i <= 10))}</div>
          <div className="mt-5 flex gap-4 text-xs text-white/50"><span className="flex items-center gap-1.5"><span className="size-3 rounded bg-neon" /> live</span><span className="flex items-center gap-1.5"><span className="size-3 rounded bg-willow" /> replayed</span></div>
        </motion.div>
      </div>
    </section>
  );
}

// ---------- Features ----------
const FEATURES = [
  { icon: Radio, t: 'Stadium scoreboard', d: 'Every ball flips onto the board. A SIX, a FOUR or a wicket takes over the whole screen.', c: '#2ef2a4' },
  { icon: Trophy, t: 'Predict the over', d: 'Pick the runs before the over starts. 10 points for the right pick, 3 for the next one. Live leaderboard.', c: '#ffc83d' },
  { icon: MessagesSquare, t: 'Friendly fan chat', d: 'A word filter plus AI moderation that understands English, Hindi and Hinglish.', c: '#38bdf8' },
  { icon: Mic, t: 'Ask, even by voice', d: '"Who is the top scorer?" Answers are counted from the stored balls, and show their proof.', c: '#ff5c7a' },
  { icon: Languages, t: '3 languages', d: 'Commentary for every ball in English, हिन्दी and Hinglish. Switch any time.', c: '#a78bfa' },
  { icon: BellRing, t: 'Wicket alerts', d: 'A push notification the moment a wicket falls, even when the tab is closed.', c: '#fb923c' },
  { icon: WifiOff, t: 'Works offline', d: 'The last scorecard opens with no network. Install it on your phone like an app.', c: '#2ef2a4' },
  { icon: LineChart, t: 'Graphs and replay', d: 'Win chance, the worm, runs per over, and a slider to see the scorecard at any ball.', c: '#38bdf8' },
];
export function Features() {
  return (
    <section id="features" className="relative py-28">
      <div aria-hidden="true" className="absolute left-1/2 top-20 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-neon/5 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-5">
        <Heading kicker="Everything a fan wants" title={<>More than <span className="text-gradient">a score</span></>}>Watch, predict, chat and ask. All on one screen, all live.</Heading>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Tilt key={f.t} glow={`${f.c}2e`} className="glass rounded-3xl p-6" initial={{ opacity: 0, y: 50, rotateX: -25 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, margin: '-60px' }} transition={{ type: 'spring', stiffness: 90, damping: 16, delay: (i % 4) * 0.08 }}>
              <span className="grid size-12 place-items-center rounded-2xl" style={{ background: `${f.c}1f`, color: tint(f.c), boxShadow: `0 0 24px ${f.c}33` }}><f.icon size={22} /></span>
              <h3 className="mt-5 font-board text-3xl uppercase leading-none">{f.t}</h3>
              <p className="mt-2 text-[15px] text-white/60">{f.d}</p>
            </Tilt>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------- The AI can never invent a number ----------
const WORDS = { four: 4, six: 6, fifty: 50, hundred: 100 };
const EXAMPLES = [
  { draft: 'Mahto races to 52 off 30 balls!', ok: false, instead: 'Mahto pushes on, 36 off 44.' },
  { draft: 'Mahto cracks a four, and he is 36 off 44 now.', ok: true },
];
const FACTS = [36, 44, 4];
export function AiGuard() {
  const ref = useRef(null); const seen = useInView(ref, { margin: '-100px' });
  const [ex, setEx] = useState(0); const [chars, setChars] = useState(0); const [phase, setPhase] = useState('type');
  const e = EXAMPLES[ex];
  useEffect(() => {
    if (!seen) return undefined;
    let t;
    if (phase === 'type') t = chars < e.draft.length ? setTimeout(() => setChars(chars + 1), 38) : setTimeout(() => setPhase('check'), 400);
    else if (phase === 'check') t = setTimeout(() => setPhase('verdict'), 1300);
    else t = setTimeout(() => { setEx((ex + 1) % EXAMPLES.length); setChars(0); setPhase('type'); }, 3200);
    return () => clearTimeout(t);
  }, [seen, phase, chars, ex, e.draft.length]);

  const tokens = e.draft.split(/(\s+)/).map((w, i) => {
    const bare = w.toLowerCase().replace(/[^a-z0-9]/g, ''); const n = /^\d+$/.test(bare) ? Number(bare) : WORDS[bare];
    if (n === undefined || phase === 'type') return <span key={i}>{w}</span>;
    const good = FACTS.includes(n);
    return <motion.span key={i} initial={{ backgroundColor: 'rgba(255,255,255,0)' }} animate={{ backgroundColor: good ? 'rgba(46,242,164,.18)' : 'rgba(255,51,88,.2)' }}
      className={`rounded px-0.5 ${good ? 'text-neon' : 'text-[#ff8aa0] line-through decoration-2'}`}>{w}</motion.span>;
  });

  return (
    <section id="ai" className="relative py-28">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2">
        <motion.div {...reveal(0.1)} ref={ref} className="order-2 lg:order-1">
          <div className="glass rounded-3xl p-6">
            <p className="text-xs uppercase tracking-[.16em] text-white/45">Facts for this ball</p>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {['Batter: Mahto', 'Runs: 36', 'Balls: 44', 'This ball: 4'].map((x) => <span key={x} className="rounded-full bg-white/5 px-3 py-1 ring-1 ring-white/10 num">{x}</span>)}
            </div>
            <p className="mt-6 flex items-center gap-2 text-xs uppercase tracking-[.16em] text-white/45"><Cpu size={14} /> AI writes</p>
            <p className="mt-2 min-h-16 rounded-2xl bg-black/30 p-4 font-board text-2xl uppercase leading-tight tracking-wide ring-1 ring-white/10 sm:text-3xl">
              {phase === 'type' ? <>{e.draft.slice(0, chars)}<span className="ml-0.5 inline-block h-6 w-0.5 animate-pulse bg-neon align-middle" /></> : tokens}
            </p>
            <div className="mt-4 min-h-20">
              <AnimatePresence mode="wait">
                {phase === 'check' && <motion.p key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-white/60"><ShieldCheck size={18} className="animate-pulse text-s1" /> Checking every number against the facts…</motion.p>}
                {phase === 'verdict' && (e.ok
                  ? <motion.div key="ok" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3 rounded-2xl bg-neon/10 p-4 ring-1 ring-neon/40">
                    <CheckCircle2 className="shrink-0 text-neon" /><div><p className="font-semibold text-neon">Passed</p><p className="text-sm text-white/70">Every number is in the facts. Fans see this line.</p></div></motion.div>
                  : <motion.div key="no" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3 rounded-2xl bg-ball/10 p-4 ring-1 ring-ball/40">
                    <XCircle className="shrink-0 text-[#ff8aa0]" /><div><p className="font-semibold text-[#ff8aa0]">Blocked: 52 and 30 are not in the facts</p><p className="text-sm text-white/70">Fans see our own line instead: "{e.instead}"</p></div></motion.div>)}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
        <motion.div {...reveal()} className="order-1 lg:order-2">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-s1">AI you can trust</p>
          <h2 className="mt-3 font-board text-5xl uppercase leading-[.95] sm:text-7xl">The AI can never <span className="text-gradient">invent a number</span></h2>
          <p className="mt-5 text-lg text-white/65">AI writes the commentary, rewords answers and keeps chat friendly. But it never gives us a stat.</p>
          <ul className="mt-6 space-y-3 text-white/75">
            {[['Our code counts', 'Every answer in "Ask the match" is counted from the stored balls.'], ['A checker reads every number', 'Even written as words, like "fifty", or in Hindi, like "४५".'], ['One wrong number, line thrown away', 'Fans get our own sentence instead. They never see a made-up stat.']].map(([a, b]) => (
              <li key={a} className="flex gap-3"><ShieldCheck size={20} className="mt-0.5 shrink-0 text-s1" /><span><strong className="text-white">{a}.</strong> {b}</span></li>))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

// ---------- Built for scale ----------
const SCALE = [
  { icon: Server, t: 'Many servers, one match', d: 'Servers share balls through Redis. One holds a 5 second lease and runs the match. If it dies, another takes over.' },
  { icon: Zap, t: 'Fast under load', d: '1,000 fans in our test: 0 balls missed, 0 out of order, the slowest delivery 38 ms.' },
  { icon: RefreshCw, t: 'Crash-proof scoring', d: 'scoring.js has no clock, database or randomness. Replaying the stored balls always gives the same scorecard.' },
  { icon: Cpu, t: 'Smart with free AI', d: 'Reusable AI lines with blanks, live lines while fans watch, and up to 4 AI providers that take over from each other.' },
];
const TECH = ['React 19', 'Vite', 'Node.js', 'Express', 'WebSocket', 'MongoDB', 'Redis pub/sub', 'PWA', 'Web Push', 'Speech API', 'Gemini', 'Groq'];
export function Scale() {
  return (
    <section id="scale" className="relative py-28">
      <div className="mx-auto max-w-6xl px-5">
        <Heading kicker="Under the hood" title={<>Built like <span className="text-gradient">a broadcast</span></>}>Small enough to run on a free plan. Ready to grow when the crowd does.</Heading>
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {SCALE.map((x, i) => (
            <motion.div key={x.t} {...reveal(i * 0.08)} className="glass flex gap-4 rounded-3xl p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/5 text-willow ring-1 ring-white/10"><x.icon size={22} /></span>
              <div><h3 className="font-board text-3xl uppercase leading-none">{x.t}</h3><p className="mt-2 text-white/60">{x.d}</p></div>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="mt-14 overflow-hidden" aria-label="Technology used">
        <div className="marquee gap-3">{[...TECH, ...TECH].map((t, i) => <span key={i} className="rounded-full border border-white/10 bg-white/5 px-5 py-2 text-sm text-white/70">{t}</span>)}</div>
      </div>
    </section>
  );
}

// ---------- Final call to action ----------
export function Cta({ live }) {
  const inn = live.innings.at(-1); const team = inn && live.teams[inn.batting];
  return (
    <section className="relative overflow-hidden py-32">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(46,242,164,.25),transparent_60%)]" />
      <div aria-hidden="true" className="beam l opacity-60" /><div aria-hidden="true" className="beam r opacity-60" />
      <motion.div {...reveal()} className="relative mx-auto max-w-3xl px-5 text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm"><span className="live-dot" />
          {inn ? <span className="num">{team?.name} {inn.score.runs}/{inn.score.wickets} ({inn.score.overs}) · {live.venue}</span> : 'The match never stops'}</p>
        <h2 className="mt-6 font-board text-6xl font-semibold uppercase leading-[.9] sm:text-8xl">The match is live <span className="text-gradient">right now</span></h2>
        <p className="mt-5 text-lg text-white/65">No sign-up needed. Press the button and you're in the stadium.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href="/live" className="btn inline-flex items-center gap-2 px-8 text-lg min-h-14! rounded-2xl!">Enter the stadium <ArrowRight size={18} /></a>
        </div>
      </motion.div>
    </section>
  );
}
