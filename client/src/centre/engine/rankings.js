// Demo rankings of the international sides and their players. Each one starts from a made-up base rating for the format
// and moves with the results, runs and wickets of the demo matches, so the tables change while matches are played.
import { teamList } from '../data/teams.js';
import { hash, seeded } from './rng.js';
import { computeStats } from './stats.js';

export const RANK_FORMATS = { men: [['TEST', 'Test'], ['ODI', 'ODI'], ['T20', 'T20I']], women: [['ODI', 'ODI'], ['T20', 'T20I']] };
const form = (format, id) => seeded(hash('rank', format, id))() * 2 - 1; // -1 to 1, the same on every visit

export function teamRankings(format, gender, matches) {
  const rows = teamList().filter((t) => t.kind === 'International' && t.gender === gender).map((t) => ({ id: t.id, played: 0, won: 0, rating: Math.round(t.strength * 1.45 + form(format, t.id) * 6) }));
  for (const { fx, state } of matches) {
    if (fx.format !== format || !state.result) continue;
    for (const r of rows) if (r.id === fx.home || r.id === fx.away) { r.played += 1; const w = state.result.winner; if (w === r.id) { r.won += 1; r.rating += 2; } else if (w) r.rating -= 2; }
  }
  return rows.sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id));
}

// kind: 'batting' | 'bowling' | 'all'
export function playerRankings(kind, format, gender, matches, n = 20) {
  const stats = computeStats(matches.filter((m) => m.fx.format === format));
  const runs = new Map(stats.batting.map((s) => [s.id, s.runs])); const wkts = new Map(stats.bowling.map((s) => [s.id, s.wkts]));
  return teamList().filter((t) => t.kind === 'International' && t.gender === gender).flatMap((t) => t.squad).filter((p) => kind !== 'all' || p.role === 'All-rounder').map((p) => {
    const r = runs.get(p.id) || 0; const w = wkts.get(p.id) || 0; const luck = form(format, p.id) * 30;
    const bat = p.bat * 8.6 + r * 0.4; const bowl = p.bowl * 8.6 + w * 9;
    return { player: p, runs: r, wkts: w, rating: Math.round((kind === 'batting' ? bat : kind === 'bowling' ? bowl : (bat * bowl) / 1500) + luck) };
  }).sort((a, b) => b.rating - a.rating || a.player.id.localeCompare(b.player.id)).slice(0, n);
}
