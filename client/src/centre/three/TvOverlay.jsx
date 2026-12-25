// Everything drawn on top of the 3D picture to make it look like TV: the channel logo and LIVE badge, the score bar
// (codes, score, overs, CRR / RRR, batters, bowler, this over, format, "Powered by"), milestone lower-thirds,
// sponsor moments, the REPLAY tag, wipe transitions, ad breaks and the highlights bumper.
import { useEffect, useRef, useState } from 'react';
import { clipStep, stopClips } from '../../features/match3d/director.js';
import { useUi } from '../../features/match3d/store.js';
import { SponsorLogo } from '../components/Brand.jsx';
import { sponsorById } from '../data/world.js';
import { oversText } from '../engine/matchEngine.js';
import { formatLabel } from '../engine/rules.js';

const last = (n = '') => n.split(' ').at(-1);
const markText = (b) => (b.wicket ? 'W' : b.extra?.type === 'wide' ? `${b.extra.runs > 1 ? b.extra.runs : ''}wd` : b.extra?.type === 'noball' ? `nb${b.batRuns || ''}` : b.extra ? `${b.extra.runs}${b.extra.type === 'bye' ? 'b' : 'lb'}` : b.batRuns ? String(b.batRuns) : '•');
const markTone = (b) => (b.wicket ? 'bg-ball text-white' : b.batRuns === 6 ? 'bg-[#8b5cf6] text-white' : b.batRuns === 4 ? 'bg-s1 text-white' : b.extra ? 'bg-willow text-[#1b1300]' : 'bg-white/15 text-white');

function ThisOver({ balls }) {
  const caption = useUi((u) => u.caption);
  const i = caption ? balls.findIndex((b) => b.seq === caption.seq) : -1;
  if (i < 0) return null;
  const b = balls[i]; const over = balls.filter((x, k) => k <= i && x.innings === b.innings && x.over === b.over);
  return (
    <div className="hidden lg:flex items-center gap-1 px-3 border-r border-white/10" aria-label="This over">
      <span className="text-[10px] text-white/50 mr-1">THIS OVER</span>
      {over.map((x) => <span key={x.seq} className={`grid min-w-6 h-6 place-items-center rounded-full px-1 text-[11px] font-bold ${markTone(x)}`}>{markText(x)}</span>)}
    </div>);
}

function ScoreBar({ balls, format, powered }) {
  const s = useUi((u) => u.snap);
  if (!s) return null;
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 sm:inset-x-4 sm:bottom-3 flex items-stretch overflow-hidden rounded-xl text-chalk shadow-2xl ring-1 ring-white/10 bg-[#070c18]/90 backdrop-blur-md text-xs sm:text-sm">
      <div className="flex items-center gap-2 px-2.5 sm:px-3.5 font-board text-lg sm:text-2xl leading-none pt-1" style={{ background: s.bat.colour }}>
        {s.bat.code}<span className="text-white/70 text-sm sm:text-lg">v {s.bowl.code}</span>
      </div>
      <div className="flex items-center gap-2 px-2.5 sm:px-3.5 border-r border-white/10">
        <span className="font-board text-2xl sm:text-3xl leading-none pt-1 num">{s.runs}-{s.wickets}</span>
        <span className="text-white/70 num">{oversText(s.legalBalls, s.bpo)}</span>
        {s.freeHit && <span className="rounded bg-ball px-1.5 py-0.5 text-[10px] font-semibold animate-pulse">FREE HIT</span>}
      </div>
      <div className="hidden md:flex items-center gap-3 px-3 border-r border-white/10 num whitespace-nowrap">
        {s.batters.map((b) => <span key={b.name} className={b.onStrike ? 'text-white' : 'text-white/60'}>{last(b.name)}{b.onStrike && <span className="text-neon">*</span>} <b>{b.runs}</b><span className="text-white/50">({b.balls})</span></span>)}
      </div>
      {s.bowler && <div className="hidden xl:flex items-center gap-1.5 px-3 border-r border-white/10 num whitespace-nowrap"><span className="text-willow">{last(s.bowler.name)}</span> {s.bowler.wickets}-{s.bowler.runs} <span className="text-white/50">({oversText(s.bowler.balls, s.bpo)})</span></div>}
      <ThisOver balls={balls} />
      <div className="ml-auto flex items-center gap-2 px-2.5 sm:px-3 text-white/80 num text-right whitespace-nowrap">
        {s.result ? <span className="text-willow font-semibold truncate max-w-[40vw]">{s.result}</span>
          : s.need !== null ? <span>Need <b className="text-white">{s.need}</b> off {s.left}<span className="hidden sm:inline text-white/50"> · CRR {s.crr.toFixed(2)}{s.rrr !== null && ` · RRR ${s.rrr.toFixed(2)}`}</span></span>
            : <span>CRR <b className="text-white">{s.crr.toFixed(2)}</b>{s.day && <span className="text-white/50"> · Day {s.day}</span>}</span>}
        <span className="hidden sm:inline rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">{formatLabel(format)}</span>
      </div>
      <div className="hidden 2xl:flex items-center gap-1.5 bg-white/5 px-2.5 text-[10px] text-white/60">Powered by <SponsorLogo id={powered} size="sm" /></div>
    </div>);
}

// Shows `item` for `ms`, then hides it. A new item (new id) restarts the timer.
function useFlash(item, ms) {
  const [shown, setShown] = useState(null);
  useEffect(() => { if (!item) return undefined; setShown(item); const t = setTimeout(() => setShown(null), ms); return () => clearTimeout(t); }, [item, ms]);
  return shown;
}

function LowerThird({ potm }) {
  const milestone = useUi((u) => u.milestone); const popup = useUi((u) => u.popup);
  const m = useFlash(milestone, 4200);
  const sixPop = useFlash(popup?.text === 'SIX!' ? popup : null, 4200);
  const over = useFlash(popup?.text === 'MATCH OVER' && potm ? popup : null, 9000);
  const item = m ? { title: m.text, sub: m.sub, tone: m.kind === 'rain' ? 'bg-s1' : 'bg-willow text-[#1b1300]', id: m.id }
    : over ? { title: 'Player of the Match', sub: `${potm.name} · ${potm.line}`, sponsor: 'orbit', tone: 'bg-[#0f172a]', id: `p${over.id}` }
      : sixPop ? { title: 'Maximum Six', sub: 'Every moment, sharper', sponsor: 'pixelphone', tone: 'bg-[#111827]', id: `s${sixPop.id}` } : null;
  if (!item) return null;
  return (
    <div key={item.id} className="lower-third pointer-events-none absolute left-2 sm:left-4 bottom-14 sm:bottom-16 z-20 flex items-stretch overflow-hidden rounded-lg shadow-2xl ring-1 ring-white/20 max-w-[92%]">
      <div className={`px-3 sm:px-4 py-1.5 sm:py-2 ${item.tone}`}>
        <div className="font-board text-xl sm:text-3xl leading-none pt-1">{item.title}</div>
        <div className="text-[11px] sm:text-sm opacity-85">{item.sub}</div>
      </div>
      {item.sponsor && <div className="flex items-center bg-white/90 px-2"><SponsorLogo id={item.sponsor} size="sm" /></div>}
    </div>);
}

function Wipe({ camera, colours }) {
  const wipe = useUi((u) => u.wipe); const [n, setN] = useState(0); const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return undefined; } setN((x) => x + 1); return undefined; }, [wipe, camera]);
  const [on, setOn] = useState(false);
  useEffect(() => { if (!n) return undefined; setOn(true); const t = setTimeout(() => setOn(false), 600); return () => clearTimeout(t); }, [n]);
  if (!on) return null;
  return <div key={n} aria-hidden="true" className="wipe pointer-events-none absolute inset-0 z-30" style={{ '--wipe': colours[0], '--wipe2': colours[1] }} />;
}

function Bumper() {
  const bumper = useUi((u) => u.bumper); const clip = useUi((u) => u.clip);
  if (!bumper) return null;
  const sp = sponsorById(bumper.sponsor || 'skyjet');
  return (
    <div className="absolute inset-0 z-30 grid place-items-center" style={{ background: `radial-gradient(circle at 70% 20%, ${sp.accent}55, transparent 50%), linear-gradient(135deg, ${sp.bg}, #050913)` }}>
      <div key={bumper.k} className="bumper-in text-center text-white px-6">
        <p className="text-xs sm:text-sm tracking-[.35em] text-white/70">HIGHLIGHTS BROUGHT TO YOU BY</p>
        <div className="mt-3"><SponsorLogo id={sp.id} size="lg" /></div>
        {clip && <p className="mt-4 font-board text-2xl sm:text-4xl leading-none">Clip {clip.k + 1} of {clip.n} · {clip.title}</p>}
      </div>
    </div>);
}

function ClipBar() {
  const clip = useUi((u) => u.clip);
  if (!clip) return null;
  return (
    <div className="absolute inset-x-2 sm:inset-x-4 top-12 sm:top-14 z-30 flex items-center gap-2 rounded-xl bg-black/70 px-3 py-2 text-white text-xs sm:text-sm backdrop-blur">
      <span className="font-bold text-willow whitespace-nowrap">★ HIGHLIGHTS {clip.k + 1}/{clip.n}</span>
      <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full bg-willow transition-all" style={{ width: `${((clip.k + 1) / clip.n) * 100}%` }} /></div>
      <button type="button" onClick={() => clipStep(-1)} className="rounded bg-white/15 px-2 py-1" aria-label="Previous clip">⏮</button>
      <button type="button" onClick={() => clipStep(1)} className="rounded bg-white/15 px-2 py-1" aria-label="Next clip">⏭</button>
      <button type="button" onClick={stopClips} className="rounded bg-ball px-2 py-1 font-semibold">✕ Back to live</button>
    </div>);
}

export default function TvOverlay({ balls, format, colours, potm, status }) {
  const replay = useUi((u) => u.replay); const ad = useUi((u) => u.ad); const camera = useUi((u) => u.camera); const paused = useUi((u) => u.paused);
  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2">
        <span className="channel-logo font-board text-lg sm:text-2xl leading-none tracking-wider text-white"><span className="text-neon">KRIKBUZZ</span> LIVE</span>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2">
        {paused && <span className="rounded bg-white/90 px-2 py-0.5 text-xs font-bold text-black">❚❚ PAUSED</span>}
        {status === 'LIVE' && !replay && <span className="rounded bg-ball px-2 py-0.5 text-xs font-bold tracking-widest text-white">● LIVE</span>}
        {status === 'COMPLETED' && !replay && <span className="rounded bg-white/20 px-2 py-0.5 text-xs font-bold tracking-widest text-white">FULL TIME</span>}
      </div>
      {replay && <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-ball/90 px-3 py-1 text-xs font-semibold tracking-widest text-white animate-pulse">● REPLAY · {replay.over}{replay.clip ? '' : ' · SLOW MOTION'}</div>}
      {ad && (
        <div className="pointer-events-none absolute right-2 sm:right-4 bottom-14 sm:bottom-16 z-20 flex items-center gap-2 rounded-lg bg-black/75 px-3 py-2 text-white text-xs sm:text-sm ring-1 ring-white/15">
          <span className="text-white/60">{ad.title}</span><SponsorLogo id={ad.sponsor} size="sm" />
        </div>)}
      <LowerThird potm={potm} />
      <ScoreBar balls={balls} format={format} powered="zippay" />
      <Wipe camera={camera} colours={colours} />
      <ClipBar />
      <Bumper />
    </>);
}
