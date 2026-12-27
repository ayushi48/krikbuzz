// The director plays a cricket match in 3D, ball by ball, from ball records.
// It works like a video player: it follows the newest ball (LIVE), or plays from any earlier ball the fan picks
// (back 10 s, replay, or the timeline), and catches up when asked to go live again.
//
// Two sources of balls:
//  - 'server': the REAL live match on /live (setSource). The browser rebuilds the scorecards from the server's balls.
//  - 'feed':   a match run in the browser by the Match Centre (setFeed). The centre hands over the balls AND the
//              scorecard before every ball, and bowls the next ball only when the 3D view asks for it (onNeedBall),
//              so the picture, the score bar and the commentary can never drift apart.
// In feed mode the director also plays slow-motion replays after 4s, 6s and wickets, ad breaks between overs,
// and highlight clips ("Play all highlights").
import { stopSpeaking } from '../../lib/speech.js';
import * as audio from './audio/crowdAudio.js';
import { T } from './constants.js';
import { commentatorLine, speakCall } from './engine/callouts.js';
import { buildStates, decisionText, fieldFor, liveEvent, markOf, snapshot } from './engine/liveMatch.js';
import { planPlay } from './engine/planPlay.js';
import { rt, store } from './store.js';

let ballSeconds = 8;              // how often the live match bowls a ball (from the server)
const WAIT_FOR_AI_MS = 1500;       // a newly arrived server ball waits this long for its AI commentary line
const REPLAY_SPEED = 0.5;          // slow motion
const BUMPER_S = 2.4;              // sponsor card before each highlight clip (demo matches)
const TITLE_S = 1.5;               // title card before each highlight clip (the main match)

const src = { mode: 'server', key: null, balls: [], states: null, firstSeq: null, loop: null, arrived: new Map(), feed: null };
let cursor = 0;                    // the ball being played, or the next one to play
let popupId = 0;
let asked = -1;                    // feed mode: the ball count when we last asked the centre for a new ball
const popup = (p) => (p ? { ...p, id: (popupId += 1) } : null);
const total = () => src.balls.length;
const feedMode = () => src.mode === 'feed';

function resetRuntime() {
  rt.play = null; rt.slow = 1; rt.camOverride = null; rt.committed = false; rt.replaying = false;
  rt.pending = []; rt.holdUntil = 0; rt.ad = null; rt.clips = null;
  store.set({ replay: null, ad: null, clip: null, bumper: null, milestone: null, popup: null });
}

// ---- Data from the live server match (called by React whenever the match changes) ----
export function setSource(balls, state, lang, ballMs) {
  if (!state) return;
  if (src.mode !== 'server') { src.mode = 'server'; src.loop = null; src.feed = null; src.key = null; resetRuntime(); }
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
  if (!rt.play && !rt.clips && cursor >= balls.length) store.set({ snap: snapshot(state) });
}

/**
 * A match run in the browser.
 * feed = { key, balls, states (states[i] = scorecard before balls[i]; one more than balls), lang, ballMs,
 *          onNeedBall(): bowl the next ball now, adBreak(ball): { ms, sponsor, title } | null,
 *          note(state): text for the innings-break card, live: is the match still being played }
 */
export function setFeed(feed) {
  const fresh = src.mode !== 'feed' || src.key !== feed.key || feed.balls.length < src.balls.length;
  src.mode = 'feed'; src.feed = feed; rt.lang = feed.lang || 'en'; if (feed.ballMs) ballSeconds = feed.ballMs / 1000;
  rt.endState = feed.states[feed.states.length - 1];
  if (fresh) {
    src.key = feed.key; src.balls = feed.balls; src.states = feed.states; src.loop = null; asked = -1;
    resetRuntime(); store.set({ shown: null });
    if (!feed.balls.length) {
      cursor = 0; rt.teams = rt.endState.teams; rt.slots = { A: '', B: '' };
      store.set({ live: true, cursor: 0, total: 0, marks: [], snap: snapshot(rt.endState), field: {}, slots: {} });
      return;
    }
    // Open on the last ball bowled (a finished match opens on its winning ball).
    seek(Math.max(0, feed.balls.length - 1), { live: true });
    return;
  }
  src.balls = feed.balls; src.states = feed.states;
  store.set({ total: total(), marks: timelineMarks() });
  if (!rt.play && cursor >= total()) store.set({ snap: snapshot(rt.endState) });
}

// Tell the page exactly what the 3D has on screen (the last ball whose result it showed, and the scorecard
// after it), so the scoreboard and the ball-by-ball feed always match it: live, paused, rewound or replayed.
function reveal(i, committed) {
  if (feedMode() && !src.feed.live) return; // a finished match shows its result straight away
  const b = src.balls[i]; const seq = committed ? b?.seq : b && b.seq - 1;
  if (!b || !src.states) { store.set({ shown: null }); return; }
  if (!committed && store.get().shown?.seq === seq && store.get().shown.state.loop === src.loop) return;
  const kind = !committed ? null : b.wicket ? 'OUT' : b.batRuns === 6 ? 'SIX' : b.batRuns === 4 ? 'FOUR' : null;
  store.set({ shown: { seq, state: stateAt(committed ? i + 1 : i), flash: kind && { seq, kind } } });
}
// The tab was hidden, or the 3D was closed for a while: jump to the newest ball instead of playing every missed one.
export function catchUp() { if (!feedMode() && store.get().live && total() - 1 - cursor > 2) goLive(); }

const stateAt = (i) => (src.states ? src.states[Math.min(i, src.states.length - 1)] : rt.endState);

// Coloured ticks on the timeline: wickets, sixes, fours, and where each innings starts.
function timelineMarks() {
  const out = [];
  src.balls.forEach((b, i) => {
    const tone = markOf(b);
    if (tone === 'out' || tone === 'six' || tone === 'four') out.push({ i, tone, label: `${b.overText} ${tone === 'out' ? 'WICKET' : tone.toUpperCase()}` });
    if (i && b.innings !== src.balls[i - 1].innings) out.push({ i, tone: 'innings', label: `Innings ${b.innings}` });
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
  rt.t = 0; rt.committed = false; rt.hitDone = false; rt.replaying = false;
  store.set({ field: ev.field, slots: { ...rt.slots }, snap: snapshot(src.states[i]), cursor: i });
  reveal(i, false);
}

// Replays ball i again in slow motion (after a big moment, or as a highlight clip). Nothing is scored again.
function startReplay(i, clip = false) {
  const ev = liveEvent(src.balls, src.states, i);
  if (!rt.replaying && !rt.clips) rt.slotsSaved = { ...rt.slots };
  rt.slots = { A: ev.striker, B: ev.nonStriker };
  rt.ev = ev; rt.next = ev.next; rt.field = ev.field; rt.teams = src.states[i].teams;
  rt.play = planPlay(ev, rt.slots, ev.next); rt.planText = ev.text;
  rt.t = 0; rt.committed = false; rt.hitDone = false; rt.replaying = true; rt.replayBall = i;
  store.set({ field: ev.field, slots: { ...rt.slots }, replay: { i, over: src.balls[i].overText, clip },
    ...(clip ? { snap: snapshot(stateAt(i + 1)) } : {}), wipe: (store.get().wipe || 0) + 1 });
}

function sounds(ev, ball) {
  if (ev.kind === '6' && !ev.extraKind) { rt.excite = 1; rt.waveAt = rt.clock; rt.fireworksAt = rt.clock; rt.fireworksKind = 'six'; audio.cheer(1); }
  else if (ev.kind === 'wicket') { rt.excite = 1; rt.fireworksAt = rt.clock; rt.fireworksKind = 'wicket'; audio.cheer(0.9); if (ball.seq % 2) rt.waveAt = rt.clock; }
  else if (ev.kind === '4') { rt.excite = 0.8; if (ball.seq % 3 === 0) rt.waveAt = rt.clock; audio.cheer(0.75); }
  else if (ev.kind === 'noball') { rt.excite = Math.max(rt.excite, 0.4); audio.cheer(0.4); }
  else if (['1', '2', '3'].includes(ev.kind)) { rt.excite = Math.max(rt.excite, 0.15); audio.cheer(0.22); }
  else if (ev.kind === 'dot' && ball.seq % 3 === 0) audio.groan();
}

function commit() {
  const ev = rt.ev; rt.committed = true;
  if (rt.replaying) {
    if (ev.kind === 'wicket' || ev.kind === '6' || ev.kind === '4') audio.cheer(0.5);
    if (rt.clips && !feedMode()) store.set({ popup: popup(decisionText(ev)) }); // FOUR / SIX / OUT on the picture
    rt.lastWord = decisionText(ev)?.text || ''; rt.scoreTick += 1; return;
  }
  const ball = src.balls[cursor] || ev.ball; const ui = store.get();
  const big = decisionText(ev);
  sounds(ev, ball);
  // The commentator voice speaks only the moments worth hearing (boundaries, wickets, milestones, end of over).
  if (ui.speech) {
    if (feedMode() && src.feed.speak) src.feed.speak(ball); // the Match Centre reads its own short lines
    else { const line = commentatorLine(ball, rt.lang); if (line) speakCall(line, rt.lang); }
  }
  rt.lastWord = big?.text || ''; rt.scoreTick += 1;
  const text = ball.commentary?.[rt.lang] || ball.commentary?.en || '';
  // The scoreboard and ball-by-ball feed reveal this ball now, at the same moment as the 3D view.
  if (!feedMode()) reveal(cursor, true);
  const shown = !feedMode() ? store.get().shown : ui.live && (!ui.shown || ui.shown.seq < ball.seq) ? { seq: ball.seq, state: stateAt(cursor + 1) } : ui.shown;
  const milestone = ball.milestones?.length ? { ...ball.milestones[0], id: (popupId += 1) } : ui.milestone;
  store.set({ shown, snap: snapshot(stateAt(cursor + 1)), popup: big ? popup(big) : ui.popup, milestone,
    caption: { seq: ball.seq, over: ball.overText, who: `${ball.bowler} to ${ball.batter}`, text, tone: markOf(ball) } });
}

function endReplay() {
  rt.play = null; rt.slow = 1; rt.camOverride = null; rt.replaying = false;
  if (rt.clips) {
    rt.clips.k += 1; rt.clips.shown = false; store.set({ replay: null });
    if (rt.clips.k >= rt.clips.list.length) stopClips(); else clipState();
    return;
  }
  if (rt.slotsSaved) rt.slots = rt.slotsSaved;
  store.set({ replay: null, slots: { ...rt.slots }, snap: snapshot(stateAt(cursor)), wipe: (store.get().wipe || 0) + 1 });
}

function finishBall() {
  if (rt.replaying) { endReplay(); return; }
  const ev = rt.ev; const ball = ev.ball; const ui = store.get();
  rt.play = null; rt.slow = 1; rt.camOverride = null;
  if (ball.endOfInnings) {
    const st = stateAt(cursor + 1);
    if (st.result) {
      rt.excite = 1; rt.waveAt = rt.clock; rt.fireworksAt = rt.clock; rt.fireworksKind = 'six'; audio.cheer(1);
      store.set({ popup: popup({ text: 'MATCH OVER', sub: st.result.text, tone: 'six' }) });
    } else if (feedMode()) {
      store.set({ popup: popup({ text: 'INNINGS BREAK', sub: src.feed.note?.(st) || '', tone: 'nb' }) });
    } else if (st.innings[1]) {
      const inn = st.innings[1];
      store.set({ popup: popup({ text: 'INNINGS BREAK', sub: `${st.teams[inn.batting].name} need ${inn.target} to win`, tone: 'nb' }) });
    }
  } else if (ball.wicket && ev.next.striker) {
    // The out batter's figure becomes the new batter.
    const outSlot = rt.slots.A === ball.wicket.player ? 'A' : 'B'; const other = rt.slots[outSlot === 'A' ? 'B' : 'A'];
    rt.slots[outSlot] = ev.next.striker === other ? ev.next.non : ev.next.striker;
  }
  // Feed mode, watching live: a slow-motion replay of a big moment, then an ad on the big screen between overs.
  if (feedMode() && ui.live) {
    const big = (ev.kind === '6' || ev.kind === '4' || ev.kind === 'wicket') && !ev.extraKind;
    if (big && ui.autoReplay) rt.pending.push({ replay: cursor });
    const ad = !stateAt(cursor + 1).result && src.feed.adBreak?.(ball);
    if (ad) rt.pending.push({ ad });
  }
  cursor += 1;
  store.set({ slots: { ...rt.slots }, cursor, ...(cursor >= total() ? { live: true } : {}) });
}

// ---- Highlight clips: a sponsor card, then each chosen ball replayed in slow motion ----
function clipState() {
  const c = rt.clips; const i = c.list[c.k];
  store.set({ clip: { k: c.k, n: c.list.length, i, title: c.titles?.[c.k] || src.balls[i]?.overText, sponsor: c.sponsor } });
}
export function playClips(list, { titles, sponsor } = {}) {
  if (!list?.length || !total()) return;
  rt.play = null; rt.replaying = false; rt.pending = []; rt.holdUntil = 0; rt.ad = null;
  rt.clips = { list, titles, sponsor, k: 0, shown: false };
  store.set({ live: false, paused: false, ad: null, replay: null, popup: null }); clipState();
}
// The main match: every wicket, six and four so far, in order. After the last one the view goes back to live.
const surname = (n = '') => n.split(' ').at(-1);
export function playHighlights() {
  const list = timelineMarks().filter((mk) => mk.tone !== 'innings').map((mk) => mk.i);
  playClips(list, { titles: list.map((i) => {
    const b = src.balls[i];
    return b.wicket ? `${b.wicket.player} is out` : `${surname(b.batter)} hits a ${b.batRuns === 6 ? 'SIX' : 'FOUR'} off ${surname(b.bowler)}`;
  }) });
}
export function clipStep(d) {
  if (!rt.clips) return;
  const k = Math.max(0, Math.min(rt.clips.list.length - 1, rt.clips.k + d));
  rt.play = null; rt.replaying = false; rt.clips.k = k; rt.clips.shown = false; store.set({ replay: null, bumper: null, popup: null, paused: false }); clipState();
}
export function stopClips() {
  if (!rt.clips) return;
  rt.clips = null; rt.play = null; rt.replaying = false;
  store.set({ clip: null, bumper: null, replay: null });
  goLive();
}

// ---- Called every frame by the scene ----
export function tick(dt) {
  const ui = store.get(); rt.clock += dt;
  rt.excite = Math.max(0, rt.excite - dt * 0.22);
  if (!src.states || ui.paused) return;
  if (!rt.play) {
    if (rt.clips) { // highlight clips
      const c = rt.clips;
      if (!c.shown) { c.shown = true; c.bumperEnd = rt.clock + (c.sponsor ? BUMPER_S : TITLE_S); store.set({ bumper: { sponsor: c.sponsor, k: c.k } }); return; }
      if (rt.clock < c.bumperEnd) return;
      store.set({ bumper: null }); startReplay(c.list[c.k], true);
    } else if (rt.holdUntil) { // an ad break on the big screen
      if (rt.clock < rt.holdUntil) return;
      rt.holdUntil = 0; rt.ad = null; rt.scoreTick += 1; store.set({ ad: null });
      return;
    } else if (rt.pending.length) {
      const next = rt.pending.shift();
      if (next.replay !== undefined) startReplay(next.replay);
      else { rt.ad = next.ad; rt.holdUntil = rt.clock + next.ad.ms / 1000 / Math.max(1, ui.speed); rt.scoreTick += 1; store.set({ ad: next.ad }); return; }
    } else {
      if (cursor >= total()) {
        // Waiting for the next ball. In feed mode the director asks for it, so the match moves at the 3D's pace.
        if (feedMode() && ui.live && src.feed.live && asked !== total()) { asked = total(); src.feed.onNeedBall?.(); }
        return;
      }
      const b = src.balls[cursor];
      // Live server match: give the AI commentary a moment to arrive, so the 3D shot can follow what it says.
      if (!feedMode()) {
        const fresh = performance.now() - (src.arrived.get(b.seq) || 0) < WAIT_FOR_AI_MS;
        if (ui.live && cursor === total() - 1 && fresh && b.commentarySource !== 'ai-live') return;
      }
      startBall(cursor);
    }
  }
  // Re-plan if a better (AI) line arrived before the bat met the ball: same delivery, the shot follows the new words.
  const b = src.balls[cursor];
  if (!feedMode() && !rt.replaying && b && !rt.hitDone && rt.t < T.contact - 0.35 && (b.commentary?.en || '') !== rt.planText) {
    const ev = liveEvent(src.balls, src.states, cursor); rt.ev = ev; rt.play = planPlay(ev, rt.slots, ev.next); rt.planText = ev.text;
  }
  const p = rt.play;
  let speed = ui.speed;
  if (rt.replaying) speed = rt.clips ? 0.6 * ui.speed : REPLAY_SPEED * Math.max(1, ui.speed * 0.75);
  else if (ui.live && !feedMode()) {
    // Live server match: normal speed (1x), the same pace as the match. Only a long ball (a chase to the rope) is
    // played a little faster so it fits before the next ball, and if balls are waiting (the tab was hidden) it catches up.
    const waiting = total() - 1 - cursor; speed = Math.max(1, p.end / Math.max(1, ballSeconds - 0.2)) * (waiting > 0 ? 1 + waiting * 0.75 : 1);
  } else if (ui.live) { const waiting = total() - 1 - cursor; speed = ui.speed * (waiting > 0 ? 1 + waiting * 0.75 : 1); }
  // The in-play slow motion (server mode only; feed mode shows a full replay after the ball instead).
  const slowNow = !feedMode() && !rt.replaying && ui.autoReplay && p.slowmo && rt.t >= p.slowmo[0] && rt.t <= p.slowmo[1];
  rt.slow += ((slowNow ? 0.35 : 1) - rt.slow) * Math.min(1, dt * 10);
  if (rt.replaying) rt.camOverride = rt.t > 1.0 && rt.t <= p.tEnd - 0.3 ? (p.follow || !p.slowmo ? 'follow' : 'replay') : null;
  else rt.camOverride = !feedMode() && ui.autoReplay && p.slowmo && rt.t >= p.slowmo[0] && rt.t <= p.tEnd - 0.6 ? (p.follow ? 'follow' : 'replay') : null;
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
  if (rt.clips) { rt.clips = null; store.set({ clip: null, bumper: null }); } // picking a ball (or a new match) ends the highlights
  cursor = Math.max(0, Math.min(total() - 1, Math.round(i)));
  rt.play = null; rt.slow = 1; rt.camOverride = null; rt.committed = false; rt.replaying = false; rt.pending = []; rt.holdUntil = 0; rt.ad = null;
  const st = stateAt(cursor); const b = src.balls[cursor];
  rt.slots = { A: b.batter, B: b.nonStriker }; rt.field = fieldFor(st, b); rt.teams = st.teams; rt.scoreTick += 1; rt.lastWord = '';
  store.set({ live, cursor, total: total(), marks: timelineMarks(), snap: snapshot(st), popup: null, caption: null, replay: null, ad: null,
    field: rt.field, slots: { ...rt.slots } });
  reveal(cursor, false);
}
const isLiveEdge = (i) => i >= total() - 1;
const tenSeconds = () => Math.max(1, Math.round(10 / ballSeconds)); // 10 s of match time, at least one ball
// While highlights play, back and forward move between the clips.
export const back10 = () => (rt.clips ? clipStep(-1) : seek(cursor - tenSeconds()));
export const forward10 = () => { if (rt.clips) { clipStep(1); return; } const i = cursor + tenSeconds(); seek(i, { live: isLiveEdge(i) }); };
export const replayLast = () => seek(rt.play ? cursor : cursor - 1);
export const goLive = () => {
  seek(total() - 1, { live: true }); store.set({ paused: false });
};
export const scrubTo = (i) => seek(i, { live: isLiveEdge(i) });
export function togglePause() {
  const ui = store.get();
  // Server match: pausing while live means falling behind live, like a video stream.
  // Feed match: the match itself waits for the 3D view, so pausing pauses the match and LIVE stays on.
  if (feedMode()) store.set({ paused: !ui.paused });
  else store.set({ paused: !ui.paused, live: ui.paused ? ui.live : false });
}
export function setMuted(m) { audio.setMuted(m); store.set({ muted: m }); }
export function setSpeech(on) {
  if (!on) stopSpeaking();
  store.set({ speech: on });
  if (on) window.dispatchEvent(new CustomEvent('krikbuzz:voice', { detail: '3d' })); // the feed's read-aloud steps aside
}
export const unlockAudio = () => audio.initAudio(store.get().muted);
// Feed mode: is the 3D view pulling this match's balls itself right now (live, no clips)? Paused also holds the match.
export const holdsMatch = (key) => src.mode === 'feed' && src.key === key && (store.get().paused || (store.get().live && !rt.clips));
// Feed mode: leave the 3D view (the page closed). The match goes back to the background clock.
export function releaseFeed() { if (src.mode === 'feed') { src.key = null; src.feed = null; resetRuntime(); store.set({ paused: false }); } }

// "Inns 1 · 3.2" for a point on the timeline.
export function ballLabel(i) {
  const b = src.balls[Math.max(0, Math.min(total() - 1, i))];
  return b ? `Inns ${b.innings} · ${b.overText}` : '';
}
