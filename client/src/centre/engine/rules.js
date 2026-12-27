// The rules of each format. `overs` are per innings; `bpo` = balls per over (5 = a "set" in the 100-ball game).
// Weights are the chances of each result on a legal ball, before the batter, bowler, pitch and match situation
// change them:  dot, 1, 2, 3, 4, 6, W
export const FORMATS = {
  TEST: { id: 'TEST', label: 'Test', overs: 20, bpo: 6, innings: 4, maxBowlerBalls: null, powerplay: null, freeHit: false,
    wide: 0.012, noball: 0.005, weights: [58, 23, 5.5, 1, 8.5, 1.2, 2.3] },
  ODI: { id: 'ODI', label: 'ODI', overs: 50, bpo: 6, innings: 2, maxBowlerBalls: 60, powerplay: [1, 10], freeHit: true,
    wide: 0.03, noball: 0.007, weights: [45, 33, 7, 1, 9, 2.5, 3.3] },
  T20: { id: 'T20', label: 'T20', overs: 20, bpo: 6, innings: 2, maxBowlerBalls: 24, powerplay: [1, 6], freeHit: true,
    wide: 0.032, noball: 0.008, weights: [35, 35, 8, 0.8, 11.2, 5.2, 5] },
  T10: { id: 'T10', label: 'T10', overs: 10, bpo: 6, innings: 2, maxBowlerBalls: 12, powerplay: [1, 3], freeHit: true,
    wide: 0.035, noball: 0.009, weights: [29, 32, 8, 0.8, 14, 9.5, 6.4] },
  // The 100-ball game: 20 sets of 5. A bowler may bowl 5 or 10 balls in a row, 20 at most. Ends change every 10 balls.
  '100B': { id: '100B', label: '100 Balls', overs: 20, bpo: 5, innings: 2, maxBowlerBalls: 20, powerplay: [1, 5], freeHit: true,
    consecutive: 2, endEvery: 10, wide: 0.03, noball: 0.008, weights: [32, 33, 8, 0.8, 13, 7, 5.4] },
};
export const FORMAT_IDS = Object.keys(FORMATS);
export const formatLabel = (id) => FORMATS[id]?.label || id;
// Test: a demo "day" is 160 balls, so a 4-innings demo Test lasts up to 3 days.
export const TEST_DAY_BALLS = 160;
// Test follow-on: a first-innings lead of 40 (scaled down for 20-over demo innings).
export const FOLLOW_ON = 40;
// Runs per over of a normal score, used for win probability and the rain (DLS-style) target.
export const PAR_RPO = { TEST: 3.4, ODI: 5.6, T20: 8.1, T10: 10.2, '100B': 8.0 };
