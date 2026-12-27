// Sky and lights for day and night. Everything is drawn in the browser (no HDR files to download).
import { Sky, Stars } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { useUi } from '../store.js';

export default function Environment() {
  const night = useUi((u) => u.night); const level = useUi((u) => u.gfx); const { scene } = useThree();
  useEffect(() => {
    scene.background = new THREE.Color(night ? '#050913' : '#9cc7ee');
    scene.fog = new THREE.Fog(night ? '#050913' : '#b9d6f0', 180, 520);
  }, [night, scene]);
  return (
    <>
      {level > 1 && (night ? <Stars radius={300} depth={60} count={2500} factor={6} fade speed={0.4} /> : <Sky distance={4500} sunPosition={[120, 80, -60]} turbidity={6} rayleigh={1.2} />)}
      <hemisphereLight args={[night ? '#c9d6ff' : '#dfefff', night ? '#1b2a1c' : '#4d6b3a', night ? 0.55 : 0.9]} />
      <ambientLight intensity={night ? 0.25 : 0.35} />
      {/* The main light casts the players' shadows: the floodlights at night, the sun by day. */}
      <directionalLight castShadow={level === 3} position={night ? [40, 90, 30] : [120, 80, -60]} intensity={night ? 1.9 : 2.4} color={night ? '#fff6e0' : '#fff3dc'}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={45} shadow-camera-bottom={-45}
        shadow-camera-near={10} shadow-camera-far={260} shadow-bias={-0.0004} />
      {night && level > 1 && <directionalLight position={[-60, 70, -50]} intensity={0.9} color="#e6ecff" />}
    </>);
}
