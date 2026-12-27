// The 15 people on the field and how they move along the current ball. Shared by the 3D scene and the simple stadium.
import { BOWLER_X, NON_STRIKER_SPOT, POSITIONS, RUNUP_Z, STRIKER_SPOT, UMPIRE_SPOTS } from '../constants.js';
import { rt } from '../store.js';
import { activeAct, keyPos } from './timeline.js';

export const ACTORS = [
  ...POSITIONS.map((p) => ({ id: p.id, kind: p.id === 'wk' ? 'keeper' : 'fielder', label: p.label, home: p.pos, idle: 'ball' })),
  { id: 'bowler', kind: 'bowler', label: 'Bowler', home: [BOWLER_X, RUNUP_Z], idle: Math.PI },
  { id: 'A', kind: 'batter', label: 'Batter', home: STRIKER_SPOT, idle: -Math.PI / 2 },
  { id: 'B', kind: 'batter', label: 'Batter', home: NON_STRIKER_SPOT, idle: Math.PI },
  { id: 'umpB', kind: 'umpire', label: "Umpire, bowler's end", home: UMPIRE_SPOTS.bowler, idle: Math.PI },
  { id: 'umpL', kind: 'umpire', label: 'Umpire, square leg', home: UMPIRE_SPOTS.leg, idle: -Math.PI / 2 },
];
const turn = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
export const near = (x, z, p, r = 0.7) => Math.hypot(x - p[0], z - p[1]) < r;
const tmp = [0, 0];

// Moves one person to where they are now. `people` keeps { x, z, yaw, phase, speed, act, stance } for each id.
export function step(a, people, dt) {
  const p = rt.play; const t = rt.t; rt.hands ||= {};
  const s = (people[a.id] ||= { x: a.home[0], z: a.home[1], yaw: typeof a.idle === 'number' ? a.idle : Math.PI, phase: Math.random() * 6, lastT: t, speed: 0 });
  const tr = p?.actors[a.id];
  let { x, z } = s; let act = null; let idle = a.idle;
  if (tr) { keyPos(tr.keys, t, tmp); [x, z] = tmp; act = activeAct(tr.acts, t); idle = tr.idle ?? a.idle; }
  // Batters: the one at the striker's end takes stance and stands side-on.
  if (a.kind === 'batter') idle = near(x, z, STRIKER_SPOT, 1.2) ? -Math.PI / 2 : Math.PI;
  const moved = Math.hypot(x - s.x, z - s.z); const simDt = t - s.lastT;
  if (simDt > 1e-5) s.speed = moved / simDt; else s.speed *= 0.9; // paused or between balls: settle into the idle pose
  s.phase += moved * 2.4;
  let want = idle;
  if (s.speed > 0.8 && moved > 1e-4) want = Math.atan2(x - s.x, z - s.z);
  else if (idle === 'ball') { const b = rt.ballVisible ? rt.ballPos : [STRIKER_SPOT[0], 0, STRIKER_SPOT[1]]; want = Math.atan2(b[0] - x, b[2] - z); }
  s.yaw = turn(s.yaw, want, 1 - Math.exp(-dt * 9));
  s.act = act; s.stance = a.kind === 'batter' && near(x, z, STRIKER_SPOT, 0.6) && s.speed < 0.3;
  rt.hands[a.id] = [x + Math.sin(s.yaw) * 0.35, act?.name === 'catch' ? 2.0 : 1.2, z + Math.cos(s.yaw) * 0.35];
  s.x = x; s.z = z; s.lastT = t;
  return s;
}

const pname = (pl) => (typeof pl === 'string' ? pl : pl.name);
// Who a figure is right now: { name, number (1-11, 0 = none) }
export function whoIs(id, field, slots) {
  const name = (id === 'A' || id === 'B' ? slots?.[id] : id.startsWith('ump') ? 'Umpire' : field?.[id]) || '';
  for (const tm of Object.values(rt.teams || {})) { const i = tm.players.findIndex((pl) => pname(pl) === name); if (i >= 0) return { name, number: i + 1 }; }
  return { name, number: 0 };
}
