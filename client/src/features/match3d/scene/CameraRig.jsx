// Five camera modes, plus automatic replay angles for sixes and wickets (when auto replay is on).
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rt, useUi } from '../store.js';

const BROADCAST = { pos: new THREE.Vector3(1.5, 10.5, 37), look: new THREE.Vector3(0, 0.8, -6) };
const SHOTS = {
  broadcast: BROADCAST,
  top: { pos: new THREE.Vector3(0, 170, 2), look: new THREE.Vector3(0, 0, 0) },
  batter: { pos: new THREE.Vector3(0.4, 1.75, -13.2), look: new THREE.Vector3(0, 1.3, 8) },
  // Side-on, low, beside the stumps: the angle a TV replay uses for bowled, LBW, stumpings and run outs.
  striker: { pos: new THREE.Vector3(7.5, 1.6, -7), look: new THREE.Vector3(0, 0.7, -10) },
  bowler: { pos: new THREE.Vector3(-7.5, 1.6, 7), look: new THREE.Vector3(0, 0.7, 10) },
};

export default function CameraRig() {
  const mode = useUi((u) => u.camera); const { camera } = useThree();
  const look = useRef(BROADCAST.look.clone()); const wantPos = useMemo(() => new THREE.Vector3(), []); const wantLook = useMemo(() => new THREE.Vector3(), []);
  const ball = useMemo(() => new THREE.Vector3(), []); const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    if (mode === 'free') return; // OrbitControls has the camera
    let shot = mode;
    if (rt.camOverride && mode !== 'top') shot = rt.camOverride === 'follow' || rt.play?.replay === 'catch' ? 'follow' : rt.play?.replay || 'striker';
    let k = 1 - Math.exp(-dt * 3.5);
    if (shot === 'follow') {
      if (rt.ballVisible) {
        ball.set(...rt.ballPos);
        // Chase the ball from the broadcast side, a little behind and above it.
        tmp.copy(BROADCAST.pos).sub(ball).setY(0).normalize();
        wantPos.copy(ball).addScaledVector(tmp, 15).setY(Math.max(5, ball.y + 4)); wantLook.copy(ball); k = 1 - Math.exp(-dt * 5);
      } else { wantPos.copy(BROADCAST.pos); wantLook.copy(BROADCAST.look); }
    } else { const s = SHOTS[shot] || BROADCAST; wantPos.copy(s.pos); wantLook.copy(s.look); if (shot === 'striker' || shot === 'bowler') k = 1 - Math.exp(-dt * 8); }
    camera.position.lerp(wantPos, k); look.current.lerp(wantLook, k); camera.lookAt(look.current);
  });

  return mode === 'free' ? <OrbitControls makeDefault target={look.current.toArray()} maxPolarAngle={Math.PI / 2.05} minDistance={4} maxDistance={260} enableDamping /> : null;
}
