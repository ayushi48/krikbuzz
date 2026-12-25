// The ground and the bowl around it: grass with mowing stripes, pitch and creases, rope, 30-yard circle,
// advertising boards, sight screens, tiered stands with roofs, and the four floodlight towers.
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { GROUND_R, HALF_PITCH, ROPE_R, STAND_H, STAND_R0, STAND_R1 } from '../constants.js';
import { useUi } from '../store.js';
import { adTextures, glowTexture, grassTexture, lampTexture, ledStripTexture, paintedLogoTexture, pitchTexture } from './textures.js';

// The two gaps in the stands are behind the bowler's arm at each end, where the sight screens stand.
export const GAP = 0.2;
const flat = [-Math.PI / 2, 0, 0];

function Line({ x = 0, z, w, d = 0.06 }) {
  return <mesh rotation={flat} position={[x, 0.025, z]}><planeGeometry args={[w, d]} /><meshBasicMaterial color="#f8f8f2" /></mesh>;
}

function Creases() {
  const out = [];
  for (const s of [-1, 1]) {
    const bowling = s * HALF_PITCH; const popping = s * (HALF_PITCH - 1.22);
    out.push(<Line key={`b${s}`} z={bowling} w={2.64} />, <Line key={`p${s}`} z={popping} w={3.66} />);
    for (const x of [-1.32, 1.32]) out.push(<mesh key={`r${s}${x}`} rotation={flat} position={[x, 0.025, s * (HALF_PITCH - 0.2)]}><planeGeometry args={[0.06, 2.44]} /><meshBasicMaterial color="#f8f8f2" /></mesh>);
  }
  return out;
}

function Ground() {
  const grass = useMemo(() => grassTexture(), []); const pitch = useMemo(() => pitchTexture(), []);
  return (
    <group>
      <mesh rotation={flat} receiveShadow><circleGeometry args={[GROUND_R + 2, 96]} /><meshStandardMaterial map={grass} roughness={0.95} /></mesh>
      <mesh rotation={flat} position={[0, 0.012, 0]} receiveShadow><planeGeometry args={[3.05, 24]} /><meshStandardMaterial map={pitch} roughness={0.9} /></mesh>
      <Creases />
      {/* 30-yard circle */}
      <mesh rotation={flat} position={[0, 0.02, 0]}><ringGeometry args={[27.3, 27.5, 128]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.55} /></mesh>
      {/* Boundary rope */}
      <mesh rotation={flat} position={[0, 0.1, 0]}><torusGeometry args={[ROPE_R, 0.12, 6, 160]} /><meshStandardMaterial color="#f4f4f4" emissive="#444" /></mesh>
    </group>);
}

// Advertising boards just outside the rope, all facing the middle.
// With `ads` (the Match Centre's sponsors) they are LED boards: one long strip of logos scrolls round the ground.
function AdBoards({ ads }) {
  const r = ROPE_R + 2.6; const n = 60;
  const geo = useMemo(() => new THREE.BoxGeometry((2 * Math.PI * r) / n - 0.15, 0.9, 0.12), [r]);
  const { mats, textures } = useMemo(() => {
    if (!ads?.length) { const tex = adTextures(); return { mats: tex.map((t) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), textures: [] }; }
    const strip = ledStripTexture(ads); const k = ads.length; const out = [];
    for (let i = 0; i < k; i += 1) { const t = strip.clone(); t.repeat.set(1 / k, 1); t.offset.x = i / k; t.needsUpdate = true; out.push(t); }
    return { mats: out.map((t) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false })), textures: out };
  }, [ads]);
  useFrame((_, dt) => { for (const t of textures) t.offset.x = (t.offset.x + dt * 0.035) % 1; });
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return <mesh key={i} geometry={geo} material={mats[i % mats.length]} position={[Math.sin(a) * r, 0.45, Math.cos(a) * r]} rotation={[0, a + Math.PI, 0]} />;
  });
}

// A sponsor's name painted on the grass either side of the pitch, readable from the broadcast camera.
function GrassLogo({ logo }) {
  const tex = useMemo(() => (logo ? paintedLogoTexture(logo) : null), [logo]);
  if (!tex) return null;
  return [-1, 1].map((sx) => (
    <mesh key={sx} rotation={flat} position={[sx * 4.7, 0.022, 0]}>
      <planeGeometry args={[4.4, 1.4]} /><meshBasicMaterial map={tex} transparent opacity={0.6} depthWrite={false} />
    </mesh>));
}

// Tiered stands: a stepped profile spun around the ground, in two halves either side of the sight screens.
function Stands() {
  const geos = useMemo(() => {
    const pts = [new THREE.Vector2(STAND_R0 - 0.5, 0), new THREE.Vector2(STAND_R0 - 0.5, 1.4)];
    const steps = 14;
    for (let i = 0; i <= steps; i += 1) {
      const r = STAND_R0 + ((STAND_R1 - STAND_R0) * i) / steps; const y = 1 + (STAND_H * i) / steps;
      pts.push(new THREE.Vector2(r, y), new THREE.Vector2(r + (STAND_R1 - STAND_R0) / steps, y));
    }
    pts.push(new THREE.Vector2(STAND_R1 + 2.5, STAND_H + 3.5), new THREE.Vector2(STAND_R1 + 2.5, 0));
    const roof = [new THREE.Vector2(STAND_R1 + 3, STAND_H + 11), new THREE.Vector2(STAND_R0 + 12, STAND_H + 13), new THREE.Vector2(STAND_R0 + 12, STAND_H + 12.4), new THREE.Vector2(STAND_R1 + 3, STAND_H + 10.3)];
    const halves = [[GAP, Math.PI - 2 * GAP], [Math.PI + GAP, Math.PI - 2 * GAP]];
    return halves.map(([s, l]) => ({ bowl: new THREE.LatheGeometry(pts, 72, s, l), roof: new THREE.LatheGeometry(roof, 72, s, l) }));
  }, []);
  const columns = useMemo(() => {
    const out = [];
    for (let i = 0; i < 32; i += 1) {
      const a = (i / 32) * Math.PI * 2 + 0.1;
      if (Math.abs(Math.sin(a)) < Math.sin(GAP + 0.05)) continue; // no columns in the sight-screen gaps
      out.push([Math.sin(a) * (STAND_R1 + 2.8), Math.cos(a) * (STAND_R1 + 2.8)]);
    }
    return out;
  }, []);
  return (
    <group>
      {geos.map((g, i) => (
        <group key={i}>
          <mesh geometry={g.bowl} receiveShadow><meshStandardMaterial color="#3a4256" roughness={0.9} side={THREE.DoubleSide} /></mesh>
          <mesh geometry={g.roof}><meshStandardMaterial color="#d9dee8" roughness={0.5} metalness={0.3} side={THREE.DoubleSide} /></mesh>
        </group>))}
      {columns.map(([x, z], i) => <mesh key={i} position={[x, (STAND_H + 11) / 2, z]}><cylinderGeometry args={[0.35, 0.35, STAND_H + 11, 6]} /><meshStandardMaterial color="#9aa3b5" /></mesh>)}
    </group>);
}

// Sight screens behind each end, in the gaps of the stands.
function SightScreens({ logo }) {
  const r = STAND_R0 - 1; const w = 2 * r * Math.sin(GAP) - 1;
  const tex = useMemo(() => (logo ? paintedLogoTexture(logo, true) : null), [logo]);
  return [0, Math.PI].map((a) => (
    <group key={a} position={[Math.sin(a) * r, 0, Math.cos(a) * r]} rotation={[0, a + Math.PI, 0]}>
      <mesh position={[0, 5, 0]}><boxGeometry args={[w, 10, 0.4]} /><meshStandardMaterial color="#f2f4f8" roughness={0.8} /></mesh>
      {tex && <mesh position={[0, 8.6, 0.22]}><planeGeometry args={[w * 0.6, 1.9]} /><meshBasicMaterial map={tex} transparent toneMapped={false} /></mesh>}
      <mesh position={[0, 10.4, -0.1]}><boxGeometry args={[w + 0.6, 0.8, 0.6]} /><meshStandardMaterial color="#2a3142" /></mesh>
    </group>));
}

// Four floodlight towers. At night the lamp panels glow and a soft halo sits on each.
function Floodlights() {
  const night = useUi((u) => u.night);
  const lamp = useMemo(() => lampTexture(), []); const glow = useMemo(() => glowTexture(), []);
  const r = STAND_R1 + 6; const h = 52;
  return [0.25, 0.75, 1.25, 1.75].map((k) => {
    const a = k * Math.PI;
    return (
      <group key={k} position={[Math.sin(a) * r, 0, Math.cos(a) * r]} rotation={[0, a + Math.PI, 0]}>
        <mesh position={[0, h / 2, 0]}><cylinderGeometry args={[0.6, 1.3, h, 8]} /><meshStandardMaterial color="#8b94a8" metalness={0.5} roughness={0.5} /></mesh>
        <group position={[0, h + 3, 0]} rotation={[0.45, 0, 0]}>
          <mesh><boxGeometry args={[13, 6.5, 0.8]} /><meshStandardMaterial color="#1a1d26" /></mesh>
          <mesh position={[0, 0, 0.42]}><planeGeometry args={[12.4, 6]} /><meshBasicMaterial map={lamp} color={night ? '#ffffff' : '#777777'} toneMapped={false} /></mesh>
        </group>
        {night && <sprite position={[0, h + 3, 2]} scale={[46, 46, 1]}><spriteMaterial map={glow} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>}
      </group>);
  });
}

export default function Stadium({ ads, logo }) {
  return (
    <group>
      <Ground /><AdBoards ads={ads} /><GrassLogo logo={logo} /><Stands /><SightScreens logo={logo} /><Floodlights />
      {/* the land outside the stadium */}
      <mesh rotation={flat} position={[0, -0.05, 0]}><circleGeometry args={[420, 48]} /><meshStandardMaterial color="#1d2a22" roughness={1} /></mesh>
    </group>);
}
