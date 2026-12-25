import { useEffect, useState } from 'react';
import { currentInnings, oversText, runRate } from '@engine/scoring.js';
import { WinBar } from './LiveCharts.jsx';

const Plate = ({ value, className = '' }) => <span key={value} className={`plate flap ${className}`}>{value}</span>;
const Digits = ({ value, className }) => String(value).split('').map((d, i, a) => <Plate key={`${a.length - i}-${d}`} value={d} className={className} />);

export function ballMark(b) {
  if (b.wicket) return 'W';
  if (b.extra?.type === 'wide') return b.extra.runs > 1 ? `${b.extra.runs}wd` : 'wd';
  if (b.extra?.type === 'noball') return b.batRuns ? `${b.batRuns}nb` : 'nb';
  if (b.extra) return `${b.extra.runs}${b.extra.type === 'bye' ? 'b' : 'lb'}`;
  return b.batRuns === 0 ? '•' : String(b.batRuns);
}
export const markClass = (b) => (b.wicket ? 'chip-out' : b.batRuns >= 4 ? 'chip-six' : '');
// Confetti pieces for a six: fixed spread, so every six looks the same and nothing random runs while rendering.
const CONFETTI = Array.from({ length: 18 }, (_, i) => ({ dx: `${Math.cos(i * 0.35) * (120 + (i % 4) * 40)}px`, dy: `${Math.sin(i * 0.35) * (70 + (i % 3) * 30) - 40}px`, r: `${i * 47}deg`, c: ['#ffc83d', '#2ef2a4', '#ff3358', '#38bdf8', '#fff'][i % 5], d: `${(i % 6) * 0.03}s` }));
export function ballWords(b) {
  if (b.wicket) return `Wicket, ${b.wicket.player} ${b.wicket.text}`;
  if (b.extra) return `${{ wide: 'Wide', noball: 'No-ball', bye: 'Bye', legbye: 'Leg bye' }[b.extra.type]}, ${b.runs} run${b.runs === 1 ? '' : 's'}`;
  return b.batRuns ? `${b.batRuns} run${b.batRuns === 1 ? '' : 's'}` : 'No run';
}

export default function Scoreboard({ m, compact }) {
  const { state, balls, flash } = m;
  // In the moment between two innings the new one has no ball yet: keep showing the one that just ended.
  const inn = [...state.innings].reverse().find((i) => i.overRuns.length) || currentInnings(state);
  const team = state.teams[inn.batting]; const other = state.innings.find((i) => i.number !== inn.number && i.overRuns.length);
  const last = balls.at(-1); const thisOver = last ? balls.filter((b) => b.innings === last.innings && b.over === last.over) : [];
  const left = state.overs * 6 - inn.legalBalls; const need = inn.target ? inn.target - inn.runs : null;
  const [banner, setBanner] = useState(null);
  useEffect(() => { if (!flash) return undefined; setBanner(flash); const t = setTimeout(() => setBanner(null), 1400); return () => clearTimeout(t); }, [flash]);
  const two = inn.batters.map((b, k) => ({ ...b, k })).filter((b) => !b.out).slice(-2);
  const bowler = inn.bowlers.find((b) => b.name === inn.bowler);

  const chips = <ol aria-label={`Over ${last?.over ?? 1}`} className="flex gap-1.5 flex-wrap min-h-8">{thisOver.map((b) => (
    <li key={b.seq} title={ballWords(b)} className={`enter ball-chip min-w-8 h-8 px-1.5 grid place-items-center rounded-full font-semibold text-sm num ${markClass(b) || 'bg-white/10'}`}><span aria-hidden="true">{ballMark(b)}</span><span className="sr-only">{ballWords(b)}</span></li>))}</ol>;
  const spoken = <p className="sr-only" aria-live="polite">{last && `${ballWords(last)}. ${team.name} ${inn.runs} for ${inn.wickets} in ${oversText(inn.legalBalls)} overs.`}</p>;
  const out = banner?.kind === 'OUT';
  const cover = banner && <div key={banner.seq} aria-hidden="true" className={`banner absolute inset-0 z-10 grid place-items-center overflow-hidden font-board font-semibold leading-none ${compact ? 'text-7xl' : 'text-[7rem] sm:text-[9rem]'} ${out ? 'shake bg-[radial-gradient(circle,#ff4d6d,#b00d30_70%)] text-white' : banner.kind === 'SIX' ? 'bg-[radial-gradient(circle,#ffe58f,#ffb31a_70%)] text-[#241a00]' : 'bg-[radial-gradient(circle,#7dfccb,#12b97a_70%)] text-[#03140d]'}`}>
    {!out && <span className="rays" />}
    {banner.kind === 'SIX' && CONFETTI.map((p, i) => <span key={i} className="confetti" style={{ '--dx': p.dx, '--dy': p.dy, '--r': p.r, background: p.c, animationDelay: p.d }} />)}
    <span className="banner-word relative pt-3 tracking-wide">{banner.kind}{out ? '' : '!'}</span></div>;

  // On a phone, tabs such as Chat need the space: show the short board there.
  if (compact) return (
    <section aria-label="Scoreboard" className="jumbo sticky top-14 z-20 overflow-hidden px-4 pt-2 pb-3" style={{ '--team': team.colour }}>
      <div className="flex items-end justify-between gap-3"><h1 className="font-board text-2xl leading-none font-medium uppercase tracking-wide flex items-center gap-2"><span className="live-dot" aria-hidden="true" />{team.name}</h1>
        <p className="font-board text-4xl leading-none num [text-shadow:0_0_18px_rgba(46,242,164,.45)]">{inn.runs}/{inn.wickets} <span className="text-xl text-chalk/70">({oversText(inn.legalBalls)})</span></p></div>
      <div className="flex items-center justify-between gap-3 mt-2">{chips}{need > 0 && !state.result && <p className="text-sm text-right shrink-0">{need} from {left}</p>}</div>
      {spoken}{cover}
    </section>);

  return (
    <section aria-label="Scoreboard" className="jumbo relative overflow-hidden rounded-b-3xl lg:rounded-3xl px-4 sm:px-6 pt-4 pb-5 lg:h-full" style={{ '--team': team.colour }}>
      <span className="sweep" aria-hidden="true" />
      <div className="relative lg:grid lg:grid-cols-[1.25fr_1fr] lg:gap-6">
        <div>
          <div className="flex items-end justify-between gap-3">
            <h1 className="font-board text-3xl sm:text-5xl leading-none font-medium uppercase tracking-wide flex items-center gap-3"><span className="inline-block w-2.5 h-8 rounded-full" style={{ background: team.colour, boxShadow: `0 0 18px ${team.colour}` }} />{team.name}</h1>
            <p className="text-sm text-chalk/70 text-right flex items-center gap-2"><span className="live-dot" aria-hidden="true" /><span>{state.venue}</span></p>
          </div>
          <div className="mt-4 flex items-end gap-x-6 gap-y-4 flex-wrap" aria-hidden="true">
            <div className="flex items-end gap-1"><Digits value={inn.runs} className="text-[4.6rem] sm:text-[5.6rem] w-[2.9rem] sm:w-[3.5rem] pt-2" />
              <span className="font-board text-5xl leading-none px-1 pb-1">/</span><Digits value={inn.wickets} className="text-[4.6rem] sm:text-[5.6rem] w-[2.9rem] sm:w-[3.5rem] pt-2" /></div>
            <span className="font-board text-4xl leading-none pb-2 text-chalk/60 num whitespace-nowrap">{oversText(inn.legalBalls)} ov</span>
          </div>
          <p className="mt-3 text-[15px] text-chalk/90">
            {state.result ? <strong className="text-willow">{state.result.text}. The next match starts in a moment.</strong>
              : need !== null ? <>{state.teams[other.batting].name} made {other.runs}/{other.wickets}. <strong>{need} needed from {left} ball{left === 1 ? '' : 's'}</strong></>
                : `${state.teams[state.toss.winner].name} won the toss and chose to ${state.toss.decision}`}
          </p>
          <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2" aria-hidden="true">
            {[['Run rate', runRate(inn.runs, inn.legalBalls).toFixed(2)], need > 0 && left ? ['Rate needed', ((need * 6) / left).toFixed(2)] : ['Extras', Object.values(inn.extras).reduce((a, b) => a + b, 0)], ['Watching', m.viewers], ['Fans', m.fans ?? 0]].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white/[.06] ring-1 ring-white/10 px-3 py-2"><dt className="text-[11px] uppercase tracking-[.1em] text-chalk/60 leading-tight whitespace-nowrap">{k}</dt><dd className="font-board text-3xl leading-none num mt-1">{v}</dd></div>))}
          </dl>
          <WinBar m={m} />
        </div>
        {spoken}
        <div className="mt-4 lg:mt-1 grid sm:grid-cols-2 lg:grid-cols-1 gap-2 sm:gap-3 text-[15px] content-start">
          <div className="rounded-2xl bg-white/[.05] ring-1 ring-white/10 px-3 py-2"><p className="text-xs uppercase tracking-[.14em] text-chalk/50">Batting</p><ul className="space-y-0.5">{two.map((b) => (
            <li key={b.name} className="flex justify-between items-baseline gap-2"><span>{b.name}{b.k === inn.striker && !inn.done && <span aria-label="on strike" className="text-willow"> *</span>}</span><span className="num"><span className="font-board text-2xl leading-none">{b.runs}</span> <span className="text-chalk/60 text-sm">({b.balls})</span></span></li>))}</ul></div>
          <div className="space-y-1.5 rounded-2xl bg-white/[.05] ring-1 ring-white/10 px-3 py-2"><p className="text-xs uppercase tracking-[.14em] text-chalk/50">Bowling · this over</p>
            {bowler && <p className="flex justify-between gap-2"><span>{bowler.name}</span><span className="num">{bowler.wickets}/{bowler.runs} ({oversText(bowler.balls)})</span></p>}
            {chips}
          </div>
        </div>
      </div>
      {cover}
    </section>
  );
}
