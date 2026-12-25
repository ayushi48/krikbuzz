// All 15 people on the field. One animation loop moves them along the current ball's timeline.
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BOWLER_X, NON_STRIKER_SPOT, POSITIONS, RUNUP_Z, STRIKER_SPOT, UMPIRE_SPOTS } from '../constants.js';
import { activeAct, keyPos } from '../engine/timeline.js';
import { rt, store, useUi } from '../store.js';
import Figure, { applyPose } from './Figure.jsx';

const ACTORS = [
  ...POSITIONS.map((p) => ({ id: p.id, kind: p.id === 'wk' ? 'keeper' : 'fielder', label: p.label, home: p.pos, idle: 'ball' })),
  { id: 'bowler', kind: 'bowler', label: 'Bowler', home: [BOWLER_X, RUNUP_Z], idle: Math.PI },
  { id: 'A', kind: 'batter', label: 'Batter', home: STRIKER_SPOT, idle: -Math.PI / 2 },
  { id: 'B', kind: 'batter', label: 'Batter', home: NON_STRIKER_SPOT, idle: Math.PI },
  { id: 'umpB', kind: 'umpire', label: "Umpire, bowler's end", home: UMPIRE_SPOTS.bowler, idle: Math.PI },
  { id: 'umpL', kind: 'umpire', label: 'Umpire, square leg', home: UMPIRE_SPOTS.leg, idle: -Math.PI / 2 },
];
const turn = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const near = (x, z, p, r = 0.7) => Math.hypot(x - p[0], z - p[1]) < r;

export default function Players() {
  const snap = useUi((u) => u.snap); const field = useUi((u) => u.field); const slots = useUi((u) => u.slots);
  const camera = useUi((u) => u.camera); const hovered = useUi((u) => u.hovered);
  const rigs = useMemo(() => Object.fromEntries(ACTORS.map((a) => [a.id, {}])), []);
  const live = useRef({}); const tmp = useMemo(() => [0, 0], []);
  rt.hands ||= {};

  useFrame((_, dt) => {
    const p = rt.play; const t = rt.t;
    for (const a of ACTORS) {
      const r = rigs[a.id]; if (!r.root) continue;
      const s = (live.current[a.id] ||= { x: a.home[0], z: a.home[1], yaw: typeof a.idle === 'number' ? a.idle : Math.PI, phase: Math.random() * 6, lastT: t, speed: 0 });
      const tr = p?.actors[a.id];
      let x = s.x; let z = s.z; let act = null; let idle = a.idle;
      if (tr) { keyPos(tr.keys, t, tmp); [x, z] = tmp; act = activeAct(tr.acts, t); idle = tr.idle ?? a.idle; }
      // Batters: the one at the striker's end takes stance and stands side-on.
      if (a.kind === 'batter') idle = near(x, z, STRIKER_SPOT, 1.2) ? -Math.PI / 2 : Math.PI;
      const moved = Math.hypot(x - s.x, z - s.z); const simDt = t - s.lastT;
      if (simDt > 1e-5) s.speed = moved / simDt; else s.speed *= 0.9; // paused or between balls: settle into the idle pose
      s.phase += moved * 2.4;
      let want = s.yaw;
      if (s.speed > 0.8 && moved > 1e-4) want = Math.atan2(x - s.x, z - s.z);
      else if (idle === 'ball') { const b = rt.ballVisible ? rt.ballPos : [STRIKER_SPOT[0], 0, STRIKER_SPOT[1]]; want = Math.atan2(b[0] - x, b[2] - z); }
      else want = idle;
      s.yaw = turn(s.yaw, want, 1 - Math.exp(-dt * 9));
      r.root.position.set(x, 0, z); r.root.rotation.y = s.yaw;
      const stance = a.kind === 'batter' && near(x, z, STRIKER_SPOT, 0.6) && s.speed < 0.3;
      applyPose(r, { act, speed: s.speed, phase: s.phase, clock: rt.clock, kind: a.kind, stance });
      rt.hands[a.id] = [x + Math.sin(s.yaw) * 0.35, act?.name === 'catch' ? 2.0 : 1.2, z + Math.cos(s.yaw) * 0.35];
      s.x = x; s.z = z; s.lastT = t;
    }
  });

  if (!snap) return null;
  const nameOf = (id) => (id === 'A' || id === 'B' ? slots?.[id] : id.startsWith('ump') ? 'Umpire' : field?.[id]);
  const pname = (pl) => (typeof pl === 'string' ? pl : pl.name);
  const teamOf = (name) => Object.values(rt.teams || {}).find((tm) => tm.players.some((pl) => pname(pl) === name));
  return ACTORS.map((a) => {
    const name = nameOf(a.id) || ''; const team = teamOf(name);
    const kit = a.kind === 'batter' ? snap.bat : snap.bowl; const colour = kit.shirt || kit.colour;
    const badge = rt.sponsorBadges?.[kit.id] || null;
    const number = team ? team.players.findIndex((pl) => pname(pl) === name) + 1 : 0;
    const show = camera === 'top' || hovered === a.id;
    return (
      <Figure key={a.id} kind={a.kind} colour={colour} pants={kit.pants} trim={kit.trim} badge={badge} number={number} skin={a.id.length + number} rigRef={rigs[a.id]}
        onOver={(e) => { e.stopPropagation(); store.set({ hovered: a.id }); }} onOut={() => store.get().hovered === a.id && store.set({ hovered: null })}>
        {show && (
          <Html position={[0, 2.25, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded-lg bg-[#050913]/85 px-2 py-0.5 text-[11px] leading-tight text-white ring-1 ring-white/15 text-center">
              <b>{name}</b>{number ? <span className="text-white/60"> #{number}</span> : null}<br /><span className="text-[#2ef2a4]">{a.id === 'A' || a.id === 'B' ? (near(...(live.current[a.id] ? [live.current[a.id].x, live.current[a.id].z] : a.home), STRIKER_SPOT, 1.5) ? 'Striker' : 'Non-striker') : a.label}</span>
            </div>
          </Html>)}
      </Figure>);
  });
}
