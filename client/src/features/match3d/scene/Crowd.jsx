// Thousands of fans in one InstancedMesh (one draw call). They never move on the CPU: a few lines added to the
// vertex shader make them stand, jump, raise their arms and run the Mexican wave, driven by 4 numbers per frame.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STAND_H, STAND_R0, STAND_R1 } from '../constants.js';
import { rt, useUi } from '../store.js';
import { GAP } from './Stadium.jsx';

const STEPS = 14; const DEPTH = (STAND_R1 - STAND_R0) / STEPS;
const inGap = (a) => { const m = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return m < GAP + 0.02 || m > Math.PI * 2 - GAP - 0.02 || Math.abs(m - Math.PI) < GAP + 0.02; };

// One fan: body, head and two arms. Arm vertices are marked so the shader can lift them.
function fanGeometry() {
  const tag = (g, arm) => { g.setAttribute('aArm', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(arm), 1)); return g; };
  const body = tag(new THREE.BoxGeometry(0.5, 0.75, 0.32).translate(0, 0.55, 0), 0);
  const head = tag(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 1.1, 0), 0);
  const armL = tag(new THREE.BoxGeometry(0.12, 0.55, 0.12).translate(-0.32, 0.6, 0), 1);
  const armR = tag(new THREE.BoxGeometry(0.12, 0.55, 0.12).translate(0.32, 0.6, 0), 1);
  return mergeGeometries([body, head, armL, armR]);
}

// Seats on every step of the stands, except the sight-screen gaps; about 1 in 9 is empty.
function seats() {
  const out = [];
  for (let i = 0; i < STEPS; i += 1) {
    const r = STAND_R0 + i * DEPTH + DEPTH * 0.45; const y = 1 + (STAND_H * i) / STEPS; const n = Math.floor((Math.PI * 2 * r) / 0.95);
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2 + (i % 2) * 0.004;
      if (inGap(a) || Math.random() < 0.11) continue;
      out.push({ a, r: r + (Math.random() - 0.5) * 0.25, y });
    }
  }
  return out;
}

const CROWD_COLOURS = ['#f4f7ff', '#ffc83d', '#ff3358', '#2ef2a4', '#38bdf8', '#fb923c', '#7c5cff', '#1d2333', '#e8e8e8', '#14532d'];

export default function Crowd() {
  const snap = useUi((u) => u.snap); const level = useUi((u) => u.gfx);
  const colours = useMemo(() => [snap?.bat.colour, snap?.bowl.colour].filter(Boolean), [snap?.bat.colour, snap?.bowl.colour]);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uExcite: { value: 0 }, uWave: { value: -99 } }), []);

  const mesh = useMemo(() => {
    const share = { 3: 1, 2: 0.55, 1: 0.2 }[level] ?? 1; const list = seats().filter(() => Math.random() < share); const geo = fanGeometry();
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from(list, () => Math.random()), 1));
    geo.setAttribute('aAngle', new THREE.InstancedBufferAttribute(Float32Array.from(list, (s) => ((s.a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)), 1));
    const mat = new THREE.MeshLambertMaterial();
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aSeed; attribute float aAngle; attribute float aArm;
          uniform float uTime; uniform float uExcite; uniform float uWave;`)
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
          float keen = step(0.3, fract(aSeed * 13.7));                 // most fans react, a few stay seated
          float hype = uExcite * keen;
          float jump = hype * max(0.0, sin(uTime * 9.0 + aSeed * 40.0)) * 0.5;
          float front = (uTime - uWave) * 1.5;                          // the wave goes once round the ground
          float waveUp = (front > 0.0 && front < 7.5) ? exp(-pow((front - aAngle) / 0.22, 2.0)) : 0.0;
          float stand = max(waveUp, smoothstep(0.25, 0.6, hype)) * 0.35;
          float arms = max(waveUp, hype);
          transformed.y += stand + jump + aArm * arms * 0.6;
          transformed.x += aArm * sin(uTime * 7.0 + aSeed * 20.0) * 0.18 * hype;
          transformed.y += sin(uTime * 1.3 + aSeed * 30.0) * 0.015;     // a little fidgeting`);
    };
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    const o = new THREE.Object3D();
    list.forEach((s, i) => {
      o.position.set(Math.sin(s.a) * s.r, s.y, Math.cos(s.a) * s.r); o.rotation.set(0, s.a + Math.PI, 0);
      const k = (level === 1 ? 1.5 : 0.92) + Math.random() * 0.16; o.scale.set(k, k, k); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.frustumCulled = false; // the shader moves vertices, so the CPU bounds are not exact
    return m;
  }, [uniforms, level]);
  useEffect(() => () => { mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }, [mesh]);

  // Shirt colours: about half the crowd wears a team colour.
  useMemo(() => {
    const c = new THREE.Color();
    for (let i = 0; i < mesh.count; i += 1) {
      const pick = Math.random() < 0.5 && colours.length ? colours[i % colours.length] : CROWD_COLOURS[(i * 7919) % CROWD_COLOURS.length];
      c.set(pick).multiplyScalar(0.75 + Math.random() * 0.35); mesh.setColorAt(i, c);
    }
    mesh.instanceColor.needsUpdate = true;
  }, [mesh, colours]);

  useFrame(() => { uniforms.uTime.value = rt.clock; uniforms.uExcite.value = rt.excite; uniforms.uWave.value = rt.waveAt; });
  return <><primitive object={mesh} />{level > 1 && <Flags colours={colours} />}</>;
}

// Flags waved in the stands (a shader ripples the cloth).
function Flags({ colours }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uExcite: { value: 0 } }), []);
  const items = useMemo(() => Array.from({ length: 70 }, (_, i) => {
    let a; do a = Math.random() * Math.PI * 2; while (inGap(a));
    const step = Math.floor(Math.random() * STEPS); const r = STAND_R0 + step * DEPTH + DEPTH * 0.7;
    return { a, r, y: 1 + (STAND_H * step) / STEPS, i };
  }), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(1.6, 1, 8, 2).translate(0.8, 0, 0), []);
  const pole = useMemo(() => new THREE.CylinderGeometry(0.03, 0.03, 2.4, 4).translate(0, 1.2, 0), []);
  const mats = useMemo(() => (colours.length ? colours : ['#2ef2a4']).concat('#ffc83d').map((col) => {
    const m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uExcite;')
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
          float k = position.x / 1.6;
          transformed.z += sin(position.x * 3.5 - uTime * (5.0 + uExcite * 6.0)) * 0.22 * k;
          transformed.y -= (1.0 - uExcite) * 0.25 * k * k;`);
    };
    return m;
  }), [colours, uniforms]);
  const poleMat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#cccccc' }), []);
  useFrame(() => { uniforms.uTime.value = rt.clock; uniforms.uExcite.value = Math.min(1, rt.excite * 1.4); });
  return items.map((f) => (
    <group key={f.i} position={[Math.sin(f.a) * f.r, f.y, Math.cos(f.a) * f.r]} rotation={[0, f.a + Math.PI / 2 + Math.sin(f.i) * 0.6, 0]}>
      <mesh geometry={pole} material={poleMat} />
      <mesh geometry={geo} material={mats[f.i % mats.length]} position={[0, 1.9, 0]} />
    </group>));
}
