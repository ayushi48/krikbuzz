// Player profile: avatar, team, role, styles, ratings and this season's numbers (from every match's balls).
import { useEffect, useMemo, useRef } from 'react';
import { TEAMS } from '../data/teams.js';
import { computeStats } from '../engine/stats.js';
import { useAllMatches } from '../store/useMatchData.js';
import { Avatar, TeamBadge } from './Brand.jsx';

const Bar = ({ label, v, c }) => (
  <div className="text-sm"><div className="flex justify-between"><span className="text-soft">{label}</span><b className="num">{v}</b></div>
    <div className="mt-1 h-2 rounded-full bg-sunk overflow-hidden"><div className="h-full rounded-full" style={{ width: `${v}%`, background: c }} /></div></div>);

export default function PlayerModal({ player, onClose }) {
  const all = useAllMatches(); const ref = useRef();
  const stats = useMemo(() => {
    if (!player) return null;
    const s = computeStats(all.map(({ e }) => ({ fx: e.fx, state: e.state, balls: e.balls })));
    return { bat: s.batting.find((x) => x.id === player.id), bowl: s.bowling.find((x) => x.id === player.id), field: s.fielding.find((x) => x.id === player.id) };
  }, [player, all]);
  useEffect(() => {
    if (!player) return undefined;
    ref.current?.focus();
    const k = (ev) => ev.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [player, onClose]);
  if (!player) return null;
  const t = TEAMS[player.team];
  const cells = [['Matches', stats.bat?.mat ?? stats.bowl?.mat ?? 0], ['Runs', stats.bat?.runs ?? 0], ['HS', stats.bat?.hsText ?? '-'], ['Avg', stats.bat?.avg ?? '-'], ['SR', stats.bat?.sr ?? '-'],
    ['Wickets', stats.bowl?.wkts ?? 0], ['BBI', stats.bowl?.bbi ?? '-'], ['Econ', stats.bowl?.econ ?? '-'], ['Catches', stats.field?.catches ?? 0], ['WK dis.', stats.field?.wk ?? 0]];
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={`${player.name} profile`}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="sheet-in sm:pop-in relative w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-card outline-none">
        <div className="relative px-5 pt-6 pb-4 text-white" style={{ background: `linear-gradient(135deg, ${t.primary}, #050913)` }}>
          <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-full bg-black/30 px-2.5 py-1 text-sm" aria-label="Close profile">✕</button>
          <div className="flex items-center gap-4">
            <Avatar player={player} size={84} className="ring-4 ring-white/30" />
            <div className="min-w-0">
              <h2 className="font-board text-3xl leading-none pt-1">{player.name}</h2>
              <p className="flex items-center gap-1.5 text-sm text-white/80"><TeamBadge id={t.id} size={20} />{t.name}{player.overseas && <span className="rounded bg-white/20 px-1.5 text-[10px] font-bold">✈ OVERSEAS</span>}</p>
              <p className="text-sm text-white/70">{player.role} · {player.battingStyle}{player.bowlingType !== '—' ? ` · ${player.bowlingType}` : ''}</p>
            </div>
          </div>
        </div>
        <div className="p-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4"><Bar label="Batting rating" v={player.bat} c="#38bdf8" /><Bar label="Bowling rating" v={player.bowl} c="#2ef2a4" /></div>
          <div><h3 className="text-xs font-semibold uppercase tracking-wider text-soft mb-2">This season (all matches so far)</h3>
            <div className="grid grid-cols-5 gap-2">{cells.map(([k, v]) => <div key={k} className="rounded-xl bg-sunk p-2 text-center"><div className="font-board text-2xl leading-none pt-1 num">{v}</div><div className="text-[10px] text-soft">{k}</div></div>)}</div>
          </div>
        </div>
      </div>
    </div>);
}
