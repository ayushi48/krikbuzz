// The Match Centre store (Zustand). One clock runs every LIVE match in the background; upcoming matches start
// when their countdown reaches zero. Matches are saved to localStorage (inside try/catch, so a full or blocked
// storage never breaks the page) as compact outcomes and rebuilt ball for ball on the next visit.
//
// The match being watched in 3D is special: while the 3D view follows it live, the 3D view asks for each ball
// (bowlNext), so the picture, score bar and commentary stay in step. The background clock leaves it alone then.
import { create } from 'zustand';
import { holdsMatch } from '../../features/match3d/director.js';
import { FIXTURES, fixtureById, istTime } from '../data/fixtures.js';
import { bowl, createMatch, rebuild } from '../engine/matchEngine.js';

export const BALL_MS = 8000;           // one ball every 8 s at demo speed 1x (the same pace as the live site)
export const DEMO_SPEEDS = [1, 2, 5, 10, 25];
const KEEP_LIVE = 3;                   // the Live page always has matches: when fewer are on, the next one starts early
const STALE = 6 * 3600e3;              // a visit after this long starts with a fresh day of matches
const KEY = 'krikbuzz.centre.v1';
const VERSION = 3;

// Match data lives outside React state (it changes every ball); `revs` tells components when to re-read it.
const engines = new Map(); // id -> { fx, state, balls, packed, states|null, startAt, nextAt }
export const engineOf = (id) => engines.get(id);
export const allEngines = () => [...engines.values()];

function load() { try { const raw = localStorage.getItem(KEY); const d = raw && JSON.parse(raw); return d?.v === VERSION ? d : null; } catch { return null; } }
function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage full or blocked: keep running without saving */ } }

export function statusOf(e, now = Date.now()) {
  if (e.state.result) return 'COMPLETED';
  return now >= e.startAt ? 'LIVE' : 'UPCOMING';
}

// A brand-new set of matches: live ones already part-way, finished ones played out, the rest scheduled.
function freshMatches(run, now) {
  const out = {};
  for (const fx of FIXTURES) {
    let startAt; let packed = [];
    if (fx.live !== undefined) {
      const full = []; const s = createMatch(fx, run); while (!s.result) full.push(bowl(s).packed);
      packed = full.slice(0, Math.floor(full.length * fx.live)); startAt = now - packed.length * BALL_MS;
    } else if (fx.inMin) startAt = now + fx.inMin * 60e3;
    else {
      startAt = istTime(now, fx.at[0], fx.at[1]);
      if (startAt < now) { const s = createMatch(fx, run); while (!s.result) packed.push(bowl(s).packed); }
    }
    out[fx.id] = { startAt, packed };
  }
  return out;
}

function hydrate(saved) {
  engines.clear(); const now = Date.now();
  for (const fx of FIXTURES) {
    const m = saved.matches[fx.id] || { startAt: now + 3600e3, packed: [] };
    const { state, balls } = rebuild(fx, saved.run, m.packed);
    // Missed balls while the site was closed are caught up, but no more than 150 per match.
    const nextAt = Math.max(m.nextAt || now, now - 150 * BALL_MS / saved.demoSpeed);
    engines.set(fx.id, { fx, state, balls, packed: m.packed.slice(0, balls.length), states: null, startAt: m.startAt, nextAt });
  }
}

const snapshotForSave = (run, demoSpeed) => ({
  v: VERSION, run, demoSpeed, savedAt: Date.now(),
  matches: Object.fromEntries(allEngines().map((e) => [e.fx.id, { startAt: e.startAt, packed: e.packed, nextAt: e.nextAt }])),
});

let timer = null; let saveTimer = null;

export const useCentre = create((set, get) => ({
  ready: false, run: 1, demoSpeed: 1, revs: {}, rev: 0, now: Date.now(),

  init() {
    if (get().ready) return;
    const saved = load();
    if (saved) {
      hydrate(saved); let run = saved.run; const now = Date.now();
      if (now - saved.savedAt > STALE || !allEngines().some((e) => statusOf(e, now) === 'LIVE')) { run += 1; hydrate({ run, demoSpeed: saved.demoSpeed, matches: freshMatches(run, now) }); }
      set({ run, demoSpeed: saved.demoSpeed });
    }
    else { const now = Date.now(); hydrate({ run: 1, demoSpeed: 1, matches: freshMatches(1, now) }); }
    set({ ready: true, rev: get().rev + 1 });
    get().persist();
    clearInterval(timer); timer = setInterval(() => get().tick(), 250);
  },

  persist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(snapshotForSave(get().run, get().demoSpeed)), 1500); },

  restartAll() {
    const run = get().run + 1; const now = Date.now();
    hydrate({ run, demoSpeed: get().demoSpeed, matches: freshMatches(run, now) });
    set({ run, revs: {}, rev: get().rev + 1 }); get().persist();
  },

  setDemoSpeed(demoSpeed) { set({ demoSpeed }); get().persist(); },

  // Bowls one ball of a match. Keeps the 3D view's scorecards up to date when it is watching.
  bowlOne(id, { quiet = false } = {}) {
    const e = engines.get(id); if (!e || e.state.result || Date.now() < e.startAt) return null;
    const { ball, packed } = bowl(e.state);
    e.balls = [...e.balls, ball]; e.packed.push(packed);
    if (e.states) e.states = [...e.states, structuredClone(e.state)];
    if (!quiet) { set((s) => ({ revs: { ...s.revs, [id]: (s.revs[id] || 0) + 1 }, rev: s.rev + 1 })); get().persist(); }
    return ball;
  },
  // The 3D view asks for the next ball of the watched match.
  bowlNext(id) { const e = engines.get(id); if (e) e.nextAt = Date.now() + get().interval(); return get().bowlOne(id); },
  interval() { return BALL_MS / get().demoSpeed; },

  // Bowls the rest of the current over at once.
  skipOver(id) {
    const e = engines.get(id); if (!e || e.state.result) return;
    let n = 0;
    while (!e.state.result && n < 12) { const b = get().bowlOne(id, { quiet: true }); n += 1; if (!b || b.endOfOver) break; }
    set((s) => ({ revs: { ...s.revs, [id]: (s.revs[id] || 0) + 1 }, rev: s.rev + 1 })); get().persist();
  },

  startNow(id) {
    const e = engines.get(id); if (!e || statusOf(e) !== 'UPCOMING') return;
    e.startAt = Date.now(); e.nextAt = Date.now() + 1500;
    set((s) => ({ revs: { ...s.revs, [id]: (s.revs[id] || 0) + 1 }, rev: s.rev + 1 })); get().persist();
  },

  // The scorecard before every ball, for the 3D view (built once, then kept up to date).
  ensureStates(id) {
    const e = engines.get(id); if (!e) return null;
    if (!e.states || e.states.length !== e.balls.length + 1) e.states = rebuild(e.fx, get().run, e.packed, { keepStates: true }).states;
    return e.states;
  },

  // Never an empty Live page: start the next scheduled match early, or a fresh set when all 20 are over
  // (but not while someone is watching a match or its highlights).
  keepLive(now) {
    const on = allEngines().filter((e) => statusOf(e, now) === 'LIVE').length; if (on >= KEEP_LIVE) return;
    const next = allEngines().filter((e) => statusOf(e, now) === 'UPCOMING').sort((a, b) => a.startAt - b.startAt)[0];
    if (next) get().startNow(next.fx.id);
    else if (!on && !location.pathname.startsWith('/match/')) get().restartAll();
  },

  // The background clock.
  tick() {
    const now = Date.now(); const changed = {};
    for (const e of engines.values()) {
      if (e.state.result || now < e.startAt) continue;
      if (holdsMatch(e.fx.id)) { e.nextAt = now + get().interval(); continue; }
      if (!e.nextAt || e.nextAt < e.startAt) e.nextAt = e.startAt;
      let n = 0;
      while (now >= e.nextAt && !e.state.result && n < 40) {
        const b = get().bowlOne(e.fx.id, { quiet: true }); n += 1;
        // A short break between innings, then play on.
        e.nextAt += get().interval() * (b?.endOfInnings ? 4 : 1);
      }
      if (n) changed[e.fx.id] = n;
    }
    const ids = Object.keys(changed);
    const minute = Math.floor(now / 1000) !== Math.floor(get().now / 1000);
    if (ids.length || minute) {
      set((s) => ({ now, rev: s.rev + (ids.length ? 1 : 0), revs: ids.length ? { ...s.revs, ...Object.fromEntries(ids.map((id) => [id, (s.revs[id] || 0) + 1])) } : s.revs }));
      if (ids.length) get().persist();
    }
    if (minute) get().keepLive(now);
  },
}));

export const fixtureOf = fixtureById;
