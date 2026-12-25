// The director runs the match: it starts each ball, moves the clock every frame, and shows the result
// (score, commentary, popup, crowd, sound) at the moment the animation makes it clear, not before.
import { currentInnings } from '@engine/scoring.js';
import { say } from '../../lib/speech.js';
import * as audio from './audio/crowdAudio.js';
import { POSITIONS, T } from './constants.js';
import { commentaryLine, decisionText } from './engine/commentary.js';
import { planPlay } from './engine/planPlay.js';
import { createMatch, fieldingSide, lineups, playBall, snapshot } from './engine/simMatch.js';
import { rt, store } from './store.js';

let popupId = 0;
const popup = (p) => (p ? { ...p, id: (popupId += 1) } : null);

// The mark shown in the "this over" tracker: 1 • 4 W 6 wd 2
export function markOf(ball) {
  if (ball.wicket) return { m: 'W', tone: 'out' };
  if (ball.extra?.type === 'wide') return { m: 'wd', tone: 'extra' };
  if (ball.extra?.type === 'noball') return { m: ball.batRuns ? `${ball.batRuns}nb` : 'nb', tone: 'extra' };
  if (ball.batRuns === 6 || ball.batRuns === 4) return { m: String(ball.batRuns), tone: ball.batRuns === 6 ? 'six' : 'four' };
  return { m: ball.batRuns ? String(ball.batRuns) : '•', tone: 'plain' };
}

function openers() {
  const inn = currentInnings(rt.sim.state);
  rt.slots = { A: inn.batters[inn.striker].name, B: inn.batters[inn.nonStriker].name };
}

export function newGame(overs = store.get().overs) {
  rt.sim = createMatch(overs); rt.play = null; rt.ev = null; rt.t = 0; rt.committed = false; rt.step = false; rt.slow = 1; rt.camOverride = null;
  openers(); rt.field = fieldingSide(rt.sim.state, null); rt.scoreTick += 1; rt.lastWord = '';
  store.set({ overs, running: false, over: false, snap: snapshot(rt.sim), lines: [], thisOver: [], teams: lineups(rt.sim),
    popup: popup({ text: 'TOSS', sub: snapshot(rt.sim).toss, tone: 'nb' }), field: rt.field, slots: { ...rt.slots } });
}

function startBall() {
  const ev = playBall(rt.sim);
  const inn = currentInnings(rt.sim.state);
  const same = inn.number === ev.inningsNumber && !rt.sim.state.result && !inn.done;
  const next = same ? { striker: inn.batters[inn.striker]?.name, non: inn.batters[inn.nonStriker]?.name } : { striker: null, non: null };
  rt.ev = ev; rt.next = next; rt.field = ev.field; rt.play = planPlay(ev, rt.slots, next);
  rt.t = 0; rt.committed = false; rt.hitDone = false;
  store.set({ field: ev.field, slots: { ...rt.slots } });
}

function commit() {
  const ev = rt.ev; const ui = store.get(); rt.committed = true;
  const label = POSITIONS.find((p) => p.id === (ev.catcher || ev.runOutBy))?.label;
  const text = commentaryLine(ev, label); const mark = markOf(ev.ball); const big = decisionText(ev);
  const thisOver = ev.startsOver ? [mark] : [...ui.thisOver, mark];
  // Crowd and sound: a six or a wicket brings the stands to their feet.
  if (ev.kind === '6') { rt.excite = 1; rt.waveAt = rt.clock; rt.fireworksAt = rt.clock; rt.fireworksKind = 'six'; audio.cheer(1); }
  else if (ev.kind === 'wicket') { rt.excite = 1; rt.fireworksAt = rt.clock; rt.fireworksKind = 'wicket'; audio.cheer(0.9); if (Math.random() < 0.5) rt.waveAt = rt.clock; }
  else if (ev.kind === '4') { rt.excite = 0.8; if (Math.random() < 0.35) rt.waveAt = rt.clock; audio.cheer(0.75); }
  else if (ev.kind === 'noball') { rt.excite = Math.max(rt.excite, 0.4); audio.cheer(0.4); }
  else if (['1', '2', '3'].includes(ev.kind)) { rt.excite = Math.max(rt.excite, 0.15); audio.cheer(0.22); }
  else if (ev.kind === 'dot' && Math.random() < 0.3) audio.groan();
  if (ui.speech) say(text, 'en');
  rt.lastWord = big?.text || ''; rt.scoreTick += 1;
  store.set({ snap: snapshot(rt.sim), teams: lineups(rt.sim), thisOver, popup: big ? popup(big) : ui.popup,
    lines: [{ id: ev.ball.seq, text, tone: mark.tone }, ...ui.lines].slice(0, 120) });
}

function finishBall() {
  const ev = rt.ev; const st = rt.sim.state; const inn = currentInnings(st);
  rt.play = null; rt.step = false; rt.slow = 1; rt.camOverride = null;
  if (ev.ball.endOfInnings) {
    if (st.result) {
      rt.excite = 1; rt.waveAt = rt.clock; rt.fireworksAt = rt.clock; rt.fireworksKind = 'six'; audio.cheer(1);
      store.set({ over: true, running: false, popup: popup({ text: 'MATCH OVER', sub: st.result.text, tone: 'six' }) });
    } else {
      openers(); rt.field = fieldingSide(st, null);
      store.set({ thisOver: [], field: rt.field, slots: { ...rt.slots }, snap: snapshot(rt.sim),
        popup: popup({ text: 'INNINGS BREAK', sub: `${st.teams[inn.batting].name} need ${inn.target} to win`, tone: 'nb' }) });
    }
    return;
  }
  // After a wicket the out batter's figure becomes the new batter.
  if (ev.ball.wicket && rt.next.striker) {
    const outSlot = rt.slots.A === ev.ball.wicket.player ? 'A' : 'B'; const other = rt.slots[outSlot === 'A' ? 'B' : 'A'];
    rt.slots[outSlot] = rt.next.striker === other ? rt.next.non : rt.next.striker;
  }
  store.set({ slots: { ...rt.slots } });
}

// Called every frame by the scene.
export function tick(dt) {
  const ui = store.get(); rt.clock += dt;
  rt.excite = Math.max(0, rt.excite - dt * 0.22);
  if (!rt.sim || ui.over || !(ui.running || rt.step)) return;
  if (!rt.play) startBall();
  const p = rt.play;
  const slowNow = ui.autoReplay && p.slowmo && rt.t >= p.slowmo[0] && rt.t <= p.slowmo[1];
  rt.slow += ((slowNow ? 0.35 : 1) - rt.slow) * Math.min(1, dt * 10);
  rt.camOverride = ui.autoReplay && p.slowmo && rt.t >= p.slowmo[0] && rt.t <= p.tEnd - 0.6 ? (p.follow ? 'follow' : 'replay') : null;
  rt.t += dt * ui.speed * rt.slow;
  if (!rt.hitDone && rt.t >= T.contact) {
    rt.hitDone = true; const k = rt.ev.kind;
    if (!['wide'].includes(k) && rt.ev.wicketType !== 'bowled' && rt.ev.wicketType !== 'lbw' && rt.ev.wicketType !== 'stumped') audio.batHit(k === '6' || k === '4' ? 1.2 : 0.7);
  }
  if (!rt.committed && rt.t >= p.tResolve) commit();
  if (rt.t >= p.end) finishBall();
}

// ---- Buttons ----
export function start() { const ui = store.get(); audio.initAudio(ui.muted); if (ui.over || !rt.sim) newGame(ui.overs); store.set({ running: true, popup: null }); }
export function pause() { store.set({ running: false }); }
export function nextBall() { const ui = store.get(); audio.initAudio(ui.muted); if (ui.over) newGame(ui.overs); store.set({ running: false }); rt.step = true; }
export function setOvers(overs) { newGame(overs); }
export function setMuted(m) { audio.setMuted(m); store.set({ muted: m }); }
