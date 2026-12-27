// All 15 people on the field. One animation loop moves them along the current ball's timeline.
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { STRIKER_SPOT } from '../constants.js';
import { kitOf } from '../engine/kits.js';
import { ACTORS, near, step, whoIs } from '../engine/motion.js';
import { rt, store, useUi } from '../store.js';
import Figure, { applyPose } from './Figure.jsx';

export default function Players() {
  const snap = useUi((u) => u.snap); const field = useUi((u) => u.field); const slots = useUi((u) => u.slots);
  const camera = useUi((u) => u.camera); const hovered = useUi((u) => u.hovered);
  const rigs = useMemo(() => Object.fromEntries(ACTORS.map((a) => [a.id, {}])), []);
  const live = useRef({});

  useFrame((_, dt) => {
    for (const a of ACTORS) {
      const r = rigs[a.id]; if (!r.root) continue;
      const s = step(a, live.current, dt);
      r.root.position.set(s.x, 0, s.z); r.root.rotation.y = s.yaw;
      applyPose(r, { act: s.act, speed: s.speed, phase: s.phase, clock: rt.clock, kind: a.kind, stance: s.stance });
    }
  });

  if (!snap) return null;
  return ACTORS.map((a) => {
    const { name, number } = whoIs(a.id, field, slots);
    const team = a.kind === 'batter' ? snap.bat : snap.bowl; const badge = rt.sponsorBadges?.[team.id] || null;
    const show = camera === 'top' || hovered === a.id;
    return (
      <Figure key={a.id} kind={a.kind} kit={kitOf(team)} badge={badge} name={name} number={number} skin={a.id.length + number} rigRef={rigs[a.id]}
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
