// Win chance is a plain formula, not an AI guess. It returns the batting side's chance in %.
export function winChance(inn, score, totalOvers, result) {
  if (result) return result.winner === null ? 50 : result.winner === inn.batting ? 100 : 0;
  const wicketsLeft = 10 - score.wickets;
  // A side with few wickets left cannot use all of its remaining balls well.
  const strength = 0.35 + 0.65 * Math.sqrt(wicketsLeft / 10);
  const expected = score.ballsLeft * 1.38 * strength;
  let z;
  if (inn.target === null) {
    const par = totalOvers * 8.1;
    z = (score.runs + expected - par) / (par * 0.16);
  } else {
    z = (expected - score.need) / (2 + Math.sqrt(score.ballsLeft) * 1.9);
  }
  const pct = 100 / (1 + Math.exp(-1.5 * z));
  return Math.round(Math.min(99, Math.max(1, pct)));
}
