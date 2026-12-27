import { useEffect, useState } from 'react';
import { currentInnings, oversText, runRate } from '@engine/scoring.js';
import { winNow } from './LiveCharts.jsx';

// One digit, turned like a page: the top half of the old page falls forward and lands as the bottom half of the new one.
function Plate({ value, className = '' }) {
  const [page, setPage] = useState({ now: value, old: null, n: 0 });
  if (page.now !== value) setPage({ now: value, old: page.now, n: page.n + 1 });
  const { now, old, n } = page;
  return (
    <span className={`plate ${className}`} data-digit={now}><span>{now}</span>
      {old !== null && <span key={n} className="contents">
        <span className={`page page-rest ${className}`}>{old}</span>
        <span className="page-leaf"><span className={`page page-front ${className}`}>{old}</span><span className={`page page-back ${className}`}>{now}</span></span>
      </span>}
    </span>);
}
// Keyed from the right, so the units stay the units when 99 becomes 100.
const Digits = ({ value, className }) => String(value).split('').map((d, i, a) => <Plate key={a.length - i} value={d} className={className} />);

// A small flag for a team: its colour, a lighter wave and its short name.
const Flag = ({ team, className = '' }) => <span aria-hidden="true" className={`on-dark grid place-items-center overflow-hidden rounded-lg font-board font-semibold leading-none text-white ring-1 ring-white/30 ${className}`}
  style={{ background: `linear-gradient(160deg, transparent 55%, rgba(255,255,255,.28) 56% 68%, transparent 69%), ${team.colour}` }}><span className="pt-[.15em]">{team.id}</span></span>;
const Chip = ({ label, children }) => <li className="rounded-lg bg-white/[.08] px-2.5 py-1 ring-1 ring-white/10 whitespace-nowrap">{label} <b className="num text-white">{children}</b></li>;

// Batters or bowlers as a small table. rows: [{ name, on, cells, main }], main = which cell is the big number.
function Figures({ title, heads, rows, main, dot }) {
  return (
    <table className="w-full self-start text-sm num">
      <thead><tr className="bg-white/[.05] text-[11px] uppercase tracking-wider text-chalk/60"><th scope="col" className="py-1.5 pl-4 text-left font-semibold sm:pl-5">{title}</th>{heads.map((h) => <th key={h} scope="col" className="px-1 text-right font-semibold last:pr-4">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.name} className="h-9 border-t border-white/[.07]"><th scope="row" className={`max-w-0 w-full truncate pl-4 text-left sm:pl-5 ${r.on ? 'font-semibold text-white' : 'font-normal text-chalk/75'}`}>
          <span aria-hidden="true" className={`mr-2 inline-block size-2 rounded-full ${r.on ? dot : 'bg-transparent'}`} />{r.name}{r.on && <span className="sr-only">, {title === 'Batter' ? 'on strike' : 'bowling now'}</span>}</th>
          {r.cells.map((c, i) => <td key={heads[i]} className={`px-1 text-right last:pr-4 ${i === main ? 'font-board text-2xl leading-none pt-1 text-white' : 'text-chalk/75'}`}>{c}</td>)}</tr>))}</tbody>
    </table>);
}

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
  useEffect(() => { if (!flash) { setBanner(null); return undefined; } setBanner(flash); const t = setTimeout(() => setBanner(null), 1400); return () => clearTimeout(t); }, [flash]);
  const two = inn.batters.map((b, k) => ({ ...b, k })).filter((b) => !b.out).slice(-2);
  const bowler = inn.bowlers.find((b) => b.name === inn.bowler);

  const chips = <ol aria-label={`Over ${last?.over ?? 1}`} className="flex gap-1.5 flex-wrap min-h-8">{thisOver.map((b) => (
    <li key={b.seq} title={ballWords(b)} className={`enter ball-chip min-w-8 h-8 px-1.5 grid place-items-center rounded-full font-semibold text-sm num ${markClass(b) || 'bg-white/10'}`}><span aria-hidden="true">{ballMark(b)}</span><span className="sr-only">{ballWords(b)}</span></li>))}</ol>;
  const spoken = <p className="sr-only" aria-live="polite">{last && `${ballWords(last)}. ${team.name} ${inn.runs} for ${inn.wickets} in ${oversText(inn.legalBalls)} overs.`}</p>;
  const out = banner?.kind === 'OUT';
  const cover = banner && <div key={banner.seq} aria-hidden="true" className={`banner absolute inset-0 z-10 grid place-items-center overflow-hidden font-board font-semibold leading-none ${compact ? 'text-7xl' : 'text-[7rem] sm:text-[9rem]'} ${out ? 'shake banner-out' : banner.kind === 'SIX' ? 'banner-six' : 'banner-four'}`}>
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

  // Facts for the full board
  const against = state.teams[inn.bowling]; const partner = inn.partnerships.at(-1);
  const rate = runRate(inn.runs, inn.legalBalls); const mine = balls.filter((b) => b.innings === inn.number); const recent = mine.slice(-12);
  const before = mine.findLast((b) => b.bowler !== inn.bowler)?.bowler; // the bowler from the other end
  const bowlers = [bowler, inn.bowlers.find((b) => b.name === before)].filter(Boolean);
  const fall = inn.fallOfWickets.at(-1); const gone = fall && inn.batters.find((b) => b.name === fall.player);
  const win = winNow(m); const status = state.result ? `${state.result.text}. The next match starts in a moment.` : need !== null ? `${need} needed from ${left} ball${left === 1 ? '' : 's'}`
    : inn.done ? `Innings break. ${against.name} need ${inn.runs + 1} to win` : `${state.teams[state.toss.winner].name} won the toss and chose to ${state.toss.decision}`;

  return (
    <section aria-label="Scoreboard" className="jumbo relative flex flex-col overflow-hidden rounded-b-3xl lg:rounded-3xl lg:h-full" style={{ '--team': team.colour }}>
      <span className="sweep" aria-hidden="true" />
      <div className="relative flex flex-1 flex-col justify-center gap-3.5 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-chalk/70">
          <span className="rounded-full bg-white/10 px-3 py-0.5 font-semibold text-white">Innings {inn.number}</span><span>{state.venue}</span>
          {other && <span className="ml-auto num">{state.teams[other.batting].id} <b className="text-white">{other.runs}/{other.wickets}</b> ({oversText(other.legalBalls)})</span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex min-w-48 flex-1 items-center gap-3.5">
            <Flag team={team} className="h-13 w-18 shrink-0 text-3xl" />
            <div className="min-w-0"><h1 className="font-board text-[2.1rem] leading-[.95] font-medium pt-1">{team.name}</h1><p className="text-sm text-chalk/70">{inn.target ? 'Chasing against' : 'Batting against'} {against.name}</p></div>
          </div>
          <div className="flex items-end gap-4" aria-hidden="true">
            <div className="flex items-end gap-1"><Digits value={inn.runs} className="text-[4.6rem] w-[2.9rem] pt-2" /><span className="font-board text-5xl leading-none px-0.5 pb-1 text-chalk/60">/</span><Digits value={inn.wickets} className="text-[4.6rem] w-[2.9rem] pt-2" /></div>
            <div><p className="mb-1 text-xs text-chalk/70">Overs</p><div className="flex items-end gap-0.5"><Digits value={Math.floor(inn.legalBalls / 6)} className="text-[2.2rem] w-[1.4rem] pt-1" /><b className="font-board text-3xl leading-none">.</b><Digits value={inn.legalBalls % 6} className="text-[2.2rem] w-[1.4rem] pt-1" /></div></div>
          </div>
        </div>
        <ul className="flex flex-wrap gap-1.5 text-[13px] text-chalk/70">
          <Chip label="Run rate">{rate.toFixed(2)}</Chip>
          {inn.target ? <><Chip label="Target">{inn.target}</Chip>{need > 0 && left > 0 && <Chip label="Need rate">{((need * 6) / left).toFixed(2)}</Chip>}</> : <Chip label="Projected">{inn.done ? inn.runs : Math.round(inn.runs + (rate * left) / 6)}</Chip>}
          <Chip label="Partnership">{partner.runs} ({partner.balls})</Chip><Chip label="Watching">{m.viewers}</Chip><Chip label="Fans">{m.fans ?? 0}</Chip>
        </ul>
      </div>
      <div className="relative grid border-t border-white/10 bg-black/25 sm:grid-cols-2 sm:divide-x sm:divide-white/10">
        <Figures title="Batter" heads={['R', 'B', '4s', '6s', 'SR']} main={0} dot="bg-neon" rows={two.map((b) => ({ name: b.name, on: b.k === inn.striker && !inn.done, cells: [b.runs, b.balls, b.fours, b.sixes, b.balls ? ((b.runs * 100) / b.balls).toFixed(1) : '0.0'] }))} />
        <Figures title="Bowler" heads={['O', 'M', 'R', 'W', 'Econ']} main={3} dot="bg-ball" rows={bowlers.map((b, i) => ({ name: b.name, on: i === 0 && !inn.done, cells: [oversText(b.balls), b.maidens, b.runs, b.wickets, runRate(b.runs, b.balls).toFixed(2)] }))} />
      </div>
      <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 bg-black/25 px-4 py-2 sm:px-5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-chalk/60">Recent</span>
        <ol aria-label="Last balls, oldest first" className="flex min-h-7 flex-wrap gap-1">{recent.map((b, i) => (
          <li key={b.seq} title={ballWords(b)} className={`flex items-center ${i && recent[i - 1].over !== b.over ? 'ml-1 border-l border-white/25 pl-2' : ''}`}><span className={`grid h-7 min-w-7 place-items-center rounded-md px-1 text-[13px] font-semibold num ${markClass(b) || 'bg-white/10'}`}><span aria-hidden="true">{ballMark(b)}</span><span className="sr-only">{ballWords(b)}</span></span></li>))}</ol>
        {fall && <p className="ml-auto text-[13px] text-chalk/70 num">Last wicket: <b className="text-white">{fall.player.split(' ').at(-1)} {gone?.runs} ({gone?.balls})</b> at {fall.runs}/{fall.wicket}</p>}
      </div>
      <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 bg-black/40 px-4 py-2.5 sm:px-5">
        <p className={`min-w-48 flex-1 font-semibold ${state.result ? 'text-willow' : 'text-neon'}`}>{status}</p>
        {win && <div role="img" aria-label={`Win chance: ${win.bat.name} ${win.pct} percent, ${win.bowl.name} ${100 - win.pct} percent`} className="w-full sm:w-72">
          <div className="flex items-center justify-between text-[13px] num"><b>{win.bat.id} {win.pct}%</b><span className="text-[11px] uppercase tracking-wider text-chalk/60">Win chance</span><b>{100 - win.pct}% {win.bowl.id}</b></div>
          <div className="mt-1 flex h-2 gap-0.5 overflow-hidden rounded-full"><i className="h-full transition-[width] duration-1000" style={{ width: `${win.pct}%`, background: win.bat.colour }} /><i className="h-full flex-1" style={{ background: win.bowl.colour }} /></div>
        </div>}
      </div>
      {spoken}{cover}
    </section>
  );
}
