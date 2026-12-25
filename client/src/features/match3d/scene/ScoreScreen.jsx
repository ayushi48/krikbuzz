// The big screen in the stands. It is a canvas drawn again only when the score changes.
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { oversText } from '@engine/scoring.js';
import { rt, store } from '../store.js';

const W = 1024; const H = 512;

function draw(g) {
  const s = store.get().snap; const word = rt.lastWord;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1630'); bg.addColorStop(1, '#050913');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) g.fillRect(x, y, 2, 2);
  if (!s) return;
  g.textBaseline = 'middle';
  g.fillStyle = s.bat.colour; g.fillRect(0, 0, 18, H);
  g.font = '600 58px Teko, Hind, sans-serif'; g.fillStyle = '#eef3ff'; g.textAlign = 'left';
  g.fillText(s.bat.name.toUpperCase(), 52, 62);
  g.font = '600 200px Teko, Hind, sans-serif'; g.fillStyle = '#ffffff';
  g.fillText(`${s.runs}/${s.wickets}`, 48, 208);
  g.font = '500 64px Teko, Hind, sans-serif'; g.fillStyle = '#2ef2a4';
  g.fillText(`OVERS ${oversText(s.legalBalls)} / ${s.overs}`, 52, 330);
  g.font = '500 46px Teko, Hind, sans-serif'; g.fillStyle = '#94a3c2';
  const line = s.result || (s.need !== null ? `NEED ${s.need} FROM ${s.left} BALLS` : `RUN RATE ${s.crr.toFixed(2)}`);
  g.fillText(line.toUpperCase(), 52, 400);
  g.textAlign = 'right'; g.font = '500 44px Teko, Hind, sans-serif'; g.fillStyle = '#eef3ff';
  s.batters.forEach((b, i) => g.fillText(`${b.name.split(' ').at(-1).toUpperCase()}${b.onStrike ? '*' : ''}  ${b.runs} (${b.balls})`, W - 48, 70 + i * 56));
  if (s.bowler) { g.fillStyle = '#ffc83d'; g.fillText(`${s.bowler.name.split(' ').at(-1).toUpperCase()}  ${s.bowler.wickets}-${s.bowler.runs}`, W - 48, 196); }
  if (s.freeHit) { g.fillStyle = '#ff3358'; g.font = '600 60px Teko, Hind, sans-serif'; g.fillText('FREE HIT', W - 48, 270); }
  if (word) {
    const tone = word.startsWith('OUT') ? '#ff3358' : word.startsWith('SIX') ? '#ffc83d' : word.startsWith('FOUR') ? '#2ef2a4' : '#38bdf8';
    g.font = '600 120px Teko, Hind, sans-serif'; g.fillStyle = tone; g.fillText(word, W - 48, 380);
  }
  g.fillStyle = '#ff3358'; g.beginPath(); g.arc(W - 150, H - 46, 10, 0, Math.PI * 2); g.fill();
  g.font = '600 36px Teko, Hind, sans-serif'; g.fillStyle = '#eef3ff'; g.fillText('LIVE', W - 48, H - 44);
}

export default function ScoreScreen({ position, rotationY }) {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { canvas: c, tex: t };
  }, []);
  const last = useRef(-1);
  useFrame(() => {
    if (last.current === rt.scoreTick) return;
    last.current = rt.scoreTick; draw(canvas.getContext('2d')); tex.needsUpdate = true;
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.3]}><boxGeometry args={[33, 17, 0.5]} /><meshStandardMaterial color="#10141d" /></mesh>
      <mesh><planeGeometry args={[32, 16]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      {/* two legs from the bottom of the screen down to the ground */}
      {[-12, 12].map((x) => <mesh key={x} position={[x, -(8 + (position[1] - 8) / 2), -0.8]}><boxGeometry args={[0.8, position[1] - 8, 0.8]} /><meshStandardMaterial color="#5b6477" /></mesh>)}
    </group>);
}
