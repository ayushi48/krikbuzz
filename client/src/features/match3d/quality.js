// How much the stadium draws, so it opens on every computer.
//  3 high: shadows, full crowd   2 medium: no shadows, half the crowd   1 low: small picture, few fans, no effects
//  0 simple: drawn in 2D without the graphics card (ui/SimpleStadium.jsx)
// It starts from what the browser tells us, then steps down by itself if the picture is slow or the 3D fails.
import { store } from './store.js';

const KEY = 'krikbuzz.gfx';
export const LEVELS = [['auto', 'Auto'], ['3', 'High'], ['2', 'Medium'], ['1', 'Low'], ['0', 'Simple']];
const read = (s) => { try { return globalThis[s].getItem(KEY); } catch { return null; } };
const write = (s, v) => { try { globalThis[s].setItem(KEY, v); } catch { /* storage blocked: it just is not remembered */ } };

function probe() {
  try {
    const c = document.createElement('canvas'); const gl = c.getContext('webgl2'); if (!gl) return 0;
    const info = gl.getExtension('WEBGL_debug_renderer_info'); const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // browsers allow only a few at once
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 1; // no real graphics card
  } catch { return 0; }
  const cores = navigator.hardwareConcurrency || 4; const memory = navigator.deviceMemory || 8;
  return cores <= 2 || memory <= 2 ? 1 : memory <= 4 ? 2 : 3;
}
let can3D = null; // null until checked
const levelNow = (choice) => {
  can3D ??= probe();
  if (!can3D) return 0;
  if (choice !== 'auto') return Number(choice);
  const before = read('sessionStorage'); return before === null ? can3D : Math.min(can3D, Number(before));
};
export function initQuality() {
  if (store.get().gfx !== null) return;
  const saved = read('localStorage'); const gfxChoice = LEVELS.some(([id]) => id === saved) ? saved : 'auto';
  store.set({ gfxChoice, gfx: levelNow(gfxChoice) });
}
export function chooseQuality(gfxChoice) {
  write('localStorage', gfxChoice); if (gfxChoice === 'auto') { try { sessionStorage.removeItem(KEY); } catch { /* fine */ } }
  store.set({ gfxChoice, gfx: levelNow(gfxChoice) });
}
// The 3D is too slow or has failed: draw less. Remembered until the tab is closed.
export function stepDown(to) {
  const gfx = Math.max(0, Math.min(store.get().gfx, to)); if (gfx === store.get().gfx) return;
  write('sessionStorage', String(gfx)); store.set({ gfx });
}

// Called every frame. Two slow 2.5 s stretches in a row step down one level; a crawl steps down at once.
export function frameMeter() {
  let start = 0; let frames = 0; let slow = 0; let warm = false;
  return (now) => {
    if (document.hidden || store.get().gfxChoice !== 'auto') { start = 0; return; }
    if (!start) { start = now; frames = 0; warm = false; return; }
    frames += 1; const ms = now - start; if (ms < 2500) return;
    const fps = (frames * 1000) / ms; start = now; frames = 0;
    if (!warm) { warm = true; return; } // the first stretch is spent loading
    const level = store.get().gfx; const limit = level === 1 ? 9 : 26;
    slow = fps < limit ? slow + 1 : 0;
    if (level > 1 && fps < 10) stepDown(1); else if (slow >= 2) stepDown(level - 1);
  };
}
