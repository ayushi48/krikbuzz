// The ball (drawn bigger than real so it can be seen from the broadcast camera) and both sets of stumps.
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { HALF_PITCH } from '../constants.js';
import { ballAt } from '../engine/timeline.js';
import { rt } from '../store.js';
import { glowTexture } from './textures.js';

export function Ball() {
  const ref = useRef(); const glow = useMemo(() => glowTexture(), []); const tmp = useMemo(() => [0, 0, 0], []);
  useFrame(() => {
    const p = rt.play; let vis = false;
    if (p && rt.t >= p.release && rt.t < p.hideBall) {
      const pos = ballAt(p.seg, rt.t, (id) => rt.hands?.[id] || [0, 1, 0], tmp);
      if (pos) { ref.current.position.set(pos[0], Math.max(0.12, pos[1]), pos[2]); vis = true; rt.ballPos = [pos[0], pos[1], pos[2]]; }
    }
    ref.current.visible = vis; rt.ballVisible = vis;
  });
  return (
    <group ref={ref} visible={false}>
      <mesh castShadow><sphereGeometry args={[0.12, 16, 12]} /><meshStandardMaterial color="#fbfbf5" emissive="#ffffff" emissiveIntensity={0.35} roughness={0.4} /></mesh>
      <sprite scale={[0.9, 0.9, 1]}><spriteMaterial map={glow} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>);
}

const stumpGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.71, 8);
const bailGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.11, 6);
const stumpMat = new THREE.MeshStandardMaterial({ color: '#f1e6c8', roughness: 0.5 });
const X = [-0.11, 0, 0.11];

// One set of stumps. When the timeline says they are hit, they tilt back, one flies, and the bails spin away.
function StumpSet({ end }) {
  const z = end === 'striker' ? -HALF_PITCH : HALF_PITCH; const away = end === 'striker' ? -1 : 1;
  const stumps = useRef([]); const bails = useRef([]);
  const spin = useMemo(() => [[Math.random() - 0.5, 3.6, 2.4], [Math.random() - 0.5, 4.2, 2.0]].map(([sx, vy, vz]) => ({ sx, vy, vz })), []);
  useFrame(() => {
    const hit = rt.play?.stumps?.[end]; const dt = hit != null && rt.t >= hit ? rt.t - hit : -1;
    stumps.current.forEach((s, i) => {
      if (!s) return; const k = dt < 0 ? 0 : Math.min(1, dt * 3.2);
      s.rotation.set(away * k * [0.9, 1.25, 0.7][i], 0, [0.45, 0, -0.5][i] * k);
      s.position.set(X[i] + (i === 1 ? 0 : 0), 0, i === 1 && dt > 0 ? away * Math.min(1.4, dt * 3) : 0);
    });
    bails.current.forEach((b, i) => {
      if (!b) return; const sp = spin[i];
      if (dt < 0) { b.position.set(i ? 0.055 : -0.055, 0.725, 0); b.rotation.set(0, 0, Math.PI / 2); return; }
      const tt = Math.min(dt, 1.6); const y = 0.725 + sp.vy * tt - 4.9 * tt * tt;
      b.position.set((i ? 0.055 : -0.055) + sp.sx * tt * 2, Math.max(0.02, y), away * sp.vz * tt); b.rotation.set(tt * 14, tt * 9, Math.PI / 2 + tt * 11);
    });
  });
  return (
    <group position={[0, 0.03, z]}>
      {X.map((x, i) => <group key={i} ref={(el) => { stumps.current[i] = el; }} position={[x, 0, 0]}><mesh geometry={stumpGeo} material={stumpMat} position={[0, 0.355, 0]} castShadow /></group>)}
      {[0, 1].map((i) => <mesh key={i} ref={(el) => { bails.current[i] = el; }} geometry={bailGeo} material={stumpMat} castShadow />)}
    </group>);
}
export const Stumps = () => <><StumpSet end="striker" /><StumpSet end="bowler" /></>;
