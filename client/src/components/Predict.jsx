import { useCallback, useEffect, useState } from 'react';
import { currentInnings, nextBallInfo } from '@engine/scoring.js';
import { api } from '../lib/api.js';
import { Card, Note, Skeleton, Tabs, segClass } from './ui.jsx';

const BUCKETS = ['0-5', '6-10', '11+'];
const SCOPES = [{ id: 'all', label: 'All time' }, { id: 'match', label: 'This match' }];

// The next over a fan can still predict, and how many balls are left before it locks.
export function nextOver(state) {
  if (state.result) return null;
  const inn = currentInnings(state); const at = nextBallInfo(state);
  if (at.startsOver) return { innings: at.innings, over: at.over, balls: 0 };
  const balls = 6 - (inn.legalBalls % 6);
  if (at.over < state.overs) return { innings: at.innings, over: at.over + 1, balls };
  return at.innings === 1 ? { innings: 2, over: 1, balls } : null;
}

export default function Predict({ m, user, needLogin }) {
  const { state } = m; const next = nextOver(state); const loop = state.loop;
  const [mine, setMine] = useState(null); const [rows, setRows] = useState(null); const [scope, setScope] = useState('all');
  const [busy, setBusy] = useState(null); const [error, setError] = useState(null); const [split, setSplit] = useState(null);

  const loadMine = useCallback(() => { if (user) api('/matches/demo/predictions/me').then((d) => setMine(d.predictions)).catch(() => {}); else setMine([]); }, [user]);
  const loadBoard = useCallback(() => api(`/matches/demo/leaderboard?scope=${scope}`).then((d) => setRows(d.leaderboard)).catch(() => setRows((r) => r || [])), [scope]);
  useEffect(() => { loadMine(); }, [loadMine, m.overResult, loop]);
  useEffect(() => { loadBoard(); }, [loadBoard, m.board, loop]);
  useEffect(() => { setError(null); setSplit(null); }, [next?.over, next?.innings]);

  const same = (p) => next && p.loop === loop && p.innings === next.innings && p.over === next.over;
  const chosen = mine?.find(same); const live = [m.split, split].filter((s) => s && next && s.over === next.over && s.innings === next.innings).sort((a, b) => b.total - a.total)[0];
  const done = (mine || []).filter((p) => p.status === 'scored'); let streak = 0;
  for (const p of done) { if (p.points === 10) streak += 1; else break; }

  const send = async (bucket) => {
    if (!user) return needLogin();
    setBusy(bucket); setError(null);
    try { const d = await api('/matches/demo/predictions', { method: 'POST', body: { innings: next.innings, over: next.over, bucket } }); setMine((x) => [d.prediction, ...(x || [])]); setSplit(d.split); loadBoard(); }
    catch (e) { setError(e.message); loadMine(); } finally { setBusy(null); }
  };

  return (
    <div className="space-y-4">
      <Card title={next ? `Runs in over ${next.over}${next.innings !== currentInnings(state).number ? ' of the second innings' : ''}?` : 'Last over of the match'}>
        {next ? <>
          <p className="mb-3 text-soft" aria-live="off">{chosen ? 'Your pick is in.' : next.balls === 0 ? 'Locks with the next ball. Be quick.' : `Locks in ${next.balls} ball${next.balls === 1 ? '' : 's'}.`}</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={`Runs in over ${next.over}`}>
            {BUCKETS.map((b) => { const share = live?.total && chosen ? Math.round((live.counts[b] * 100) / live.total) : null;
              return (
                <button key={b} type="button" disabled={Boolean(chosen) || busy !== null || m.status !== 'live'} aria-pressed={chosen?.bucket === b} onClick={() => send(b)}
                  className={`relative overflow-hidden h-24 rounded-2xl border-2 font-board text-4xl leading-none font-medium transition ${chosen?.bucket === b ? 'border-willow bg-linear-to-b from-[#1a2a4a] to-plate text-chalk shadow-[0_0_28px_rgba(255,200,61,.35)]' : 'border-line bg-sunk enabled:hover:border-turf enabled:hover:-translate-y-1 enabled:hover:shadow-[0_12px_30px_-12px_rgba(46,242,164,.6)] disabled:text-soft'}`}>
                  {busy === b ? '…' : b}{share !== null && <span className="block font-body text-sm font-normal mt-1">{share}% of fans</span>}
                </button>); })}
          </div>
          <div className="mt-2 min-h-6">{error ? <Note bad>{error}</Note> : <Note>{chosen && live ? `${live.total} fan${live.total === 1 ? '' : 's'} picked this over.` : 'Right pick 10 points, the one next to it 3.'}</Note>}</div>
        </> : <p className="text-soft">Predictions open again when the next match starts, in a few seconds.</p>}
        {streak > 1 && <p className="mt-1 font-semibold">{streak} right in a row</p>}
      </Card>

      <Card title="Leaderboard" action={<Tabs label="Leaderboard period" tabs={SCOPES} value={scope} onChange={(s) => { setRows(null); setScope(s); }} panelId="board-panel" className="flex" tabClass={segClass} />}>
        <div id="board-panel" role="tabpanel" aria-labelledby={`board-panel-tab-${scope}`}>
          {!rows ? <Skeleton rows={3} /> : !rows.length ? <p className="text-soft">No predictions yet. Pick a number above and take first place.</p>
            : <ol className="num">{rows.slice(0, 10).map((r) => <li key={r.userId} className={`flex items-center gap-3 py-2 border-b border-line last:border-0 ${r.userId === user?.id ? 'font-bold' : ''}`}>
              <span className="w-7 font-board text-2xl leading-none">{r.rank}</span><span className="flex-1 min-w-0 truncate">{r.name}{r.userId === user?.id && ' (you)'}</span><span className="text-soft text-sm font-normal">{r.correct} of {r.predictions} right</span><span className="w-12 text-right font-bold">{r.points}</span></li>)}</ol>}
        </div>
      </Card>

      {user && <Card title="Your picks">{!mine ? <Skeleton rows={2} /> : !mine.length ? <p className="text-soft">Your picks and points will show here.</p>
        : <ul className="num">{mine.slice(0, 8).map((p) => <li key={`${p.loop}-${p.innings}-${p.over}`} className="flex justify-between gap-3 py-2 border-b border-line last:border-0"><span>Innings {p.innings}, over {p.over}: <strong>{p.bucket}</strong></span>
          <span className={p.points === 10 ? 'text-turf font-bold' : 'text-soft'}>{p.status === 'open' ? 'waiting' : p.status === 'void' ? 'over not bowled' : `${p.runs} runs, +${p.points}`}</span></li>)}</ul>}</Card>}
    </div>
  );
}
