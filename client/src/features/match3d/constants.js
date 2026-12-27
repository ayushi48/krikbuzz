// World units are metres. The pitch runs along z: the striker's stumps are at z = -10.06, the bowler's end at +10.06.
// We draw right-handed batters, so the OFF side is -x and the LEG side is +x.
export const HALF_PITCH = 10.06;
export const STRIKER_Z = -HALF_PITCH;
export const BOWLER_END_Z = HALF_PITCH;
export const ROPE_R = 65;      // boundary rope
export const GROUND_R = 73;    // grass reaches the foot of the stands
export const STAND_R0 = 74;    // first row of seats
export const STAND_R1 = 102;   // back of the stands
export const STAND_H = 24;     // height of the top row
export const RUNUP_Z = 21;     // the bowler starts the run-up here
export const CREASE_Z = 11.1;  // the bowler's front foot lands here
export const BOWLER_X = 0.75;  // bowling "over the wicket"

// The 10 fielders besides the bowler, at real positions for a right-hander.
export const POSITIONS = [
  { id: 'wk', label: 'Wicketkeeper', pos: [0.35, -13.6] },
  { id: 'slip', label: 'First slip', pos: [-2.3, -14.6] },
  { id: 'point', label: 'Point', pos: [-24, -9] },
  { id: 'cover', label: 'Cover', pos: [-21, 4] },
  { id: 'midoff', label: 'Mid-off', pos: [-9, 17] },
  { id: 'longon', label: 'Long-on', pos: [17, 52] },
  { id: 'midwicket', label: 'Mid-wicket', pos: [22, 3] },
  { id: 'squareleg', label: 'Square leg', pos: [27, -13] },
  { id: 'fineleg', label: 'Fine leg', pos: [24, -54] },
  { id: 'thirdman', label: 'Third man', pos: [-25, -53] },
];
export const RING = ['point', 'cover', 'midoff', 'midwicket', 'squareleg'];
export const OUTFIELD = ['point', 'cover', 'midoff', 'longon', 'midwicket', 'squareleg', 'fineleg', 'thirdman'];

export const STRIKER_SPOT = [0.2, -9.25];      // the striker's feet, just inside the crease
export const NON_STRIKER_SPOT = [-1.4, 10.6];  // backing up at the bowler's end
export const UMPIRE_SPOTS = { bowler: [0.15, 13.6], leg: [19, -9.2] };
export const KEEPER_BY_STUMPS = [0.3, -10.75]; // where the keeper stands to take a throw

// Animation speed at 1x. Every other timing in the scene is relative to these.
export const T = { release: 1.5, bounce: 1.86, contact: 2.12, run: 1.6, signal: 2.3, reset: 1.3 };

export const FORMATS = [{ id: 5, label: '5 overs' }, { id: 20, label: 'T20' }];
export const SPEEDS = [1, 2, 4];
export const CAMERAS = [
  { id: 'broadcast', label: 'Broadcast' }, { id: 'top', label: 'Top view' }, { id: 'batter', label: "Batter's view" },
  { id: 'follow', label: 'Follow ball' }, { id: 'free', label: 'Free' },
];
