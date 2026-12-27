// The side panel on the watch page: Commentary, Scorecard, Squads, Graphs, Match Info and Highlights.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { playClips } from '../../features/match3d/director.js';
import { istLabel } from '../data/fixtures.js';
import { TEAMS } from '../data/teams.js';
import { SERIES, VENUES } from '../data/world.js';
import { CLIP_TYPES, HIGHLIGHT_FILTERS } from '../engine/highlights.js';
import { oversShort } from '../engine/matchEngine.js';
import { formatLabel } from '../engine/rules.js';
import { Avatar, SponsorLogo, TeamBadge } from './Brand.jsx';
import { Manhattan, WagonWheel, WinProbability, Worm } from './Graphs.jsx';

const TABS = ['Commentary', 'Scorecard', 'Squads', 'Graphs', 'Match Info', 'Highlights'];

// 4 = blue, 6 = purple, W = red badges
function Badge({ b }) {
  if (b.wicket) return <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ball text-xs font-black text-white">W</span>;
  if (b.batRuns === 6) return <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#8b5cf6] text-xs font-black text-white">6</span>;
  if (b.batRuns === 4) return <span className="grid size-7 shrink-0 place-items-center rounded-full bg-s1 text-xs font-black text-white">4</span>;
  const t = b.extra ? (b.extra.type === 'wide' ? 'wd' : b.extra.type === 'noball' ? 'nb' : b.extra.type === 'bye' ? 'b' : 'lb') : b.runs ? String(b.runs) : '•';
  return <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${b.extra ? 'bg-willow/20 text-willow' : 'bg-sunk text-soft'}`}>{t}</span>;
}

function Commentary({ balls }) {
  const [n, setN] = useState(60);
  const rows = useMemo(() => {
    const out = [];
    for (let i = balls.length - 1; i >= 0 && out.length < n; i -= 1) {
      const b = balls[i];
      for (const p of [...(b.post || [])].reverse()) out.push({ key: `${b.seq}p${p}`, note: p, tone: /WIN|won|tied|drawn/i.test(p) ? 'win' : /End of over|Drinks/.test(p) ? 'over' : 'note' });
      out.push({ key: b.seq, b });
      for (const p of [...(b.pre || [])].reverse()) out.push({ key: `${b.seq}q${p}`, note: p, tone: 'note' });
    }
    return out;
  }, [balls, n]);
  if (!balls.length) return <p className="p-4 text-soft">Commentary starts with the first ball.</p>;
  return (
    <ol className="flex flex-col" aria-live="polite">
      {rows.map((r) => (r.b ? (
        <li key={r.key} className={`flex items-start gap-3 px-3 py-2 border-b border-line/60 ${r.b.wicket ? 'bg-ball/10' : r.b.batRuns === 6 ? 'bg-[#8b5cf6]/10' : r.b.batRuns === 4 ? 'bg-s1/10' : ''}`}>
          <Badge b={r.b} />
          <p className="text-sm leading-snug"><b className="num mr-1">{r.b.superOver ? 'SO ' : ''}{r.b.overText}</b>{r.b.commentary.en.replace(/^(SO )?\d+\.\d /, '')}</p>
        </li>) : (
        <li key={r.key} className={`px-3 py-1.5 text-xs font-semibold border-b border-line/60 ${r.tone === 'over' ? 'bg-sunk text-ink' : r.tone === 'win' ? 'bg-willow/20 text-willow' : 'text-neon'}`}>{r.note}</li>)))}
      {n < balls.length * 1.5 && <li className="p-3 text-center"><button type="button" onClick={() => setN(n + 120)} className="rounded-lg border border-line px-3 py-1.5 text-sm">Show older</button></li>}
    </ol>);
}

function Scorecard({ state }) {
  const inns = state.innings.filter((i) => i.legalBalls || i.done || i.batters.some((b) => b.balls));
  if (!inns.length) return <p className="p-4 text-soft">The scorecard fills in when the match starts.</p>;
  return (
    <div className="flex flex-col gap-4 p-3">
      {inns.map((inn) => {
        const t = state.teams[inn.batting]; const ex = inn.extras;
        return (
          <section key={inn.number} className="rounded-xl border border-line overflow-hidden">
            <h3 className="flex items-center gap-2 bg-sunk px-3 py-2 font-semibold"><TeamBadge id={inn.batting} size={22} />{t.name}{inn.superOver ? ' · Super Over' : state.format === 'TEST' ? ` · ${inn.number <= 2 ? '1st' : '2nd'} innings` : ''}
              <span className="ml-auto font-board text-xl leading-none pt-1 num">{inn.runs}/{inn.wickets} <span className="text-sm text-soft">({oversShort(inn.legalBalls, state.bpo)})</span></span></h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm num">
                <thead className="text-xs text-soft"><tr><th className="text-left px-3 py-1.5">Batter</th><th className="px-1.5">R</th><th className="px-1.5">B</th><th className="px-1.5">4s</th><th className="px-1.5">6s</th><th className="px-2">SR</th></tr></thead>
                <tbody>{inn.batters.map((b, k) => (
                  <tr key={b.name} className="border-t border-line/60">
                    <td className="px-3 py-1.5"><span className="font-semibold">{b.name}{!inn.done && !b.out && (k === inn.striker || k === inn.nonStriker) && <span className="text-neon">{k === inn.striker ? '*' : ''}</span>}</span><div className="text-xs text-soft">{b.out ? b.out.text : inn.done ? 'not out' : 'batting'}</div></td>
                    <td className="text-center font-bold">{b.runs}</td><td className="text-center">{b.balls}</td><td className="text-center">{b.fours}</td><td className="text-center">{b.sixes}</td><td className="text-center">{b.balls ? ((b.runs * 100) / b.balls).toFixed(1) : '-'}</td>
                  </tr>))}</tbody>
              </table>
            </div>
            <p className="px-3 py-1.5 text-xs text-soft border-t border-line/60">Extras {ex.wide + ex.noball + ex.bye + ex.legbye} (w {ex.wide}, nb {ex.noball}, b {ex.bye}, lb {ex.legbye})
              {inn.fallOfWickets.length > 0 && <><br />Fall of wickets: {inn.fallOfWickets.map((f) => `${f.runs}-${f.wicket} (${f.player.split(' ').at(-1)}, ${f.overs})`).join(', ')}</>}</p>
            <div className="overflow-x-auto border-t border-line">
              <table className="w-full text-sm num">
                <thead className="text-xs text-soft"><tr><th className="text-left px-3 py-1.5">Bowler</th><th className="px-1.5">O</th><th className="px-1.5">M</th><th className="px-1.5">R</th><th className="px-1.5">W</th><th className="px-2">Econ</th></tr></thead>
                <tbody>{inn.bowlers.map((b) => (
                  <tr key={b.name} className="border-t border-line/60"><td className="px-3 py-1.5 font-semibold">{b.name}</td><td className="text-center">{oversShort(b.balls, state.bpo)}</td><td className="text-center">{b.maidens}</td><td className="text-center">{b.runs}</td><td className="text-center font-bold">{b.wickets}</td><td className="text-center">{b.balls ? ((b.runs * 6) / b.balls).toFixed(2) : '-'}</td></tr>))}</tbody>
              </table>
            </div>
          </section>);
      })}
    </div>);
}

export function Squads({ fx, onPlayer, label = 'Squads' }) {
  return (
    <div className="grid gap-3 p-3 sm:grid-cols-2">
      {[fx.home, fx.away].map((id) => {
        const t = TEAMS[id];
        return (
          <section key={id} className="rounded-xl border border-line overflow-hidden">
            <h3 className="flex items-center gap-2 px-3 py-2 font-semibold text-white" style={{ background: t.primary }}><TeamBadge id={id} size={24} />{t.name} <span className="ml-auto text-xs opacity-80">{label}</span></h3>
            <ul>{t.squad.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onPlayer(p)} className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm border-t border-line/60 hover:bg-sunk ${p.bench ? 'opacity-60' : ''}`}>
                  <Avatar player={p} size={30} />
                  <span className="min-w-0"><span className="font-semibold block truncate">{p.name}{p.role === 'Wicketkeeper' && ' (wk)'}</span><span className="text-xs text-soft">{p.role}{p.bench ? ' · bench' : ''}</span></span>
                  {p.overseas && <span className="ml-auto rounded bg-s2/20 px-1.5 text-[10px] font-bold text-s2" title="Overseas player">✈ OS</span>}
                  <span className={`${p.overseas ? '' : 'ml-auto'} text-xs text-soft num`}>{p.bat}/{p.bowl}</span>
                </button>
              </li>))}</ul>
          </section>);
      })}
    </div>);
}

function Info({ e, potm, status }) {
  const fx = e.fx; const s = e.state; const series = SERIES[fx.series]; const v = VENUES[fx.venue];
  const rows = [['Series', series.name], ['Match', `${fx.label} · Match ${fx.no}`], ['Format', formatLabel(fx.format)], ['Cricket', series.kind],
    ['Date & time', istLabel(e.startAt)], ['Venue', `${v.name}, ${v.city}`], ['Light', fx.light], ['Pitch', v.pitch[0].toUpperCase() + v.pitch.slice(1)], ['Weather', fx.weather],
    ['Toss', status === 'UPCOMING' ? 'At the start of the match' : s.toss.text], ['Umpires', 'R. Talwalkar-Moss, D. Achterberg'], ['Match referee', 'K. Oyelaran']];
  if (s.result) rows.push(['Result', s.result.text]);
  if (potm) rows.push(['Player of the Match', `${potm.name} (${potm.line})`]);
  return (
    <div className="p-3">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">{rows.map(([k, val]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="font-medium">{val}</dd></div>)}</dl>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-soft">Title sponsor <SponsorLogo id={series.sponsor} size="sm" /> · Player of the Match by <SponsorLogo id="orbit" size="sm" /></div>
    </div>);
}

function Highlights({ clips }) {
  const [f, setF] = useState('all');
  const list = clips.filter(HIGHLIGHT_FILTERS.find((x) => x.id === f).test);
  const play = (cs) => playClips(cs.map((c) => c.i), { titles: cs.map((c) => c.title), sponsor: 'skyjet' });
  return (
    <div className="p-3 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {HIGHLIGHT_FILTERS.map((x) => <button key={x.id} type="button" aria-pressed={f === x.id} onClick={() => setF(x.id)} className={`rounded-full px-3 py-1 text-sm font-semibold ${f === x.id ? 'bg-neon text-[#03140d]' : 'bg-sunk'}`}>{x.label}</button>)}
        <button type="button" disabled={!list.length} onClick={() => play(list)} className="ml-auto rounded-xl bg-willow px-3 py-1.5 text-sm font-bold text-[#1b1300] disabled:opacity-50">▶ Play All Highlights</button>
      </div>
      <p className="text-xs text-soft flex items-center gap-1.5">Highlights brought to you by <SponsorLogo id="skyjet" size="sm" /></p>
      {!list.length && <p className="text-soft">No clips here yet.</p>}
      <ul className="grid gap-2">
        {[...list].reverse().map((c) => (
          <li key={`${c.i}-${c.type}-${c.title}`}>
            <button type="button" onClick={() => play([c])} className="flex w-full items-center gap-3 rounded-xl border border-line p-2.5 text-left hover:border-neon">
              <span className={`grid size-10 shrink-0 place-items-center rounded-lg font-black ${c.type === 'wicket' ? 'bg-ball text-white' : c.type === 'six' ? 'bg-[#8b5cf6] text-white' : c.type === 'four' ? 'bg-s1 text-white' : 'bg-willow text-[#1b1300]'}`}>{CLIP_TYPES[c.type].icon}</span>
              <span className="min-w-0"><span className="block text-xs text-soft num">Over {c.over} · Inns {c.innings}</span><span className="block truncate font-semibold">{c.title}</span><span className="block truncate text-xs text-soft">{c.sub}</span></span>
              <span className="ml-auto text-neon text-xl" aria-hidden="true">▶</span>
            </button>
          </li>))}
      </ul>
    </div>);
}

export default function MatchTabs({ e, status, balls, state, states, clips, potm, onPlayer }) {
  // The open tab is in the address (?tab=Scorecard), so other pages can link straight to it.
  const [params, setParams] = useSearchParams(); const box = useRef(null);
  const tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'Commentary'; const setTab = (t) => setParams({ tab: t }, { replace: true, preventScrollReset: true });
  // On phones the tabs are below the stadium: go to them when a link asked for one.
  useEffect(() => { if (params.get('tab') && !matchMedia('(min-width: 1024px)').matches) requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: 'instant' })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const teams = Object.fromEntries(Object.keys(e.state.teams).map((id) => [id, { ...TEAMS[id] }]));
  return (
    <div ref={box} className="glass scroll-mt-28 rounded-2xl overflow-hidden flex flex-col min-h-0">
      <div role="tablist" aria-label="Match details" className="flex overflow-x-auto border-b border-line">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`shrink-0 px-3.5 py-2.5 text-sm font-semibold border-b-2 ${tab === t ? 'border-neon text-ink' : 'border-transparent text-soft hover:text-ink'}`}>{t}{t === 'Highlights' && clips.length ? ` (${clips.length})` : ''}</button>)}
      </div>
      <div role="tabpanel" className="overflow-y-auto max-h-[70vh] lg:max-h-[calc(100vh-14rem)]">
        {tab === 'Commentary' && <Commentary balls={balls} />}
        {tab === 'Scorecard' && <Scorecard state={state} />}
        {tab === 'Squads' && <Squads fx={e.fx} onPlayer={onPlayer} />}
        {tab === 'Graphs' && <div className="grid gap-3 p-3"><Worm balls={balls} teams={teams} /><Manhattan balls={balls} teams={teams} /><WagonWheel balls={balls} teams={teams} /><WinProbability states={states} teams={teams} /></div>}
        {tab === 'Match Info' && <Info e={e} potm={potm} status={status} />}
        {tab === 'Highlights' && <Highlights clips={clips} />}
      </div>
    </div>);
}
