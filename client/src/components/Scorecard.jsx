import { useMemo, useState } from 'react';
import { applyBall, newMatch, outcomeOf, publicState } from '@engine/scoring.js';
import { Card, Tabs, segClass } from './ui.jsx';
import Charts from './Charts.jsx';
import { ballWords } from './Scoreboard.jsx';

const th = 'py-2 px-1 font-semibold text-soft text-right first:text-left';
const td = 'py-2 px-1 text-right num first:text-left align-top';

function Innings({ i, card }) {
  const x = i.extras; const total = x.wide + x.noball + x.bye + x.legbye;
  const yet = i.order.slice(i.batters.length);
  return (
    <Card title={card.teams[i.batting].name} action={<strong className="font-board text-2xl leading-none num font-medium">{i.score.runs}/{i.score.wickets} ({i.score.overs})</strong>}>
      <table className="w-full text-[15px]"><caption className="sr-only">{card.teams[i.batting].name} batting</caption>
        <thead><tr className="border-b border-line"><th scope="col" className={th}>Batter</th><th scope="col" className={th}>R</th><th scope="col" className={th}>B</th><th scope="col" className={th}>4s</th><th scope="col" className={th}>6s</th><th scope="col" className={th}>SR</th></tr></thead>
        <tbody>{i.batters.map((b) => <tr key={b.name} className="border-b border-line"><th scope="row" className="py-2 px-1 text-left font-medium">{b.name}{b.onStrike && <span aria-label="on strike"> *</span>}<span className="block text-sm font-normal text-soft">{b.out ? b.out.text : 'not out'}</span></th>
          <td className={`${td} font-bold`}>{b.runs}</td><td className={td}>{b.balls}</td><td className={td}>{b.fours}</td><td className={td}>{b.sixes}</td><td className={td}>{b.strikeRate.toFixed(0)}</td></tr>)}</tbody></table>
      <p className="mt-2 text-[15px]">Extras <strong>{total}</strong> <span className="text-soft">(wides {x.wide}, no-balls {x.noball}, byes {x.bye}, leg byes {x.legbye})</span></p>
      {yet.length > 0 && !i.done && <p className="text-[15px] text-soft mt-1">Yet to bat: {yet.join(', ')}</p>}
      <table className="w-full text-[15px] mt-4"><caption className="sr-only">{card.teams[i.bowling].name} bowling</caption>
        <thead><tr className="border-b border-line"><th scope="col" className={th}>Bowler</th><th scope="col" className={th}>O</th><th scope="col" className={th}>M</th><th scope="col" className={th}>R</th><th scope="col" className={th}>W</th><th scope="col" className={th}>Econ</th></tr></thead>
        <tbody>{i.bowlers.map((b) => <tr key={b.name} className="border-b border-line"><th scope="row" className="py-2 px-1 text-left font-medium">{b.name}</th><td className={td}>{b.overs}</td><td className={td}>{b.maidens}</td><td className={td}>{b.runs}</td><td className={`${td} font-bold`}>{b.wickets}</td><td className={td}>{b.economy.toFixed(1)}</td></tr>)}</tbody></table>
      {i.fallOfWickets.length > 0 && <p className="mt-3 text-[15px]"><strong>Fall of wickets: </strong>{i.fallOfWickets.map((f) => `${f.runs}/${f.wicket} (${f.player}, ${f.overs})`).join(', ')}</p>}
      <p className="mt-2 text-[15px]"><strong>Partnerships: </strong>{i.partnerships.map((p) => `${p.runs} (${p.balls})`).join(', ')}</p>
    </Card>);
}

// Rebuild the match up to one ball, with the same engine the server uses.
function stateAt(m, count) {
  const s = m.state; const [a, b] = [s.innings[0].batting, s.innings[0].bowling].map((id) => s.teams[id]);
  let st = newMatch({ loop: s.loop, seq: m.loopStartSeq, teamA: a, teamB: b, toss: s.toss, venue: s.venue, overs: s.overs });
  for (const ball of m.balls.slice(0, count)) ({ state: st } = applyBall(st, outcomeOf(ball)));
  return st;
}
function Replay({ m }) {
  const [pos, setPos] = useState(() => Math.ceil(m.balls.length / 2));
  const [loop] = useState(m.state.loop);
  const at = Math.max(1, Math.min(loop === m.state.loop ? pos : 1, m.balls.length)); const ball = m.balls[at - 1];
  const past = useMemo(() => (ball ? stateAt(m, at) : null), [at, ball?.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ball) return <Card title="Replay"><p className="text-soft">Replay opens after the first ball.</p></Card>;
  return (
    <div className="space-y-4">
      <Card title={`Innings ${ball.innings}, ball ${ball.overText}`}>
        <p className="mb-2"><strong className="num">{ball.score.runs}/{ball.score.wickets}</strong>. {ball.bowler} to {ball.batter}: {ballWords(ball)}</p>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-plain" aria-label="One ball back" disabled={at <= 1} onClick={() => setPos(at - 1)}>−</button>
          <input type="range" min="1" max={m.balls.length} value={at} onChange={(e) => setPos(Number(e.target.value))} aria-label="Go to any ball of this match" aria-valuetext={`Innings ${ball.innings}, ${ball.overText}, ${ball.score.runs} for ${ball.score.wickets}`} className="flex-1 h-11 accent-turf min-w-0" />
          <button type="button" className="btn-plain" aria-label="One ball forward" disabled={at >= m.balls.length} onClick={() => setPos(at + 1)}>+</button>
        </div>
        <p className="text-sm text-soft mt-1">Drag to see the full scorecard as it was at any ball.</p>
      </Card>
      <Cards state={past} />
    </div>);
}
const Cards = ({ state }) => { const card = publicState(state); return [...card.innings].reverse().filter((i) => i.overRuns.length).map((i) => <Innings key={i.number} i={i} card={card} />); };

const VIEWS = [{ id: 'card', label: 'Scorecard' }, { id: 'graphs', label: 'Graphs' }, { id: 'replay', label: 'Replay' }];
export default function Scorecard({ m }) {
  const [view, setView] = useState('card');
  return (
    <div className="space-y-4">
      <Tabs label="Scorecard views" tabs={VIEWS} value={view} onChange={setView} panelId="card-panel" className="flex gap-1 glass rounded-2xl p-1" tabClass={(on) => `flex-1 ${segClass(on)}`} />
      <div id="card-panel" role="tabpanel" aria-labelledby={`card-panel-tab-${view}`} className="space-y-4">
        {view === 'card' && <Cards state={m.state} />}{view === 'graphs' && <Charts m={m} />}{view === 'replay' && <Replay m={m} />}
        {view === 'card' && !m.balls.length && <Card><p className="text-soft">The scorecard starts with the first ball.</p></Card>}
      </div>
    </div>);
}
