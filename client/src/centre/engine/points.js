// Points tables from finished matches: P, W, L, NR, Pts, NRR.
// 2 points for a win, 1 each for a tie or no result. NRR = runs scored per over - runs conceded per over;
// a side bowled out counts as having used all its overs (the usual rule).
export function pointsTable(teamIds, matches) {
  const rows = Object.fromEntries(teamIds.map((id) => [id, { id, p: 0, w: 0, l: 0, nr: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0, form: [] }]));
  for (const { state } of matches) {
    if (!state.result) continue;
    const [a, b] = Object.keys(state.teams);
    if (!rows[a] || !rows[b]) continue;
    for (const id of [a, b]) rows[id].p += 1;
    const win = state.result.winner;
    if (win) { rows[win].w += 1; rows[win].pts += 2; rows[win].form.push('W'); const lose = win === a ? b : a; rows[lose].l += 1; rows[lose].form.push('L'); }
    else { for (const id of [a, b]) { rows[id].nr += 1; rows[id].pts += 1; rows[id].form.push('T'); } }
    for (const inn of state.innings) {
      if (inn.superOver) continue;
      const balls = inn.wickets >= 10 ? inn.maxBalls : inn.legalBalls; const overs = balls / 6;
      rows[inn.batting].rf += inn.runs; rows[inn.batting].bf += overs;
      rows[inn.bowling].ra += inn.runs; rows[inn.bowling].ba += overs;
    }
  }
  return Object.values(rows).map((r) => ({ ...r, nrr: r.bf && r.ba ? r.rf / r.bf - r.ra / r.ba : 0, form: r.form.slice(-5) }))
    .sort((x, y) => y.pts - x.pts || y.nrr - x.nrr || y.w - x.w);
}
