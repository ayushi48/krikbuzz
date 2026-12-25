// The 3D canvas. Everything inside is built from simple shapes; textures are drawn on canvases at runtime.
import { Canvas, useFrame } from '@react-three/fiber';
import { tick } from '../director.js';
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
function Controller() { useFrame((_, dt) => tick(Math.min(dt, 0.1))); return null; }

// Above the sight screen behind the striker (in the gap of the stands), facing the broadcast camera.
const SCREEN = { position: [0, 22, -92], rotationY: 0 };

// Match Centre: Screen = its own big screen (score, ads, live replay picture), ads / logo = sponsors around the ground.
export default function Scene({ Screen = ScoreScreen, ads = null, logo = null }) {
  return (
    <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: 'high-performance' }}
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
      <Fireworks />
      <CameraRig />
    </Canvas>);
}
