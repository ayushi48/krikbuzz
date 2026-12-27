// The 3D canvas. Everything inside is built from simple shapes; textures are drawn on canvases at runtime.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { tick } from '../director.js';
import { frameMeter, stepDown } from '../quality.js';
import { store } from '../store.js';
import { Ball, Stumps } from './BallAndStumps.jsx';
import CameraRig from './CameraRig.jsx';
import Crowd from './Crowd.jsx';
import Environment from './Environment.jsx';
import Fireworks from './Fireworks.jsx';
import Players from './Players.jsx';
import ScoreScreen from './ScoreScreen.jsx';
import Stadium from './Stadium.jsx';

// Runs the match clock. Mounted first, so every other part reads this frame's time.
function Controller() {
  const meter = useMemo(() => frameMeter(), []); const el = useThree((s) => s.gl.domElement);
  useFrame((_, dt) => { tick(Math.min(dt, 0.1)); meter(performance.now()); });
  // The graphics card gave up (driver crash, too little memory): carry on with less, or without 3D.
  useEffect(() => { const lost = (e) => { e.preventDefault(); stepDown(store.get().gfx > 1 ? 1 : 0); }; el.addEventListener('webglcontextlost', lost); return () => el.removeEventListener('webglcontextlost', lost); }, [el]);
  return null;
}
const DPR = { 3: [1, 1.5], 2: 1, 1: 0.7 };

// Above the sight screen behind the striker (in the gap of the stands), facing the broadcast camera.
const SCREEN = { position: [0, 22, -92], rotationY: 0 };

// Match Centre: Screen = its own big screen (score, ads, live replay picture), ads / logo = sponsors around the ground.
export default function Scene({ level = 3, Screen = ScoreScreen, ads = null, logo = null }) {
  return (
    <Canvas shadows={level === 3} dpr={DPR[level]} gl={{ antialias: level > 1, powerPreference: 'high-performance' }}
      camera={{ position: [0.6, 12, 48], fov: 13, near: 0.3, far: 1400 }}
      onCreated={() => store.set({ loaded: true })} onPointerMissed={() => store.set({ hovered: null })}
      aria-label="3D cricket stadium">
      <Controller />
      <Environment />
      <Stadium ads={ads} logo={logo} />
      <Screen {...SCREEN} />
      <Crowd />
      <Stumps />
      <Players />
      <Ball />
      {level > 1 && <Fireworks />}
      <CameraRig />
    </Canvas>);
}
