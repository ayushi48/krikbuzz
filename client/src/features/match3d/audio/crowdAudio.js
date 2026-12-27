// Crowd and bat sounds made in the browser with the Web Audio API (filtered noise), so no audio files are needed.
// Browsers only allow sound after a click, so initAudio() is called from the Start / Next ball buttons.
let ctx = null; let master = null; let noise = null; let murmur = null;

function noiseBuffer() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < d.length; i += 1) { last = 0.97 * last + 0.03 * (Math.random() * 2 - 1); d[i] = last * 6; } // soft "brown" noise
  return b;
}
const src = () => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; return s; };

export function initAudio(muted) {
  if (typeof window === 'undefined' || !window.AudioContext) return;
  if (ctx) { ctx.resume(); return; }
  ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
  noise = noiseBuffer();
  // A constant low murmur of the stands.
  const s = src(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 450; f.Q.value = 0.6;
  murmur = ctx.createGain(); murmur.gain.value = 0.05; s.connect(f).connect(murmur).connect(master); s.start();
}
export function setMuted(m) { if (master) master.gain.setTargetAtTime(m ? 0 : 0.7, ctx.currentTime, 0.08); }

// A roar: louder and longer for bigger moments (level 0..1).
export function cheer(level = 0.6) {
  if (!ctx) return; const now = ctx.currentTime;
  for (const [freq, q, mix] of [[700, 0.7, 1], [1600, 1.2, 0.45]]) {
    const s = src(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.5 * level * mix, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6 + level * 2.6);
    s.connect(f).connect(g).connect(master); s.start(now, Math.random()); s.stop(now + 4.5);
  }
  if (level > 0.8) for (let i = 0; i < 4; i += 1) whistle(now + 0.2 + i * 0.35);
}
function whistle(at) {
  const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(1800 + Math.random() * 600, at); o.frequency.linearRampToValueAtTime(2600 + Math.random() * 500, at + 0.25);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.05, at + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
  o.connect(g).connect(master); o.start(at); o.stop(at + 0.35);
}
// "Ooh" for a near miss or a wicket for the fielding side.
export function groan() {
  if (!ctx) return; const now = ctx.currentTime; const s = src(); const f = ctx.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(500, now); f.frequency.linearRampToValueAtTime(260, now + 1.2);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.35, now + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
  s.connect(f).connect(g).connect(master); s.start(now); s.stop(now + 1.6);
}
// The "tock" of bat on ball.
export function batHit(strength = 1) {
  if (!ctx) return; const now = ctx.currentTime; const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(950, now); o.frequency.exponentialRampToValueAtTime(260, now + 0.09);
  g.gain.setValueAtTime(0.35 * strength, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  o.connect(g).connect(master); o.start(now); o.stop(now + 0.14);
}
