// A tiny store shared by the 3D scene and the Tailwind overlay. No extra library needed.
// `ui` holds what React panels show (they re-render when it changes).
// `rt` (runtime) holds what the 3D scene reads every frame (changing it never re-renders React).
import { useSyncExternalStore } from 'react';

let ui = {
  loaded: false, running: false, speed: 1, overs: 5, camera: 'broadcast', night: true, muted: false, autoReplay: true, speech: false,
  snap: null, lines: [], thisOver: [], popup: null, teams: [], over: false, hovered: null,
};
const listeners = new Set();
export const store = {
  get: () => ui,
  set(patch) { ui = { ...ui, ...(typeof patch === 'function' ? patch(ui) : patch) }; listeners.forEach((l) => l()); },
  subscribe(l) { listeners.add(l); return () => listeners.delete(l); },
};
// Pick ONE value per call (a primitive or a stored object), so React only re-renders when it changes.
export const useUi = (pick) => useSyncExternalStore(store.subscribe, () => pick(ui));

export const rt = {
  sim: null,            // the match (engine state + free hit flag)
  play: null,           // the ball being animated (timeline from planPlay)
  ev: null,             // that ball's result
  t: 0,                 // seconds into the current ball, at 1x
  committed: false,     // has this ball's result been shown yet?
  step: false,          // "Next ball" pressed while paused: play one ball, then stop
  slots: { A: '', B: '' }, // which batter each of the two batter figures is
  field: {},            // fielding position id -> player name
  excite: 0, exciteAt: 0, waveAt: -99, fireworksAt: -99, fireworksKind: null,
  clock: 0,             // real seconds since the scene started (crowd, flags)
  ballPos: [0, -10, 0], ballVisible: false,
  slow: 1,              // 0.35 during a slow-motion moment
  camOverride: null,    // 'follow' / 'replay' while a big moment plays
  scoreTick: 0,         // bumps when the stadium screen must redraw
};
