// Highlights are built from the balls themselves: wickets, sixes, fours, 50s and 100s, hat-tricks,
// partnerships, last-over drama and the winning runs. Each clip points at one ball, which the 3D view replays.
const last = (n = '') => n.split(' ').at(-1);

export const CLIP_TYPES = { wicket: { icon: '☝', label: 'Wicket' }, six: { icon: '6', label: 'Six' }, four: { icon: '4', label: 'Four' },
  milestone: { icon: '★', label: 'Milestone' }, drama: { icon: '⚡', label: 'Drama' }, win: { icon: '🏆', label: 'Winning runs' } };

export function buildHighlights(balls) {
  const clips = [];
  balls.forEach((b, i) => {
    const over = `${b.superOver ? 'SO ' : ''}${b.overText}`; const base = { i, over, innings: b.innings };
    if (b.result) { clips.push({ ...base, type: 'win', title: b.result.text, sub: `${last(b.batter)} ${b.wicket ? 'falls' : 'finishes it'}` }); return; }
    if (b.wicket) clips.push({ ...base, type: 'wicket', title: `${b.wicket.player} ${b.wicket.text}`, sub: `${b.wicket.batterRuns} (${b.wicket.batterBalls})` });
    else if (b.batRuns === 6) clips.push({ ...base, type: 'six', title: `${last(b.batter)} hits SIX off ${last(b.bowler)}`, sub: `${b.batterScore.runs} (${b.batterScore.balls})` });
    else if (b.batRuns === 4) clips.push({ ...base, type: 'four', title: `${last(b.batter)} FOUR off ${last(b.bowler)}`, sub: `${b.batterScore.runs} (${b.batterScore.balls})` });
    for (const m of b.milestones || []) if (m.kind !== 'rain') clips.push({ ...base, type: 'milestone', title: m.text.replace('!', ''), sub: m.sub });
    // Last-over drama: the final over of a close chase.
    const s = b.score;
    if (!b.wicket && b.batRuns < 4 && s.target && s.ballsLeft <= 6 && s.need > 0 && s.need <= 14 && b.isLegal) clips.push({ ...base, type: 'drama', title: `${s.need} needed from ${s.ballsLeft}`, sub: b.commentary?.en?.split(',').slice(1).join(',').trim().slice(0, 60) || '' });
  });
  return clips;
}

export const HIGHLIGHT_FILTERS = [
  { id: 'all', label: 'All', test: () => true }, { id: 'wicket', label: 'Wickets', test: (c) => c.type === 'wicket' },
  { id: 'six', label: '6s', test: (c) => c.type === 'six' }, { id: 'four', label: '4s', test: (c) => c.type === 'four' },
  { id: 'milestone', label: 'Milestones', test: (c) => c.type === 'milestone' || c.type === 'win' || c.type === 'drama' },
];
