// The director plays the REAL live match in 3D, ball by ball, from the same ball records as the ball-by-ball feed.
// It works like a video player: it follows the newest ball (LIVE), or plays from any earlier ball the fan picks
// (back 10 s, replay, or the timeline), and catches up when asked to go live again.
import { stopSpeaking } from '../../lib/speech.js';
import * as audio from './audio/crowdAudio.js';
import { T } from './constants.js';
import { commentatorLine, speakCall } from './engine/callouts.js';
import { buildStates, decisionText, fieldFor, liveEvent, markOf, snapshot } from './engine/liveMatch.js';
import { planPlay } from './engine/planPlay.js';
import { rt, store } from './store.js';

let ballSeconds = 8;              // how often the live match bowls a ball (from the server)
const WAIT_FOR_AI_MS = 1500;       // a newly arrived ball waits this long for its AI commentary line

const src = { balls: [], states: null, firstSeq: null, loop: null, arrived: new Map() };
let cursor = 0;                    // the ball being played, or the next one to play
let popupId = 0;
const popup = (p) => (p ? { ...p, id: (popupId += 1) } : null);
const total = () => src.balls.length;

// ---- Data from the live match (called by React whenever the match changes) ----
export function setSource(balls, state, lang, ballMs) {
  if (!state) return;
  rt.lang = lang || 'en'; rt.endState = state; if (ballMs) ballSeconds = ballMs / 1000;
  const newLoop = src.loop !== state.loop || (balls.length > 0 && src.firstSeq !== balls[0].seq) || balls.length < src.balls.length;
  if (newLoop) {
    src.balls = balls; src.loop = state.loop; src.firstSeq = balls[0]?.seq ?? null;
    src.states = buildStates(balls, state, null); src.arrived.clear();
    for (const b of balls) src.arrived.set(b.seq, 0); // already old: no need to wait for AI lines
    store.set({ shown: null }); // a new match: the feed shows everything until the 3D shows its first result
    seek(Math.max(0, balls.length - 1), { live: true });
    return;
  }
  const now = performance.now();
  for (const b of balls) if (!src.arrived.has(b.seq)) src.arrived.set(b.seq, now);
  if (balls.length !== src.balls.length) src.states = buildStates(balls, state, src.states && { firstSeq: src.firstSeq, states: src.states });
  src.balls = balls; // also picks up AI commentary that replaced a quick line
  store.set({ total: balls.length, marks: timelineMarks() });
  if (!rt.play && cursor >= balls.length) store.set({ snap: snapshot(state) });
}

const stateAt = (i) => (src.states ? src.states[Math.min(i, src.states.length - 1)] : rt.endState);

// Coloured ticks on the timeline: wickets, sixes, fours, and where the second innings starts.
function timelineMarks() {
  const out = [];
  src.balls.forEach((b, i) => {
    const tone = markOf(b);
    if (tone === 'out' || tone === 'six' || tone === 'four') out.push({ i, tone, label: `${b.overText} ${tone === 'out' ? 'WICKET' : tone.toUpperCase()}` });
    if (i && b.innings !== src.balls[i - 1].innings) out.push({ i, tone: 'innings', label: 'Second innings' });
  });
  return out;
}

// ---- Playing one ball ----
function startBall(i) {
  const ev = liveEvent(src.balls, src.states, i);
  // The two batter figures keep their names; if they do not match this ball (after a jump), they are renamed.
  const names = [ev.striker, ev.nonStriker];
  if (!(names.includes(rt.slots.A) && names.includes(rt.slots.B))) rt.slots = { A: ev.striker, B: ev.nonStriker };
  rt.ev = ev; rt.next = ev.next; rt.field = ev.field; rt.teams = src.states[i].teams;
  rt.play = planPlay(ev, rt.slots, ev.next); rt.planText = ev.text;
  rt.t = 0; rt.committed = false; rt.hitDone = false;
  store.set({ field: ev.field, slots: { ...rt.slots }, snap: snapshot(src.states[i]), cursor: i }); // the last caption stays until this ball's result
}

function commit() {
  const ev = rt.ev; const ball = src.balls[cursor] || ev.ball; const ui = store.get(); rt.committed = true;
  const big = decisionText(ev);
  if (ev.kind === '6' && !ev.extraKind) { rt.excite = 1; rt.waveAt = rt.clock; rt.fireworksAt = rt.clock; rt.fireworksKind = 'six'; audio.cheer(1); }
  else if (ev.kind === 'wicket') { rt.excite = 1; rt.fireworksAt = rt.clock; rt.fireworksKind = 'wicket'; audio.cheer(0.9); if (ball.seq % 2) rt.waveAt = rt.clock; }
  else if (ev.kind === '4') { rt.excite = 0.8; if (ball.seq % 3 === 0) rt.waveAt = rt.clock; audio.cheer(0.75); }
  else if (ev.kind === 'noball') { rt.excite = Math.max(rt.excite, 0.4); audio.cheer(0.4); }
  else if (['1', '2', '3'].includes(ev.kind)) { rt.excite = Math.max(rt.excite, 0.15); audio.cheer(0.22); }
  else if (ev.kind === 'dot' && ball.seq % 3 === 0) audio.groan();
  // The commentator voice speaks only the moments worth hearing (boundaries, wickets, milestones, end of over).
  if (ui.speech) { const line = commentatorLine(ball, rt.lang); if (line) speakCall(line, rt.lang); }
  rt.lastWord = big?.text || ''; rt.scoreTick += 1;
  const text = ball.commentary?.[rt.lang] || ball.commentary?.en || '';
  // While live, the scoreboard and ball-by-ball feed reveal this ball now, at the same moment as the 3D view.
  const shown = ui.live && (!ui.shown || ui.shown.seq < ball.seq) ? { seq: ball.seq, state: stateAt(cursor + 1) } : ui.shown;
  store.set({ shown, snap: snapshot(stateAt(cursor + 1)), popup: big ? popup(big) : ui.popup,
    caption: { seq: ball.seq, over: ball.overText, who: `${ball.bowler} to ${ball.batter}`, text, tone: markOf(ball) } });
}

function finishBall() {
  const ev = rt.ev; const ball = ev.ball;
  rt.play = null; rt.slow = 1; rt.camOverride = null;
  if (ball.endOfInnings) {
    const st = stateAt(cursor + 1);
    if (st.result) {
      rt.excite = 1; rt.waveAt = rt.clock; rt.fireworksAt = rt.clock; rt.fireworksKind = 'six'; audio.cheer(1);
      store.set({ popup: popup({ text: 'MATCH OVER', sub: st.result.text, tone: 'six' }) });
    } else if (st.innings[1]) {
      const inn = st.innings[1];
      store.set({ popup: popup({ text: 'INNINGS BREAK', sub: `${st.teams[inn.batting].name} need ${inn.target} to win`, tone: 'nb' }) });
    }
  } else if (ball.wicket && ev.next.striker) {
    // The out batter's figure becomes the new batter.
    const outSlot = rt.slots.A === ball.wicket.player ? 'A' : 'B'; const other = rt.slots[outSlot === 'A' ? 'B' : 'A'];
    rt.slots[outSlot] = ev.next.striker === other ? ev.next.non : ev.next.striker;
  }
  cursor += 1;
  store.set({ slots: { ...rt.slots }, cursor, ...(cursor >= total() ? { live: true } : {}) });
}

// ---- Called every frame by the scene ----
export function tick(dt) {
  const ui = store.get(); rt.clock += dt;
  rt.excite = Math.max(0, rt.excite - dt * 0.22);
  if (!src.states || !total() || ui.paused) return;
  if (!rt.play) {
    if (cursor >= total()) return; // waiting for the next live ball
    const b = src.balls[cursor];
    // Live: give the AI commentary a moment to arrive, so the 3D shot can follow what it says.
    const fresh = performance.now() - (src.arrived.get(b.seq) || 0) < WAIT_FOR_AI_MS;
    if (ui.live && cursor === total() - 1 && fresh && b.commentarySource !== 'ai-live') return;
    startBall(cursor);
  }
  // Re-plan if a better (AI) line arrived before the bat met the ball: same delivery, the shot follows the new words.
  const b = src.balls[cursor];
  if (b && !rt.hitDone && rt.t < T.contact - 0.35 && (b.commentary?.en || '') !== rt.planText) {
    const ev = liveEvent(src.balls, src.states, cursor); rt.ev = ev; rt.play = planPlay(ev, rt.slots, ev.next); rt.planText = ev.text;
  }
  const p = rt.play;
  // Speed: the chosen speed when watching from the past. Live: normal speed (1x), the same pace as the match.
  // Only a long ball (a chase to the rope) is played a little faster so it fits before the next ball,
  // and if balls are waiting (the tab was hidden) it catches up.
  let speed = ui.speed;
  if (ui.live) { const waiting = total() - 1 - cursor; speed = Math.max(1, p.end / Math.max(1, ballSeconds - 0.2)) * (waiting > 0 ? 1 + waiting * 0.75 : 1); }
  const slowNow = ui.autoReplay && p.slowmo && rt.t >= p.slowmo[0] && rt.t <= p.slowmo[1];
  rt.slow += ((slowNow ? 0.35 : 1) - rt.slow) * Math.min(1, dt * 10);
  rt.camOverride = ui.autoReplay && p.slowmo && rt.t >= p.slowmo[0] && rt.t <= p.tEnd - 0.6 ? (p.follow ? 'follow' : 'replay') : null;
  rt.t += dt * speed * rt.slow;
  if (!rt.hitDone && rt.t >= T.contact) {
    rt.hitDone = true; const k = rt.ev.kind;
    if (k !== 'wide' && !rt.ev.extraKind && !['bowled', 'lbw', 'stumped'].includes(rt.ev.wicketType)) audio.batHit(k === '6' || k === '4' ? 1.2 : 0.7);
  }
  if (!rt.committed && rt.t >= p.tResolve) commit();
  if (rt.t >= p.end) finishBall();
}

// ---- The video-player buttons ----
export function seek(i, { live = false } = {}) {
  if (!total()) { store.set({ live: true, cursor: 0, total: 0, snap: rt.endState ? snapshot(rt.endState) : null }); return; }
  cursor = Math.max(0, Math.min(total() - 1, Math.round(i)));
  rt.play = null; rt.slow = 1; rt.camOverride = null; rt.committed = false;
  const st = stateAt(cursor); const b = src.balls[cursor];
  rt.slots = { A: b.batter, B: b.nonStriker }; rt.field = fieldFor(st, b); rt.teams = st.teams; rt.scoreTick += 1; rt.lastWord = '';
  store.set({ live, cursor, total: total(), marks: timelineMarks(), snap: snapshot(st), popup: null, caption: null,
    field: rt.field, slots: { ...rt.slots } });
}
const isLiveEdge = (i) => i >= total() - 1;
const tenSeconds = () => Math.max(1, Math.round(10 / ballSeconds)); // 10 s of match time, at least one ball
export const back10 = () => seek(cursor - tenSeconds());
export const forward10 = () => { const i = cursor + tenSeconds(); seek(i, { live: isLiveEdge(i) }); };
export const replayLast = () => seek(rt.play ? cursor : cursor - 1);
export const goLive = () => { seek(total() - 1, { live: true }); store.set({ paused: false }); };
export const scrubTo = (i) => seek(i, { live: isLiveEdge(i) });
export function togglePause() {
  const ui = store.get();
  // Pausing while live means falling behind live, like a video stream.
  store.set({ paused: !ui.paused, live: ui.paused ? ui.live : false });
}
export function setMuted(m) { audio.setMuted(m); store.set({ muted: m }); }
export function setSpeech(on) {
  if (!on) stopSpeaking();
  store.set({ speech: on });
  if (on) window.dispatchEvent(new CustomEvent('krikbuzz:voice', { detail: '3d' })); // the feed's read-aloud steps aside
}
export const unlockAudio = () => audio.initAudio(store.get().muted);

// "Inns 1 · 3.2" for a point on the timeline.
export function ballLabel(i) {
  const b = src.balls[Math.max(0, Math.min(total() - 1, i))];
  return b ? `Inns ${b.innings} · ${b.overText}` : '';
}
