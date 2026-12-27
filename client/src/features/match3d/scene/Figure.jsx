// A low-poly cricketer or umpire built from capsules, boxes and spheres, with joints the poses below can bend.
// The figure faces +z. Joints: body (lean, dive, jump), torso (twist), legs at the hips, arms at the shoulders.
import { useMemo } from 'react';
import * as THREE from 'three';
import { surname } from '../engine/kits.js';
import { useUi } from '../store.js';
import { jerseyTexture, stripeTexture } from './textures.js';

// Geometry is shared by every figure.
const G = {
  leg: new THREE.CapsuleGeometry(0.08, 0.7, 4, 8), arm: new THREE.CapsuleGeometry(0.05, 0.62, 4, 8), sleeve: new THREE.CylinderGeometry(0.078, 0.088, 0.34, 10), cuff: new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10),
  torso: new THREE.BoxGeometry(0.44, 0.6, 0.25), head: new THREE.SphereGeometry(0.13, 14, 10), hand: new THREE.SphereGeometry(0.055, 8, 6),
  glove: new THREE.SphereGeometry(0.09, 8, 6), shoe: new THREE.BoxGeometry(0.11, 0.07, 0.26), pad: new THREE.BoxGeometry(0.2, 0.52, 0.2),
  blade: new THREE.BoxGeometry(0.11, 0.58, 0.045), handle: new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6),
  helmet: new THREE.SphereGeometry(0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), grille: new THREE.BoxGeometry(0.2, 0.13, 0.02),
  brim: new THREE.CylinderGeometry(0.25, 0.25, 0.015, 16), cap: new THREE.CylinderGeometry(0.13, 0.145, 0.1, 12), peak: new THREE.BoxGeometry(0.2, 0.02, 0.14), collar: new THREE.CylinderGeometry(0.1, 0.12, 0.06, 10), blob: new THREE.CircleGeometry(0.45, 16),
  belt: new THREE.BoxGeometry(0.45, 0.08, 0.26), chest: new THREE.PlaneGeometry(0.3, 0.12),
};
const M = { skin: ['#8d5a3b', '#a8714a', '#6e4429', '#c58c5e'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })),
  white: new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.7 }), black: new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.8 }),
  bat: new THREE.MeshStandardMaterial({ color: '#e8cf99', roughness: 0.6 }), grip: new THREE.MeshStandardMaterial({ color: '#202020' }),
  blob: new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false }), grille: new THREE.MeshStandardMaterial({ color: '#9aa3b5', metalness: 0.7, roughness: 0.3 }),
  glove: new THREE.MeshStandardMaterial({ color: '#f0f0f0' }) };

// The cloth of each team, shared by its players.
const clothes = new Map();
function clothesOf(kit) {
  if (!clothes.has(kit.key)) {
    const plain = (color, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });
    clothes.set(kit.key, { shirt: plain(kit.shirt), trim: plain(kit.trim), side: new THREE.MeshStandardMaterial({ map: stripeTexture(kit.shirt, kit.trim), roughness: 0.75 }), cap: plain(kit.cap, 0.5), pads: plain(kit.pads), front: new THREE.MeshStandardMaterial({ map: jerseyTexture(kit), roughness: 0.75 }),
      trousers: new THREE.MeshStandardMaterial({ map: stripeTexture(kit.pants, kit.trim), roughness: 0.8 }) });
  }
  return clothes.get(kit.key);
}

/**
 * kind: 'fielder' | 'keeper' | 'bowler' | 'batter' | 'umpire'
 * kit: what the team wears (engine/kits.js). The name and number go on the back.
 * rigRef receives { root, body, torso, legL, legR, armL, armR } for the animation loop.
 */
export default function Figure({ kind, kit, badge, name = '', number = 0, skin = 0, rigRef, onOver, onOut, children }) {
  const umpire = kind === 'umpire'; const c = umpire ? null : clothesOf(kit); const shadows = useUi((u) => u.gfx) === 3;
  const shirt = umpire ? M.white : c.shirt; const trousers = umpire ? M.black : c.trousers;
  // The six sides of the body: right, left, top, bottom, front, back.
  const body = useMemo(() => {
    if (umpire) return M.white;
    const back = new THREE.MeshStandardMaterial({ map: jerseyTexture(kit, { name: surname(name), number }), roughness: 0.75 });
    const side = kit.whites ? c.shirt : c.side; return [side, side, c.shirt, c.shirt, c.front, back];
  }, [umpire, kit, c, name, number]);
  // The shirt sponsor on the chest (Match Centre only): a small canvas badge.
  const chest = useMemo(() => (umpire || !badge ? null : new THREE.MeshBasicMaterial({ map: badge, toneMapped: false })), [umpire, badge]);
  const skinMat = M.skin[skin % M.skin.length]; const padded = kind === 'batter' || kind === 'keeper';
  const set = (name) => (el) => { if (el && rigRef) rigRef[name] = el; };

  const leg = (side) => (
    <group ref={set(side < 0 ? 'legR' : 'legL')} position={[0.12 * side, 0.92, 0]}>
      <mesh geometry={G.leg} material={trousers} position={[0, -0.43, 0]} castShadow />
      {padded && <mesh geometry={G.pad} material={c.pads} position={[0, -0.6, 0.02]} castShadow />}
      <mesh geometry={G.shoe} material={kind === 'umpire' ? M.black : M.white} position={[0, -0.88, 0.05]} />
    </group>);
  const arm = (side) => (
    <group ref={set(side < 0 ? 'armR' : 'armL')} position={[0.29 * side, 0.56, 0]}>
      <mesh geometry={G.arm} material={umpire ? M.white : skinMat} position={[0, -0.37, 0]} castShadow />
      <mesh geometry={G.sleeve} material={shirt} position={[0, -0.15, 0]} castShadow />
      {!umpire && <mesh geometry={G.cuff} material={c.trim} position={[0, -0.32, 0]} />}
      <mesh geometry={padded ? G.glove : G.hand} material={padded ? M.glove : skinMat} position={[0, -0.76, 0]} />
      {kind === 'batter' && side < 0 && (
        <group position={[0, -0.76, 0.02]}>
          <mesh geometry={G.handle} material={M.grip} position={[0, -0.12, 0]} />
          <mesh geometry={G.blade} material={M.bat} position={[0, -0.55, 0.01]} castShadow />
        </group>)}
    </group>);

  return (
    <group ref={set('root')} onPointerOver={onOver} onPointerOut={onOut}>
      {!shadows && <mesh geometry={G.blob} material={M.blob} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} />}
      <group ref={set('body')}>
        {leg(1)}{leg(-1)}
        <group ref={set('torso')} position={[0, 0.92, 0]}>
          <mesh geometry={G.belt} material={trousers} position={[0, 0.02, 0]} />
          <mesh geometry={G.torso} material={body} position={[0, 0.32, 0]} castShadow />
          {!umpire && <mesh geometry={G.collar} material={c.trim} position={[0, 0.63, 0]} />}
          {chest && <mesh geometry={G.chest} material={chest} position={[0, 0.3, 0.128]} />}
          <group position={[0, 0.76, 0]}>
            <mesh geometry={G.head} material={skinMat} castShadow />
            {kind === 'batter' && <><mesh geometry={G.helmet} material={c.cap} position={[0, 0.02, -0.01]} /><mesh geometry={G.grille} material={M.grille} position={[0, -0.04, 0.14]} /></>}
            {kind === 'umpire' && <><mesh geometry={G.brim} material={M.white} position={[0, 0.07, 0]} /><mesh geometry={G.cap} material={M.white} position={[0, 0.12, 0]} /></>}
            {(kind === 'fielder' || kind === 'bowler' || kind === 'keeper') && <><mesh geometry={G.cap} material={c.cap} position={[0, 0.1, 0]} scale={[1, 0.8, 1]} /><mesh geometry={G.peak} material={c.trim} position={[0, 0.07, 0.17]} /></>}
          </group>
          {arm(1)}{arm(-1)}
        </group>
      </group>
      {children}
    </group>
  );
}

// ---------------- Poses ----------------
// Samples 5 evenly spaced keyframes at progress u (0..1).
const kf = (k, u) => { const x = Math.min(0.9999, Math.max(0, u)) * (k.length - 1); const i = Math.floor(x); return k[i] + (k[i + 1] - k[i]) * (x - i); };
const SWINGS = {
  //       arms forward/up (x)            torso twist (y)               body lean
  drive: { arm: [-0.6, -2.3, -0.3, -2.5, -2.4], tw: [0, 0.55, -0.2, -0.9, -0.85], lean: [0.2, 0.15, 0.35, 0.2, 0.2] },
  loft: { arm: [-0.6, -2.6, -0.4, -3.0, -2.9], tw: [0, 0.65, -0.4, -1.3, -1.2], lean: [0.2, 0.1, 0.25, 0.0, 0.05] },
  cut: { arm: [-0.6, -2.2, -1.2, -1.9, -1.8], tw: [0, 0.4, 0.9, 0.6, 0.5], lean: [0.2, 0.1, 0.3, 0.25, 0.2] },
  push: { arm: [-0.6, -1.4, -0.6, -0.9, -0.8], tw: [0, 0.25, -0.1, -0.25, -0.2], lean: [0.2, 0.25, 0.4, 0.35, 0.3] },
  defend: { arm: [-0.6, -1.2, -0.75, -0.8, -0.75], tw: [0, 0.2, 0, -0.05, 0], lean: [0.2, 0.3, 0.45, 0.45, 0.4] },
  leave: { arm: [-0.6, -2.6, -2.7, -2.6, -1.2], tw: [0, 0.2, 0.25, 0.2, 0.05], lean: [0.2, 0.1, 0.05, 0.05, 0.15] },
  miss: { arm: [-0.6, -2.4, -0.2, -2.0, -1.6], tw: [0, 0.6, -0.3, -0.8, -0.6], lean: [0.2, 0.15, 0.4, 0.25, 0.2] },
  pad: { arm: [-0.6, -1.0, -0.9, -0.9, -0.8], tw: [0, 0.1, 0.1, 0.1, 0.1], lean: [0.2, 0.3, 0.35, 0.3, 0.3] },
};
const up = (u, k = 0.18) => Math.min(1, u / k); // ease a signal in

export function applyPose(r, { act, speed, phase, clock, kind, stance }) {
  if (!r.root) return;
  r.body.position.y = 0; r.body.rotation.set(0, 0, 0); r.torso.rotation.set(0, 0, 0);
  r.legL.rotation.set(0, 0, 0); r.legR.rotation.set(0, 0, 0); r.armL.rotation.set(0, 0, 0.1); r.armR.rotation.set(0, 0, -0.1);

  // Walking and running
  if (speed > 0.3) {
    const a = Math.min(1, speed / 6.5); const s = Math.sin(phase);
    r.legL.rotation.x = 0.9 * a * s; r.legR.rotation.x = -0.9 * a * s;
    r.armL.rotation.x = -0.75 * a * s; r.armR.rotation.x = 0.75 * a * s;
    r.body.rotation.x = 0.2 * a; r.body.position.y = Math.abs(Math.cos(phase)) * 0.07 * a;
  } else if (!act) {
    if (stance) { r.body.rotation.x = 0.22; r.legL.rotation.z = 0.12; r.legR.rotation.z = -0.12; r.armL.rotation.set(-0.6, 0, -0.35); r.armR.rotation.set(-0.6, 0, 0.35); }
    else if (kind === 'umpire') { r.armL.rotation.set(-0.45, 0, -0.35); r.armR.rotation.set(-0.45, 0, 0.35); }
    else { r.body.position.y = Math.sin(clock * 1.7 + phase) * 0.006; }
  }
  if (!act) return;
  const { name, u, x } = act;
  switch (name) {
    case 'ready': r.body.position.y = -0.1; r.body.rotation.x = 0.35; r.legL.rotation.z = 0.2; r.legR.rotation.z = -0.2; r.armL.rotation.x = -0.6; r.armR.rotation.x = -0.6; break;
    case 'keeper': r.body.position.y = -0.38; r.body.rotation.x = 0.55; r.legL.rotation.set(-0.7, 0, 0.35); r.legR.rotation.set(-0.7, 0, -0.35); r.armL.rotation.x = -1.2; r.armR.rotation.x = -1.2; break;
    case 'gather': r.body.position.y = -0.15; r.body.rotation.x = 0.35; r.armL.rotation.x = -1.4; r.armR.rotation.x = -1.4; break;
    case 'catch': r.armL.rotation.x = -2.3 - 0.3 * Math.sin(u * 3); r.armR.rotation.x = -2.3 - 0.3 * Math.sin(u * 3); r.body.position.y = 0.12 * Math.sin(Math.min(1, u * 2) * Math.PI); break;
    case 'dive': case 'slide': {
      const d = x || 1; const k = Math.min(1, u * 3.5);
      r.body.rotation.z = -d * k * (name === 'dive' ? 1.35 : 1.1); r.body.position.y = name === 'dive' ? 0.25 * Math.sin(k * Math.PI) : -0.2 * k;
      r.armL.rotation.x = -2.9; r.armR.rotation.x = -2.9; r.legL.rotation.x = 0.3; break; }
    case 'pickup': r.body.rotation.x = 1.0 * Math.sin(Math.min(1, u) * Math.PI); r.armR.rotation.x = -1.3; break;
    case 'throw': r.armR.rotation.x = 1.0 - kf([0, 0.3, 1.4, 4.0, 4.2], u); r.torso.rotation.y = kf([0, 0.5, 0.2, -0.5, -0.4], u); r.armL.rotation.x = -1.2; break;
    case 'bowl': r.armR.rotation.x = u * Math.PI * 2; r.armL.rotation.x = -2.8 * (1 - u); r.body.rotation.x = 0.35 * Math.sin(u * Math.PI); break;
    case 'appeal': case 'celebrate': {
      const w = Math.sin(clock * (name === 'appeal' ? 4 : 11)); r.armL.rotation.set(-3.0, 0, 0.3 + 0.2 * w); r.armR.rotation.set(-3.0, 0, -0.3 - 0.2 * w);
      r.body.position.y = Math.abs(Math.sin(clock * 8)) * (name === 'celebrate' ? 0.28 : 0.1); break; }
    case 'admire': r.armL.rotation.x = -2.1; r.armR.rotation.x = -2.1; r.torso.rotation.y = -0.6; break;
    case 'dejected': r.body.rotation.x = 0.28; r.armL.rotation.x = 0.15; r.armR.rotation.x = 0.15; break;
    case 'lookUp': r.body.rotation.x = -0.25; r.armL.rotation.x = -1.6; r.armR.rotation.x = -1.6; break;
    case 'stump': r.body.position.y = -0.2; r.body.rotation.x = 0.4; r.armL.rotation.x = r.armR.rotation.x = kf([-1.2, -1.9, -0.4, -0.5, -0.6], u); break;
    case 'signal-out': r.armR.rotation.set(-3.05 * up(u), 0, 0); break;
    case 'signal-six': r.armR.rotation.set(-3.05 * up(u), 0, -0.15); r.armL.rotation.set(-3.05 * up(u), 0, 0.15); break;
    case 'signal-four': r.armR.rotation.set(-1.2 * up(u) + 0.9 * Math.sin(clock * 7) * up(u, 0.3), 0, -1.45 * up(u)); break;
    case 'signal-noball': r.armR.rotation.set(0, 0, -1.55 * up(u)); break;
    case 'signal-wide': r.armR.rotation.set(0, 0, -1.55 * up(u)); r.armL.rotation.set(0, 0, 1.55 * up(u)); break;
    default: {
      const s = SWINGS[name]; if (!s) break;
      const a = kf(s.arm, u); r.armL.rotation.set(a, 0, -0.3); r.armR.rotation.set(a, 0, 0.3);
      r.torso.rotation.y = kf(s.tw, u); r.body.rotation.x = kf(s.lean, u); r.legL.rotation.z = 0.12; r.legR.rotation.z = -0.12;
      if (name === 'pad' || name === 'defend') r.legL.rotation.x = -0.45 * Math.min(1, u * 3);
    }
  }
}
