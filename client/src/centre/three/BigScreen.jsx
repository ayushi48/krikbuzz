// The stadium's big screen in the Match Centre. It shows:
//  - the score (normal),
//  - sponsor ads between overs, "PixelPhone Maximum Six" after a six, the highlights bumper,
//  - during a replay: the LIVE picture of the replay from a second camera, rendered into a texture on the screen.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rt, store } from '../../features/match3d/store.js';
import { sponsorById } from '../data/world.js';
import { oversText } from '../engine/matchEngine.js';

const W = 1024; const H = 512;

function drawScore(g, s) {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0b1630'); bg.addColorStop(1, '#050913');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) g.fillRect(x, y, 2, 2);
  if (!s) return;
  g.textBaseline = 'middle'; g.fillStyle = s.bat.colour; g.fillRect(0, 0, 18, H);
  g.font = '600 58px Teko, Hind, sans-serif'; g.fillStyle = '#eef3ff'; g.textAlign = 'left'; g.fillText(s.bat.name.toUpperCase(), 52, 62);
  g.font = '600 200px Teko, Hind, sans-serif'; g.fillStyle = '#ffffff'; g.fillText(`${s.runs}/${s.wickets}`, 48, 208);
  g.font = '500 64px Teko, Hind, sans-serif'; g.fillStyle = '#2ef2a4'; g.fillText(`OVERS ${oversText(s.legalBalls, s.bpo)}`, 52, 330);
  g.font = '500 46px Teko, Hind, sans-serif'; g.fillStyle = '#94a3c2';
  const line = s.result || (s.need !== null ? `NEED ${s.need} FROM ${s.left} BALLS` : `RUN RATE ${s.crr.toFixed(2)}`);
  g.fillText(line.toUpperCase().slice(0, 40), 52, 400);
  g.textAlign = 'right'; g.font = '500 44px Teko, Hind, sans-serif'; g.fillStyle = '#eef3ff';
  s.batters.forEach((b, i) => g.fillText(`${b.name.split(' ').at(-1).toUpperCase()}${b.onStrike ? '*' : ''}  ${b.runs} (${b.balls})`, W - 48, 70 + i * 56));
  if (s.bowler) { g.fillStyle = '#ffc83d'; g.fillText(`${s.bowler.name.split(' ').at(-1).toUpperCase()}  ${s.bowler.wickets}-${s.bowler.runs}`, W - 48, 196); }
  if (s.freeHit) { g.fillStyle = '#ff3358'; g.font = '600 60px Teko, Hind, sans-serif'; g.fillText('FREE HIT', W - 48, 270); }
  const word = rt.lastWord;
  if (word) { g.font = '600 120px Teko, Hind, sans-serif'; g.fillStyle = word.startsWith('OUT') ? '#ff3358' : word.startsWith('SIX') ? '#ffc83d' : word.startsWith('FOUR') ? '#2ef2a4' : '#38bdf8'; g.fillText(word, W - 48, 380); }
  g.fillStyle = '#ff3358'; g.beginPath(); g.arc(W - 150, H - 46, 10, 0, Math.PI * 2); g.fill();
  g.font = '600 36px Teko, Hind, sans-serif'; g.fillStyle = '#eef3ff'; g.fillText('LIVE', W - 48, H - 44);
}

function drawSponsor(g, sp, title, sub) {
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, sp.bg); bg.addColorStop(1, '#050913');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = sp.accent; g.globalAlpha = 0.18; for (let i = 0; i < 8; i += 1) { g.beginPath(); g.arc(W * 0.85, H * 0.2, 60 + i * 55, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = sp.accent; g.stroke(); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 48px Teko, Hind, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText(title.toUpperCase(), W / 2, 110);
  g.font = '700 150px Teko, Hind, sans-serif'; g.fillStyle = sp.fg; g.fillText(sp.name.toUpperCase(), W / 2, 260);
  g.font = '500 54px Teko, Hind, sans-serif'; g.fillStyle = sp.accent; g.fillText(sub || sp.tag, W / 2, 390);
}

export default function BigScreen({ position, rotationY }) {
  const { gl, scene } = useThree();
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { canvas: c, tex: t };
  }, []);
  // The replay picture: a second camera renders the scene into this texture.
  const fbo = useMemo(() => { const f = new THREE.WebGLRenderTarget(512, 256); f.texture.colorSpace = THREE.SRGBColorSpace; return f; }, []);
  const cam = useMemo(() => new THREE.PerspectiveCamera(32, 2, 0.3, 900), []);
  const screen = useRef(); const mat = useRef(); const tag = useRef();
  const last = useRef(''); const frame = useRef(0);
  const look = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => () => { fbo.dispose(); tex.dispose(); }, [fbo, tex]);

  useFrame(() => {
    const ui = store.get();
    const six = rt.lastWord === 'SIX!' && !rt.replaying;
    const mode = rt.replaying ? 'replay' : ui.bumper ? 'bumper' : rt.ad ? 'ad' : six ? 'six' : 'score';
    if (mode === 'replay') {
      // Spider-cam over the ball for big hits; side-on at the stumps for wickets.
      if (rt.play?.follow && rt.ballVisible) { look.set(...rt.ballPos); cam.position.set(look.x + 10, Math.max(8, look.y + 9), look.z + 14); }
      else { look.set(0, 0.7, -9.5); cam.position.set(10, 2.2, -8); }
      cam.lookAt(look);
      // The replay picture is drawn every second frame: half the cost, still smooth on a stadium screen.
      frame.current += 1;
      if (frame.current % 2 === 0) { screen.current.visible = false; gl.setRenderTarget(fbo); gl.render(scene, cam); gl.setRenderTarget(null); screen.current.visible = true; }
      if (mat.current.map !== fbo.texture) { mat.current.map = fbo.texture; mat.current.needsUpdate = true; }
      if (tag.current) tag.current.visible = true;
      last.current = 'replay';
      return;
    }
    if (tag.current) tag.current.visible = false;
    const key = `${mode}:${rt.scoreTick}:${ui.bumper?.k ?? ''}:${rt.ad?.title ?? ''}`;
    if (mat.current.map !== tex) { mat.current.map = tex; mat.current.needsUpdate = true; }
    if (key === last.current) return;
    last.current = key; const g = canvas.getContext('2d');
    if (mode === 'ad') drawSponsor(g, sponsorById(rt.ad.sponsor), rt.ad.title, null);
    else if (mode === 'bumper') drawSponsor(g, sponsorById(ui.bumper.sponsor || 'skyjet'), 'Highlights brought to you by', 'Play all highlights');
    else if (mode === 'six') drawSponsor(g, sponsorById('pixelphone'), 'Maximum six', 'Every moment, sharper');
    else drawScore(g, ui.snap);
    tex.needsUpdate = true;
  });

  const replayTag = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#ff3358'; g.beginPath(); g.roundRect(0, 0, 256, 64, 14); g.fill();
    g.fillStyle = '#fff'; g.font = '600 46px Teko, Hind, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('● REPLAY', 128, 35);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, -0.3]}><boxGeometry args={[33, 17, 0.5]} /><meshStandardMaterial color="#10141d" /></mesh>
      <mesh ref={screen}><planeGeometry args={[32, 16]} /><meshBasicMaterial ref={mat} map={tex} toneMapped={false} /></mesh>
      <mesh ref={tag} position={[-11, 6, 0.05]} visible={false}><planeGeometry args={[8, 2]} /><meshBasicMaterial map={replayTag} transparent toneMapped={false} /></mesh>
      {[-12, 12].map((x) => <mesh key={x} position={[x, -(8 + (position[1] - 8) / 2), -0.8]}><boxGeometry args={[0.8, position[1] - 8, 0.8]} /><meshStandardMaterial color="#5b6477" /></mesh>)}
    </group>);
}
