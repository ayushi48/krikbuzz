// Fireworks over the stands and confetti in the air, fired by the director on a six, a wicket and the result.
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rt } from '../store.js';
import { glowTexture } from './textures.js';

const SPARKS = 900; const BURSTS = 6; const PAPER = 700;
const SIX = ['#ffc83d', '#ffffff', '#2ef2a4', '#ff9f1c']; const WICKET = ['#ff3358', '#ffffff', '#ff8fa3', '#ffc83d'];

export default function Fireworks() {
  const glow = useMemo(() => glowTexture(), []);
  const sparks = useMemo(() => ({ pos: new Float32Array(SPARKS * 3).fill(-999), vel: new Float32Array(SPARKS * 3), col: new Float32Array(SPARKS * 3), born: new Float32Array(SPARKS).fill(-99) }), []);
  const paper = useMemo(() => ({ pos: new Float32Array(PAPER * 3).fill(-999), vel: new Float32Array(PAPER * 3), col: new Float32Array(PAPER * 3) }), []);
  const sparkGeo = useRef(); const paperGeo = useRef(); const sparkMat = useRef(); const seen = useRef(rt.fireworksAt); // do not replay an old burst when the page opens again

  function launch(kind) {
    const palette = (kind === 'wicket' ? WICKET : SIX).map((c) => new THREE.Color(c)); const per = SPARKS / BURSTS;
    for (let b = 0; b < BURSTS; b += 1) {
      const a = Math.random() * Math.PI * 2; const r = 60 + Math.random() * 40; const cx = Math.sin(a) * r; const cz = Math.cos(a) * r;
      const cy = 45 + Math.random() * 25; const delay = b * 0.28 + Math.random() * 0.2; const colour = palette[b % palette.length];
      for (let k = 0; k < per; k += 1) {
        const i = b * per + k; const u = Math.random() * 2 - 1; const th = Math.random() * Math.PI * 2; const s = Math.sqrt(1 - u * u); const sp = 14 + Math.random() * 6;
        sparks.pos.set([cx, cy, cz], i * 3); sparks.vel.set([s * Math.cos(th) * sp, u * sp, s * Math.sin(th) * sp], i * 3);
        sparks.col.set([colour.r, colour.g, colour.b], i * 3); sparks.born[i] = rt.clock + delay;
      }
    }
    // Confetti falls over the near stands and the edge of the field.
    for (let i = 0; i < PAPER; i += 1) {
      const a = Math.random() * Math.PI * 2; const r = 50 + Math.random() * 45; const c = palette[i % palette.length];
      paper.pos.set([Math.sin(a) * r, 28 + Math.random() * 18, Math.cos(a) * r], i * 3);
      paper.vel.set([(Math.random() - 0.5) * 2, -2 - Math.random() * 2, (Math.random() - 0.5) * 2], i * 3); paper.col.set([c.r, c.g, c.b], i * 3);
    }
    sparkGeo.current.attributes.color.needsUpdate = true; paperGeo.current.attributes.color.needsUpdate = true;
  }

  useFrame((_, dt) => {
    if (rt.fireworksAt !== seen.current) { seen.current = rt.fireworksAt; if (rt.fireworksAt > 0) launch(rt.fireworksKind); }
    const d = Math.min(dt, 0.05); const now = rt.clock;
    for (let i = 0; i < SPARKS; i += 1) {
      const age = now - sparks.born[i]; const j = i * 3;
      if (age < 0 || age > 2.6) { if (age > 2.6) sparks.pos[j + 1] = -999; continue; }
      const drag = Math.exp(-d * 1.6);
      sparks.vel[j] *= drag; sparks.vel[j + 1] = sparks.vel[j + 1] * drag - 9.8 * d * 0.6; sparks.vel[j + 2] *= drag;
      sparks.pos[j] += sparks.vel[j] * d; sparks.pos[j + 1] += sparks.vel[j + 1] * d; sparks.pos[j + 2] += sparks.vel[j + 2] * d;
    }
    for (let i = 0; i < PAPER; i += 1) {
      const j = i * 3; if (paper.pos[j + 1] < -100) continue;
      paper.pos[j] += (paper.vel[j] + Math.sin(now * 3 + i) * 1.2) * d; paper.pos[j + 1] += paper.vel[j + 1] * d; paper.pos[j + 2] += (paper.vel[j + 2] + Math.cos(now * 2.5 + i) * 1.2) * d;
      if (paper.pos[j + 1] < 0.1) paper.pos[j + 1] = -999;
    }
    sparkGeo.current.attributes.position.needsUpdate = true; paperGeo.current.attributes.position.needsUpdate = true;
  });

  return (
    <>
      <points frustumCulled={false}>
        <bufferGeometry ref={sparkGeo}>
          <bufferAttribute attach="attributes-position" args={[sparks.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[sparks.col, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={sparkMat} map={glow} size={2.2} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      <points frustumCulled={false}>
        <bufferGeometry ref={paperGeo}>
          <bufferAttribute attach="attributes-position" args={[paper.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[paper.col, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.35} vertexColors />
      </points>
    </>);
}
