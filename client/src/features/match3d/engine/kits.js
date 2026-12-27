// What each team wears. The Match Centre's teams bring their own colours (and whites for Tests); the four teams of the
// live match have their kits here. No image files: the jerseys are drawn in scene/textures.js and ui/SimpleStadium.jsx.
const LIVE = {
  RAN: { trim: '#ffd23f', pants: '#7d141b', pattern: 'sash' },
  MUM: { trim: '#7fd4ff', pants: '#0d3565', pattern: 'hoops' },
  CHE: { trim: '#15306b', pants: '#15306b', pattern: 'sides' },
  KOL: { trim: '#ffe08a', pants: '#0a4635', pattern: 'halves' },
};
const PATTERNS = ['sash', 'hoops', 'sides', 'halves'];
const mix = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
export const inkOn = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? '#10141d' : '#ffffff'; };

const cache = new Map();
export function kitOf(team) {
  const key = `${team.id}|${team.shirt || team.colour}|${team.trim || ''}`;
  if (!cache.has(key)) {
    const live = team.trim ? null : LIVE[team.id]; const shirt = team.shirt || team.colour; const whites = !!team.shirt && team.shirt !== team.colour;
    cache.set(key, { key, code: team.code || team.id, shirt, whites, trim: live?.trim || team.trim || '#ffffff', pants: team.pants || live?.pants || mix(shirt, 0.55),
      cap: whites ? team.colour : mix(shirt, 0.8), pads: whites ? '#f2f2ee' : shirt, ink: whites ? team.colour : inkOn(shirt),
      pattern: whites ? 'plain' : live?.pattern || PATTERNS[[...team.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4] });
  }
  return cache.get(key);
}

// Draws one side of a jersey on a 2D canvas. back = { name, number } for the back, nothing for the front.
export function drawJersey(g, w, h, kit, back) {
  g.fillStyle = kit.shirt; g.fillRect(0, 0, w, h); g.fillStyle = kit.trim;
  if (kit.pattern === 'sash' && !back) { g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(w, h * 0.3); g.lineTo(w, h * 0.46); g.lineTo(0, h * 0.78); g.fill(); }
  if (kit.pattern === 'hoops') for (const y of [0.72, 0.82, 0.92]) g.fillRect(0, h * y, w, h * 0.045);
  if (kit.pattern === 'halves' && !back) { g.globalAlpha = 0.35; g.fillRect(0, 0, w / 2, h); g.globalAlpha = 1; }
  if (kit.pattern !== 'plain') { g.fillRect(0, 0, w * 0.07, h); g.fillRect(w * 0.93, 0, w * 0.07, h); } // side panels
  g.beginPath(); g.moveTo(w * 0.32, 0); g.lineTo(w * 0.5, h * (back ? 0.05 : 0.13)); g.lineTo(w * 0.68, 0); g.fill(); // collar
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const text = (t, y, size, max) => { g.font = `bold ${size}px Teko, Hind, sans-serif`; g.lineWidth = size * 0.14; g.strokeStyle = kit.whites ? '#ffffff' : inkOn(kit.ink) === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.6)'; if (kit.ink === '#ffffff') g.strokeStyle = 'rgba(0,0,0,.45)';
    g.strokeText(t, w / 2, y, max); g.fillStyle = kit.ink; g.fillText(t, w / 2, y, max); };
  if (back) { text(back.name.toUpperCase(), h * 0.17, h * 0.17, w * 0.8); if (back.number) text(String(back.number), h * 0.5, h * 0.52, w * 0.8); } else text(kit.code, h * 0.27, h * 0.24, w * 0.7);
}
export const surname = (name = '') => name.split(' ').at(-1);
