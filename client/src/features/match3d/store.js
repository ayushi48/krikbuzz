// A tiny store shared by the 3D scene and the Tailwind overlay. No extra library needed.
// `ui` holds what React panels show (they re-render when it changes).
// `rt` (runtime) holds what the 3D scene reads every frame (changing it never re-renders React).
import { useSyncExternalStore } from 'react';

let ui = {
  gfx: null, gfxChoice: 'auto', // how much the stadium draws (quality.js)
  loaded: false, camera: 'broadcast', night: true, muted: true, autoReplay: true, speech: false, hovered: null,
  // the video player: following the newest ball (live), or watching from ball `cursor` of `total`
  live: true, paused: false, speed: 1, cursor: 0, total: 0, marks: [],
  snap: null, popup: null, caption: null, field: {}, slots: {},
  replay: null, ad: null, clip: null, bumper: null, milestone: null, wipe: 0,
  shown: null, // { seq, state }: the newest ball the 3D has shown, so the feed can reveal it at the same moment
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
  teams: {},            // both teams of the live match (names, colours, players)
  endState: null,       // the live match as it is now
  lang: 'en',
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
  replaying: false, pending: [], holdUntil: 0, ad: null, clips: null, // feed mode: replays, ad breaks, highlight clips
  sponsors: null,       // feed mode: the made-up sponsors shown around the ground
};
