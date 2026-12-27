// Textures drawn on a <canvas> at runtime, so the scene needs no image files.
import * as THREE from 'three';
import { drawJersey } from '../engine/kits.js';

export function canvasTexture(w, h, draw, { repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// Mowed grass: light and dark stripes across the ground, slightly darker towards the rope.
export const grassTexture = () => canvasTexture(1024, 1024, (g, w, h) => {
  const bands = 22;
  for (let i = 0; i < bands; i += 1) { g.fillStyle = i % 2 ? '#2f7f37' : '#3b9442'; g.fillRect((i * w) / bands, 0, w / bands + 1, h); }
  const r = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w / 2);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,25,0,0.35)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i += 1) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.04)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
});

// The pitch: dry tan clay with worn patches where the bowlers land.
export const pitchTexture = () => canvasTexture(128, 1024, (g, w, h) => {
  g.fillStyle = '#cdb27b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i += 1) { g.fillStyle = `rgba(90,60,20,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  for (const y of [0.18, 0.82]) { const r = g.createRadialGradient(w / 2, h * y, 4, w / 2, h * y, 70); r.addColorStop(0, 'rgba(120,85,40,0.45)'); r.addColorStop(1, 'rgba(120,85,40,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
});

// Advertising boards (made-up brands).
const ADS = [['KRIKBUZZ LIVE', '#050913', '#2ef2a4'], ['SIXER SNACKS', '#ffc83d', '#1b1300'], ['BOUNDARY BANK', '#1559a8', '#ffffff'],
  ['FREE HIT FM 98.3', '#ff3358', '#ffffff'], ['GOLDEN DUCK TEA', '#0f7a5c', '#ffe08a'], ['PITCHPERFECT SHOES', '#f4f7ff', '#0b1324']];
export const adTextures = () => ADS.map(([text, bg, fg]) => canvasTexture(512, 64, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = 'bold 40px Teko, Hind, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 3);
}));

// A soft round glow, used for floodlights and fireworks.
export const glowTexture = () => canvasTexture(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,250,230,0.6)'); r.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});

// A floodlight panel: rows of bright lamps.
export const lampTexture = () => canvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = '#1a1d26'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 4; y += 1) for (let x = 0; x < 8; x += 1) {
    const cx = 18 + x * 31; const cy = 18 + y * 31; const r = g.createRadialGradient(cx, cy, 1, cx, cy, 13);
    r.addColorStop(0, '#ffffff'); r.addColorStop(0.6, '#fff4cc'); r.addColorStop(1, '#3a3a2a'); g.fillStyle = r; g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill();
  }
});

// One side of a jersey: the team's front, or the back with the player's name and number. Old ones are thrown away.
const jerseyCache = new Map();
export function jerseyTexture(kit, back = null) {
  const key = `${kit.key}|${back ? `${back.name}|${back.number}` : 'front'}`;
  if (!jerseyCache.has(key)) {
    if (jerseyCache.size > 120) { const [old, t] = jerseyCache.entries().next().value; t.dispose(); jerseyCache.delete(old); }
    jerseyCache.set(key, canvasTexture(192, 256, (g, w, h) => drawJersey(g, w, h, kit, back)));
  }
  return jerseyCache.get(key);
}
// Trousers and sleeves: plain cloth with a stripe in the second colour down the sides.
export const stripeTexture = (cloth, stripe) => canvasTexture(64, 8, (g, w, h) => { g.fillStyle = cloth; g.fillRect(0, 0, w, h); g.fillStyle = stripe; for (const u of [0, 0.5, 1]) g.fillRect(u * w - 3, 0, 6, h); });

// Match Centre: one long strip with every sponsor (bright LED colours), scrolled round the ground by AdBoards.
// ads = [{ name, bg, fg }]
export const ledStripTexture = (ads) => {
  const tex = canvasTexture(256 * ads.length, 48, (g, w, h) => {
    ads.forEach((a, i) => {
      const x = i * 256; g.fillStyle = a.bg; g.fillRect(x, 0, 256, h);
      g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 3) g.fillRect(x, y, 256, 1); // LED rows
      g.fillStyle = a.fg; g.font = 'bold 34px Teko, Hind, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(a.name.toUpperCase(), x + 128, h / 2 + 2);
    });
  });
  tex.wrapS = THREE.RepeatWrapping; return tex;
};

// A sponsor name in white paint (grass) or the sponsor's colours (sight screen). logo = { name, bg, fg }
export const paintedLogoTexture = (logo, solid = false) => canvasTexture(512, 160, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  if (solid) { g.fillStyle = logo.bg; g.beginPath(); g.roundRect(8, 20, w - 16, h - 40, 24); g.fill(); }
  g.fillStyle = solid ? logo.fg : 'rgba(255,255,255,0.92)'; g.font = 'bold 96px Teko, Hind, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(logo.name.toUpperCase(), w / 2, h / 2 + 6);
});

// The chest badge on a shirt: sponsor name on a small panel.
const badgeCache = new Map();
export function badgeTexture(logo) {
  const key = logo.name; if (badgeCache.has(key)) return badgeCache.get(key);
  const t = canvasTexture(160, 64, (g, w, h) => {
    g.fillStyle = logo.bg; g.fillRect(0, 0, w, h); g.fillStyle = logo.fg; g.font = 'bold 40px Teko, Hind, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(logo.name.toUpperCase(), w / 2, h / 2 + 3);
  });
  badgeCache.set(key, t); return t;
}
