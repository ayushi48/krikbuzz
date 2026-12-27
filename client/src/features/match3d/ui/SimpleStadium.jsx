// The stadium without 3D graphics: the same match, players, jerseys and camera idea, drawn on a plain 2D canvas.
// Used when the browser has no WebGL or the computer is too slow for the 3D view. It runs the same match clock.
import { useEffect, useRef } from 'react';
import { GROUND_R, HALF_PITCH, ROPE_R, STAND_H, STAND_R0, STAND_R1 } from '../constants.js';
import { tick } from '../director.js';
import { drawJersey, kitOf, surname } from '../engine/kits.js';
import { ACTORS, step, whoIs } from '../engine/motion.js';
import { ballAt } from '../engine/timeline.js';
import { rt, store } from '../store.js';

const NEAR = 1; const TAU = Math.PI * 2; const SKIN = ['#8d5a3b', '#a8714a', '#6e4429', '#c58c5e'];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const ring = (r, y = 0, n = 56) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r]);
const box = (x, z, w, d) => [[x - w / 2, 0, z - d / 2], [x + w / 2, 0, z - d / 2], [x + w / 2, 0, z + d / 2], [x - w / 2, 0, z + d / 2]];

const GRASS = ring(GROUND_R); const ROPE = ring(ROPE_R); const CIRCLE = ring(27.4);
const STRIPES = Array.from({ length: 11 }, (_, i) => { const x = -GROUND_R + (i * 2 * GROUND_R) / 11; const w = GROUND_R / 11; const z = (v) => Math.sqrt(Math.max(0, GROUND_R ** 2 - v ** 2)); return [[x, 0, -z(x)], [x + w, 0, -z(x + w)], [x + w, 0, z(x + w)], [x, 0, z(x)]]; });
const LINES = [-1, 1].flatMap((s) => [box(0, s * HALF_PITCH, 2.64, 0.08), box(0, s * (HALF_PITCH - 1.22), 3.66, 0.08)]);
const STANDS = Array.from({ length: 32 }, (_, i) => { const p = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; const a = (i / 32) * TAU; const b = ((i + 1) / 32) * TAU;
  return { quad: [p(a, STAND_R0, 0.5), p(b, STAND_R0, 0.5), p(b, STAND_R1, STAND_H), p(a, STAND_R1, STAND_H)], fans: Array.from({ length: 34 }, (_, k) => { const u = (k * 0.618) % 1; const v = (k + 0.5) / 34; return { at: p(a + (b - a) * u, STAND_R0 + (STAND_R1 - STAND_R0) * v, 1 + STAND_H * v), k: i * 34 + k }; }) }; });
const FANS = ['#f4f7ff', '#ffc83d', '#ff3358', '#38bdf8', '#fb923c', '#7c5cff'];

const jerseys = new Map();
function jersey(kit, who, back) {
  const key = `${kit.key}|${back ? `${who.name}|${who.number}` : ''}`;
  if (!jerseys.has(key)) { if (jerseys.size > 150) jerseys.clear(); const c = document.createElement('canvas'); c.width = 96; c.height = 128; drawJersey(c.getContext('2d'), 96, 128, kit, back && { name: surname(who.name), number: who.number }); jerseys.set(key, c); }
  return jerseys.get(key);
}

export default function SimpleStadium() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current; const g = canvas.getContext('2d'); const people = {}; const ballTmp = [0, 0, 0];
    const cam = { pos: [0.6, 12, 48], look: [0, 0.9, 3], fov: 15 }; let W = 0; let H = 0; let raf; let last = performance.now(); let f; let rgt; let up; let scale;
    const size = () => { W = canvas.clientWidth || 640; H = canvas.clientHeight || 360; canvas.width = W; canvas.height = H; };
    const ro = new ResizeObserver(size); ro.observe(canvas); size();

    const view = (p) => { const d = sub(p, cam.pos); return [dot(d, rgt), dot(d, up), dot(d, f)]; };
    const flat = (v) => [W / 2 + (v[0] / v[2]) * scale, H / 2 - (v[1] / v[2]) * scale];
    const at = (p) => { const v = view(p); return v[2] < NEAR ? null : [...flat(v), scale / v[2]]; };
    // Points behind the camera are cut off at the near plane.
    const path = (pts, close = true) => {
      const vs = pts.map(view); let first = true; g.beginPath();
      const add = (v) => { const [x, y] = flat(v); if (first) g.moveTo(x, y); else g.lineTo(x, y); first = false; };
      for (let i = 0; i < vs.length; i += 1) {
        const a = vs[i]; const b = vs[(i + 1) % vs.length]; if (a[2] >= NEAR) add(a);
        if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { const k = (NEAR - a[2]) / (b[2] - a[2]); add([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
      }
      if (close) g.closePath();
    };
    const fill = (pts, c) => { path(pts); g.fillStyle = c; g.fill(); };
    const line = (x1, y1, x2, y2, w, c) => { g.strokeStyle = c; g.lineWidth = Math.max(1, w); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };

    // One person, about 1.85 m tall, always facing the camera; the back or the front of the jersey shows by where they look.
    function person(a, s, who, kit, top) {
      const p = at([s.x, 0, s.z]); if (!p) return; const [x, y, m] = p;
      if (top) { g.fillStyle = kit ? kit.shirt : '#fff'; g.strokeStyle = kit ? kit.trim : '#111'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.stroke();
        g.font = '600 11px Hind, sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; const t = kit ? surname(who.name) : 'Umpire'; g.strokeText(t, x, y - 11); g.fillStyle = '#fff'; g.fillText(t, x, y - 11); return; }
      const n = s.act?.name || ''; const run = s.speed > 0.3 ? Math.sin(s.phase) * Math.min(1, s.speed / 6) : 0; const u = s.act?.u || 0;
      const up2 = /catch|celebrate|appeal|signal-six|signal-out/.test(n); const wide = /signal-(wide|noball|four)/.test(n); const low = /keeper|ready|gather|pickup/.test(n) ? 0.22 : 0; const skin = SKIN[(a.id.length + who.number) % 4];
      const lift = n === 'celebrate' ? Math.abs(Math.sin(rt.clock * 8)) * 0.25 : 0;
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y, 0.42 * m, 0.14 * m, 0, 0, TAU); g.fill();
      g.save(); g.translate(x, y - lift * m); if (n === 'dive' || n === 'slide') { g.translate(0, -0.3 * m); g.rotate((s.act.x || 1) * Math.min(1, u * 3.5) * 1.2); } g.lineCap = 'round';
      const pants = kit ? kit.pants : '#16181d'; const pad = kit && (a.kind === 'batter' || a.kind === 'keeper'); const hip = -(0.92 - low) * m; const sh = hip - 0.52 * m;
      for (const side of [-1, 1]) { const foot = side * (0.13 * m + run * 0.24 * m); line(side * 0.1 * m, hip, foot, -0.08 * m, 0.16 * m, pants); if (pad) line((side * 0.1 * m + foot) / 2, hip / 2, foot, -0.12 * m, 0.2 * m, kit.pads); line(foot - 0.03 * m, -0.03 * m, foot + 0.06 * m, -0.03 * m, 0.08 * m, kit ? '#f2f2ee' : '#16181d'); }
      const back = Math.cos(s.yaw - Math.atan2(cam.pos[0] - s.x, cam.pos[2] - s.z)) < 0;
      for (const side of [-1, 1]) {
        let hx = side * 0.3 * m; let hy = hip + 0.12 * m - side * run * 0.2 * m;
        if (up2) { hx = side * 0.24 * m; hy = sh - 0.62 * m; } else if (wide) { hx = side * 0.78 * m; hy = sh; } else if (n === 'bowl') { if (side > 0) { hx = Math.sin(u * TAU) * 0.6 * m; hy = sh - Math.cos(u * TAU + Math.PI) * 0.62 * m; } } else if (a.kind === 'batter' && (s.stance || s.act)) { hx = 0.12 * m; hy = hip - 0.02 * m; }
        const ex = side * 0.22 * m + (hx - side * 0.22 * m) * 0.5; const ey = sh + 0.04 * m + (hy - sh) * 0.5;
        line(ex, ey, hx, hy, 0.09 * m, kit ? skin : '#f4f4f0'); line(side * 0.22 * m, sh + 0.05 * m, ex, ey, 0.14 * m, kit ? kit.shirt : '#f4f4f0');
        if (kit) line(ex - 0.02 * m, ey, ex + 0.02 * m, ey, 0.1 * m, kit.trim); if (pad) { g.fillStyle = '#f0f0f0'; g.beginPath(); g.arc(hx, hy, 0.09 * m, 0, TAU); g.fill(); }
      }
      if (kit) g.drawImage(jersey(kit, who, back), -0.24 * m, sh, 0.48 * m, 0.58 * m); else { g.fillStyle = '#f4f4f0'; g.fillRect(-0.22 * m, sh, 0.44 * m, 0.56 * m); }
      if (a.kind === 'batter') { const sw = s.act && u > 0 ? -2.4 * Math.sin(Math.min(1, u) * Math.PI) : 0.35; g.save(); g.translate(0.12 * m, hip - 0.02 * m); g.rotate(sw); line(0, 0, 0, 0.25 * m, 0.035 * m, '#202020'); g.lineCap = 'butt'; line(0, 0.22 * m, 0, 0.8 * m, 0.11 * m, '#e8cf99'); g.restore(); }
      const hy = sh - 0.15 * m; g.fillStyle = skin; g.beginPath(); g.arc(0, hy, 0.13 * m, 0, TAU); g.fill();
      g.fillStyle = kit ? kit.cap : '#f4f4f0'; g.beginPath(); g.arc(0, hy - 0.02 * m, 0.155 * m, Math.PI, TAU); g.fill(); g.fillRect(-0.17 * m, hy - 0.04 * m, (kit ? 0.34 : 0.4) * m, 0.045 * m);
      if (a.kind === 'batter' && !back) { g.strokeStyle = '#9aa3b5'; g.lineWidth = Math.max(1, 0.02 * m); g.strokeRect(-0.09 * m, hy + 0.02 * m, 0.18 * m, 0.09 * m); }
      g.restore();
    }

    function draw(dt) {
      const ui = store.get(); const top = ui.camera === 'top'; const snap = ui.snap; const night = ui.night;
      const p = rt.play; let ball = null;
      for (const a of ACTORS) step(a, people, dt);
      if (p && rt.t >= p.release && rt.t < p.hideBall) ball = ballAt(p.seg, rt.t, (id) => rt.hands[id] || [0, 1, 0], ballTmp);
      rt.ballVisible = !!ball; if (ball) rt.ballPos = [...ball];
      // Close on the pitch, and wider when the ball is hit away.
      const far = ball && Math.hypot(ball[0], ball[2]) > 13; const chase = !top && (far || (ui.camera === 'follow' && ball)); const k = 1 - Math.exp(-dt * (top ? 8 : 3));
      const want = top ? { pos: [0, 170, 2], look: [0, 0, 0], fov: 48 } : chase ? { pos: [ball[0] * 0.3, 16, 58], look: [ball[0] * 0.8, Math.min(12, ball[1] * 0.7), ball[2] * 0.7 - 4], fov: 30 } : { pos: [0.6, 12, 48], look: [0, 0.9, 2], fov: 14 };
      for (let i = 0; i < 3; i += 1) { cam.pos[i] += (want.pos[i] - cam.pos[i]) * k; cam.look[i] += (want.look[i] - cam.look[i]) * k; } cam.fov += (want.fov - cam.fov) * k;
      f = unit(sub(cam.look, cam.pos)); rgt = unit(cross(f, [0, 1, 0])); up = cross(rgt, f); scale = H / 2 / Math.tan((cam.fov * Math.PI) / 360);

      g.fillStyle = night ? '#050913' : '#9cc7ee'; g.fillRect(0, 0, W, H);
      const team = snap ? [snap.bat.colour, snap.bowl.colour] : [];
      for (const s of STANDS) { fill(s.quad, night ? '#262d3d' : '#4a5368'); for (const fan of s.fans) { const q = at(fan.at); if (!q || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) continue; const r = Math.max(2, 0.55 * q[2]); g.fillStyle = fan.k % 2 && team.length ? team[(fan.k >> 1) % 2] : FANS[fan.k % 6]; g.fillRect(q[0] - r / 2, q[1] - r - rt.excite * Math.abs(Math.sin(rt.clock * 8 + fan.k)) * r, r, r * 1.5); } }
      fill(GRASS, night ? '#2f7f37' : '#3d9645'); for (const s of STRIPES) fill(s, night ? '#3b9442' : '#4aa852');
      path(CIRCLE); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.stroke(); path(ROPE); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke();
      fill(box(0, 0, 3.05, 24), '#cdb27b'); for (const l of LINES) fill(l, '#f8f8f2');

      const things = [-1, 1].map((s) => ({ z: s * HALF_PITCH, paint() { const hit = p?.stumps?.[s < 0 ? 'striker' : 'bowler']; const tilt = hit != null && rt.t >= hit ? Math.min(0.5, (rt.t - hit) * 1.5) : 0; for (const x of [-0.11, 0, 0.11]) { const a = at([x, 0, s * HALF_PITCH]); const b = at([x + tilt * (x * 5 + 0.2), 0.72 - tilt * 0.4, s * HALF_PITCH]); if (a && b) line(a[0], a[1], b[0], b[1], 0.045 * a[2], '#f1e6c8'); } } }));
      if (snap) for (const a of ACTORS) { const s = people[a.id]; const kit = a.kind === 'umpire' ? null : kitOf(a.kind === 'batter' ? snap.bat : snap.bowl); things.push({ z: s.z, paint: () => person(a, s, whoIs(a.id, ui.field, ui.slots), kit, top) }); }
      if (ball) things.push({ z: ball[2], paint() { const q = at([ball[0], Math.max(0.12, ball[1]), ball[2]]); if (!q) return; const r = Math.max(3.5, 0.12 * q[2]); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(q[0], q[1], r * 2, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(q[0], q[1], r, 0, TAU); g.fill(); } });
      things.sort((a, b) => a.z - b.z).forEach((t) => t.paint());
    }
    // About 30 pictures a second is plenty here, and kind to a slow processor.
    const loop = (now) => { raf = requestAnimationFrame(loop); if (now - last < 30) return; const dt = Math.min(0.25, (now - last) / 1000); last = now; tick(dt); draw(dt); };
    raf = requestAnimationFrame(loop); store.set({ loaded: true });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return <canvas ref={ref} role="img" aria-label="Cricket stadium, simple view" className="block size-full" />;
}
