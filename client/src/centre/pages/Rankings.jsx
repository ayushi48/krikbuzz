// Rankings: teams, batters, bowlers and all-rounders, for men and women, in each format.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, TeamBadge } from '../components/Brand.jsx';
import { Chips, LineTabs } from '../components/Chips.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import { TEAMS } from '../data/teams.js';
import { RANK_FORMATS, playerRankings, teamRankings } from '../engine/rankings.js';
import { useAllMatches } from '../store/useMatchData.js';

const KINDS = [['teams', 'Teams'], ['batting', 'Batters'], ['bowling', 'Bowlers'], ['all', 'All-rounders']];

export default function Rankings() {
  const all = useAllMatches(); const [kind, setKind] = useState('teams'); const [gender, setGender] = useState('men'); const [fmt, setFmt] = useState('T20'); const [player, setPlayer] = useState(null);
  const formats = RANK_FORMATS[gender]; const format = formats.some(([id]) => id === fmt) ? fmt : 'T20';
  const rows = useMemo(() => {
    const ms = all.map(({ e }) => ({ fx: e.fx, state: e.state, balls: e.balls }));
    return kind === 'teams' ? teamRankings(format, gender, ms) : playerRankings(kind, format, gender, ms);
  }, [all, kind, format, gender]);
  const teams = kind === 'teams'; const cols = teams ? ['Played', 'Won'] : kind === 'batting' ? ['Runs'] : kind === 'bowling' ? ['Wickets'] : ['Runs', 'Wickets'];
  const cells = (r) => (teams ? [r.played, r.won] : kind === 'batting' ? [r.runs] : kind === 'bowling' ? [r.wkts] : [r.runs, r.wkts]);
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-board text-4xl sm:text-5xl leading-none">Rankings</h1>
      <LineTabs label="Ranking of" options={KINDS} value={kind} onChange={setKind} />
      <div className="flex flex-wrap gap-x-6 gap-y-3"><Chips label="Men or women" options={[['men', 'Men'], ['women', 'Women']]} value={gender} onChange={setGender} /><Chips label="Format" options={formats} value={format} onChange={setFmt} /></div>
      <div className="glass overflow-x-auto rounded-2xl">
        <table className="w-full num">
          <thead className="bg-turf/10 text-left text-sm text-soft"><tr><th className="w-14 px-4 py-3">Rank</th><th className="px-2">{teams ? 'Team' : 'Player'}</th>{cols.map((c) => <th key={c} className="px-2 text-right">{c}</th>)}<th className="px-4 text-right">Rating</th></tr></thead>
          <tbody>{rows.map((r, i) => { const t = TEAMS[teams ? r.id : r.player.team];
            return (
              <tr key={teams ? r.id : r.player.id} className="border-t border-line">
                <td className={`px-4 font-board text-2xl leading-none ${i < 3 ? 'text-willow' : 'text-soft'}`}>{i + 1}</td>
                <td className="px-2 py-2.5">{teams
                  ? <Link to={`/teams/${r.id}`} className="flex items-center gap-3 font-semibold hover:underline"><TeamBadge id={r.id} size={32} />{t.name}</Link>
                  : <button type="button" onClick={() => setPlayer(r.player)} className="flex items-center gap-3 text-left"><Avatar player={r.player} size={38} /><span><span className="block font-semibold hover:underline">{r.player.name}</span><span className="block text-sm text-soft">{t.name}</span></span></button>}</td>
                {cells(r).map((c, k) => <td key={cols[k]} className="px-2 text-right text-soft">{c}</td>)}
                <td className="px-4 text-right font-board text-2xl leading-none">{r.rating}</td>
              </tr>); })}</tbody>
        </table>
      </div>
      <p className="text-sm text-soft">Demo rankings, not official ones. Ratings start from made-up values and move with the matches on this site.</p>
      <PlayerModal player={player} onClose={() => setPlayer(null)} />
    </div>);
}
