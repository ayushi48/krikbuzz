// The first screen: a stadium (at night in dark colours, on a sunny day in light colours), and a phone that shows the REAL live match.
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown, Database, ShieldCheck, Users, Zap } from 'lucide-react';
import { Tilt, Words } from './fx.jsx';

const mark = (b) => (b.wicket ? 'W' : b.extra ? ({ wide: 'wd', noball: 'nb', bye: 'b', legbye: 'lb' }[b.extra.type]) : b.batRuns === 0 ? '•' : String(b.batRuns));
const chip = (b) => (b.wicket ? 'chip-out' : b.batRuns >= 4 ? 'chip-six' : 'bg-white/10 text-white');

// The stadium behind everything: sky, floodlights, crowd and the lit field.
export function Stadium() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden sky">
      <div className="stars" /><div className="sun" /><div className="cloud c1" /><div className="cloud c2" /><div className="cloud c3" />
      <div className="lamp left-[6%]" /><div className="lamp right-[6%]" />
      <div className="beam l" /><div className="beam r" />
      <div className="absolute inset-x-0 bottom-[28vh] h-[140px] opacity-90">
        <div className="crowd top-0" />
        {Array.from({ length: 14 }, (_, i) => <span key={i} className="flash" style={{ left: `${(i * 53 + 7) % 100}%`, top: `${20 + ((i * 29) % 70)}px`, animationDelay: `${(i * 0.73) % 3.2}s` }} />)}
      </div>
      <div className="field-oval" />
      <div className="pitch-strip" />
      <FlyingBall />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-page to-transparent" />
      <div className="veil" />
    </div>
  );
}

// A ball hit for six: it flies across the sky with a glowing trail, then comes again.
function FlyingBall() {
  const path = 'M 700 820 Q 1020 60 1560 180';
  return (
    <svg className="absolute inset-0 h-full w-full motion-reduce:hidden" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="trail" x1="0" x2="1"><stop offset="0" stopColor="#ffc83d" stopOpacity="0" /><stop offset="1" stopColor="#fff3c4" /></linearGradient></defs>
      <path d={path} pathLength="1" fill="none" stroke="url(#trail)" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.22 2" opacity=".9">
        <animate attributeName="stroke-dashoffset" values="0.22;-1;-1" keyTimes="0;0.5;1" dur="5s" repeatCount="indefinite" />
      </path>
      <circle r="10" fill="#ff3358" style={{ filter: 'drop-shadow(0 0 10px #ff3358)' }}>
        <animateMotion path={path} keyPoints="0;1;1" keyTimes="0;0.5;1" calcMode="linear" dur="5s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

// A phone with the real score. Every number here comes from the live server.
function LivePhone({ live }) {
  const inn = live.innings.at(-1); const team = inn && live.teams[inn.batting];
  const first = live.innings.find((i) => i.number === 1);
  const last = live.balls.at(-1);
  const over = last ? live.balls.filter((b) => b.innings === last.innings && b.over === last.over) : [];
  const chase = inn?.number === 2 && first ? { need: first.score.runs + 1 - inn.score.runs, left: (live.maxBalls || 120) - inn.score.legalBalls } : null;
  const [flash, setFlash] = useState(null);
  useEffect(() => {
    if (!last) return undefined;
    const kind = last.wicket ? 'OUT' : last.batRuns === 6 ? 'SIX' : last.batRuns === 4 ? 'FOUR' : null;
    if (!kind) return undefined;
    setFlash({ kind, seq: last.seq }); const t = setTimeout(() => setFlash(null), 1300); return () => clearTimeout(t);
  }, [last?.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const win = last?.winChance; const winTeam = win && live.teams[win.team];

  return (
    <motion.div animate={{ y: [0, -12, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} className="on-dark relative mx-auto w-[310px]">
      <div aria-hidden="true" className="absolute -inset-14 rounded-full bg-neon/10 blur-3xl" />
      <div className="conic-border relative rounded-[2.6rem] bg-[#060b18]/95 p-4 shadow-2xl shadow-black/70 ring-1 ring-white/10">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" />
        <div className="flex items-center justify-between text-xs text-white/60">
          <span className="truncate">{live.venue || 'Krikbuzz T20 Live'}</span>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ball/15 px-2 py-0.5 font-semibold text-[#ff8aa0]"><span className="live-dot" /> LIVE</span>
        </div>

        {!inn ? (
          <div className="mt-4 space-y-3" role="status"><div className="h-28 animate-pulse rounded-2xl bg-white/5" /><div className="h-16 animate-pulse rounded-2xl bg-white/5" />
            <p className="text-center text-sm text-white/50">{live.status === 'offline' ? 'Connecting to the live match…' : 'Loading the live match…'}</p></div>
        ) : (
          <>
            <div className="jumbo relative mt-3 overflow-hidden rounded-3xl p-4" style={{ '--team': team?.colour }}>
              <span className="sweep" />
              <p className="flex items-center gap-2 font-board text-xl uppercase leading-none tracking-wide"><span className="h-5 w-1.5 rounded-full" style={{ background: team?.colour }} />{team?.name}</p>
              <div className="mt-2 flex items-end gap-2">
                <AnimatePresence mode="popLayout">
                  <motion.span key={`${inn.score.runs}-${inn.score.wickets}`} initial={{ y: -24, opacity: 0, rotateX: -80 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} exit={{ y: 24, opacity: 0 }}
                    className="font-board text-7xl leading-[.8] num [text-shadow:0_0_24px_rgba(46,242,164,.5)]">{inn.score.runs}/{inn.score.wickets}</motion.span>
                </AnimatePresence>
                <span className="pb-1 font-board text-2xl text-white/60 num">({inn.score.overs})</span>
              </div>
              <p className="mt-2 text-xs text-white/70">{chase ? (chase.need > 0 ? `Need ${chase.need} from ${chase.left} balls` : 'Target reached') : `Innings ${inn.number}`}</p>
              <AnimatePresence>{flash && (
                <motion.div key={flash.seq} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.4 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  className={`absolute inset-0 grid place-items-center overflow-hidden font-board text-7xl font-semibold ${flash.kind === 'OUT' ? 'bg-[radial-gradient(circle,#ff4d6d,#b00d30_70%)] text-white' : flash.kind === 'SIX' ? 'bg-[radial-gradient(circle,#ffe58f,#ffb31a_70%)] text-[#241a00]' : 'bg-[radial-gradient(circle,#7dfccb,#12b97a_70%)] text-[#03140d]'}`}>
                  {flash.kind !== 'OUT' && <span className="rays" />}<span className="relative pt-2">{flash.kind}{flash.kind === 'OUT' ? '' : '!'}</span>
                </motion.div>)}
              </AnimatePresence>
            </div>

            <div className="mt-3 rounded-2xl bg-white/[.04] p-3 ring-1 ring-white/10">
              <p className="text-[11px] uppercase tracking-[.16em] text-white/45">This over</p>
              <ol className="mt-1.5 flex min-h-8 flex-wrap gap-1.5">
                <AnimatePresence initial={false}>{over.map((b) => (
                  <motion.li key={b.seq} layout initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                    className={`ball-chip grid h-8 min-w-8 place-items-center rounded-full px-1.5 text-sm font-semibold num ${chip(b)}`}>{mark(b)}</motion.li>))}
                </AnimatePresence>
              </ol>
            </div>

            <div className="mt-3 h-[92px] overflow-hidden rounded-2xl bg-white/[.04] p-3 ring-1 ring-white/10">
              <AnimatePresence mode="wait">
                {last && <motion.div key={`${last.seq}-${last.commentarySource}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
                  <p className="flex items-center justify-between text-[11px] uppercase tracking-[.16em] text-white/45"><span>Ball {last.overText}</span>
                    <span className={last.commentarySource?.startsWith('ai') ? 'text-neon' : ''}>{last.commentarySource?.startsWith('ai') ? 'AI · checked' : 'Commentary'}</span></p>
                  <p className="mt-1 line-clamp-2 text-sm leading-snug text-white/85">{last.commentary?.en}</p>
                </motion.div>}
              </AnimatePresence>
            </div>

            {win && <div className="mt-3">
              <div className="flex justify-between text-[11px] text-white/55"><span>Win chance · {winTeam?.name}</span><span className="num">{win.pct}%</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-linear-to-r from-neon to-willow" animate={{ width: `${win.pct}%` }} transition={{ duration: 0.8 }} /></div>
            </div>}
            <p className="mt-3 flex items-center justify-between text-[11px] text-white/45">
              <span className="flex items-center gap-1"><Users size={12} /> {live.viewers} watching</span>
              <span className="num">{live.delay ? `delivered in ${live.delay} ms` : `ball #${live.seq}`}</span></p>
          </>
        )}
      </div>
    </motion.div>
  );
}

// Little cards that pop up around the phone, one after another. They use live numbers too.
function Notes({ live }) {
  const notes = [
    { icon: Database, text: `Ball #${live.seq || '…'} saved first, then sent`, pos: '-left-36 top-16', c: 'text-s1' },
    { icon: Zap, text: live.delay ? `Reached you in ${live.delay} ms` : 'Every ball in under a second', pos: '-right-20 top-44', c: 'text-willow' },
    { icon: ShieldCheck, text: 'AI line checked: no invented numbers', pos: '-left-40 -bottom-6', c: 'text-neon' },
    { icon: Users, text: `${live.viewers || 1} fan${live.viewers === 1 ? '' : 's'} watching right now`, pos: '-right-20 bottom-12', c: 'text-[#ff8aa0]' },
  ];
  return notes.map((n, i) => (
    <motion.div key={i} aria-hidden="true" className={`absolute z-20 hidden xl:block ${n.pos}`} initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.9], y: [12, 0, -8, -18] }}
      transition={{ duration: 6, times: [0, 0.12, 0.8, 1], repeat: Infinity, delay: 1.2 + i * 1.5 }}>
      <div className="flex max-w-[230px] items-center gap-2 rounded-2xl note border border-white/10 bg-[#0b1324]/90 px-3 py-2 text-xs text-white/85 shadow-xl shadow-black/40 backdrop-blur">
        <n.icon size={15} className={`shrink-0 ${n.c}`} /> {n.text}
      </div>
    </motion.div>
  ));
}

export default function Hero({ live }) {
  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden pt-24">
      <Stadium />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pb-32 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <motion.a href="/live" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-white/80 backdrop-blur hover:border-neon/50">
            <span className="live-dot" /> Live now · {live.innings.length ? `${live.teams[live.innings.at(-1).batting]?.name} ${live.innings.at(-1).score.runs}/${live.innings.at(-1).score.wickets}` : 'Krikbuzz T20'}
            <ArrowRight size={14} />
          </motion.a>
          <h1 className="mt-6 font-board text-[3.6rem] font-semibold uppercase leading-[.88] sm:text-[5.2rem] lg:text-[5.6rem]">
            <Words text="Every ball." /><br /><Words text="Every fan." delay={0.25} /><br />
            <Words text="Under a second." delay={0.5} className="text-gradient" />
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-6 max-w-xl text-lg text-white/70">
            A live cricket match centre that never drops a ball. Lose your network and every missed ball comes back, in order. Ask the match anything, and the AI can never make up a number.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1 }} className="mt-8 flex flex-wrap gap-3">
            <a href="/live" className="btn inline-flex items-center gap-2 px-7 text-lg min-h-14! rounded-2xl!">Watch the live match <ArrowRight size={18} /></a>
            <a href="/matches" className="inline-flex min-h-14 items-center rounded-2xl border border-white/15 bg-white/5 px-6 font-semibold text-white/90 backdrop-blur transition hover:border-white/40">Choose a match</a>
          </motion.div>
          <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/50">
            <li>✓ No sign-up needed</li><li>✓ Works offline</li><li>✓ English, हिन्दी, Hinglish</li>
          </motion.ul>
        </div>
        <Tilt max={6} className="relative" initial={{ opacity: 0, scale: 0.9, rotate: 3 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, delay: 0.3 }}>
          <LivePhone live={live} />
          <Notes live={live} />
        </Tilt>
      </div>
      <a href="#numbers" className="absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center text-xs text-white/50 hover:text-white md:flex">
        Scroll<motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}><ChevronDown size={18} /></motion.span>
      </a>
    </section>
  );
}
