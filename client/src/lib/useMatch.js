// Keeps the whole match in the browser: loads it once, then plays every live ball through the scoring engine.
import { useCallback, useEffect, useRef, useState } from 'react';
import { applyBall, outcomeOf } from '@engine/scoring.js';
import { api } from './api.js';

const EMPTY = { status: 'loading', state: null, balls: [], loopStartSeq: 0, lastResult: null, summaries: [], chat: [],
  viewers: 0, fans: 0, ballMs: 8000, board: null, split: null, overResult: null, delay: null, caughtUp: 0, error: null, flash: null };

export function useMatch(matchId) {
  const [m, setM] = useState(EMPTY);
  const ref = useRef(EMPTY);        // newest value, readable inside socket events
  const ws = useRef(null);
  const reactionFns = useRef(new Set());
  const set = useCallback((patch) => { ref.current = { ...ref.current, ...patch }; setM(ref.current); }, []);

  useEffect(() => {
    let dead = false; let tries = 0; let timer; let ping; let clock = null; let bestRtt = Infinity; let loading = null;

    // Play balls on top of what we have. Returns false when there is a hole and a full reload is needed.
    const play = (list, live) => {
      let { state } = ref.current; const balls = [...ref.current.balls]; let flash = ref.current.flash;
      for (const b of list) {
        if (b.seq <= state.seq) continue;
        if (b.seq !== state.seq + 1 || b.loop !== state.loop) return false;
        ({ state } = applyBall(state, outcomeOf(b)));
        balls.push(b);
        if (live) flash = b.wicket ? { seq: b.seq, kind: 'OUT' } : b.batRuns === 6 ? { seq: b.seq, kind: 'SIX' } : b.batRuns === 4 ? { seq: b.seq, kind: 'FOUR' } : flash;
      }
      set({ state, balls, flash });
      return true;
    };

    const load = () => {
      loading ||= (async () => {
        const d = await api(`/matches/${matchId}`);
        const [{ balls }, { summaries }, chat] = await Promise.all([
          api(`/matches/${matchId}/balls?since=${d.loopStartSeq}`), api(`/matches/${matchId}/summaries`),
          api(`/matches/${matchId}/chat`).catch(() => ({ messages: ref.current.chat }))]);
        if (dead) return;
        const mine = balls.filter((b) => b.loop === d.state.loop);
        set({ state: d.state, balls: mine.filter((b) => b.seq <= d.state.seq), loopStartSeq: d.loopStartSeq, lastResult: d.lastResult,
          summaries, chat: chat.messages, viewers: d.match.viewers, fans: d.fans ?? ref.current.fans, ballMs: d.ballMs || ref.current.ballMs, error: null, savedAt: d.serverTime });
        play(mine, false);
      })().finally(() => { loading = null; });
      return loading;
    };

    const onMessage = async (e) => {
      const msg = JSON.parse(e.data); const cur = ref.current;
      switch (msg.type) {
        case 'hello': {
          const caughtUp = msg.missed;
          set({ status: 'live', viewers: msg.viewers, caughtUp });
          if (caughtUp) setTimeout(() => !dead && set({ caughtUp: 0 }), 5000);
          break;
        }
        case 'ball':
          if (clock !== null) set({ delay: Math.max(1, Math.round(Date.now() + clock - msg.ts)) });
          if (!play([msg], true)) await load().catch(() => ws.current?.close());
          break;
        case 'match': set({ state: msg.state, balls: [], loopStartSeq: msg.loopStartSeq, lastResult: msg.lastResult, split: null, chat: [] }); break; // a new match has its own, empty chat
        case 'commentary': set({ balls: cur.balls.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.commentary, commentarySource: msg.source } : b)) }); break;
        case 'chat': set({ chat: [...cur.chat.filter((c) => c.id !== msg.message.id), msg.message].slice(-100) }); break;
        case 'viewers': set({ viewers: msg.count }); break;
        case 'fans': set({ fans: msg.count }); break; // a new fan ID just logged in
        case 'speed': set({ ballMs: msg.ms }); break; // an admin changed how often a ball is bowled
        case 'leaderboard': set({ board: msg }); break;
        case 'prediction_split': set({ split: msg }); break;
        case 'over_result': set({ overResult: msg }); break;
        case 'summary': set({ summaries: [msg, ...cur.summaries.filter((s) => s.loop !== msg.loop || s.innings !== msg.innings)].slice(0, 4) }); break;
        case 'reaction': reactionFns.current.forEach((f) => f(msg.emoji)); break;
        case 'pong': {
          const rtt = Date.now() - msg.t; // the fastest round trip gives the best clock match
          if (rtt <= bestRtt) { bestRtt = rtt; clock = msg.serverTime + rtt / 2 - Date.now(); }
          break;
        }
        default:
      }
    };

    // Messages are handled strictly one after another, even while a reload is running.
    let chain = Promise.resolve();
    const connect = () => {
      if (dead) return;
      const url = `${location.origin.replace(/^http/, 'ws')}/ws?matchId=${matchId}&since=${ref.current.state.seq}`;
      const s = new WebSocket(url); ws.current = s;
      const sendPing = () => s.readyState === 1 && s.send(JSON.stringify({ type: 'ping', t: Date.now() }));
      s.onopen = () => { tries = 0; sendPing(); setTimeout(sendPing, 600); clearInterval(ping); ping = setInterval(sendPing, 10000); };
      s.onmessage = (e) => { chain = chain.then(() => (dead || ws.current !== s ? null : onMessage(e))).catch(console.error); };
      s.onclose = () => { if (!dead && ws.current === s) retry(); };
    };
    // 0.5 s, 1 s, 2 s ... up to 8 s, with a random part so all fans do not return at the same instant.
    const retry = () => {
      clearTimeout(timer); clearInterval(ping);
      set({ status: navigator.onLine === false ? 'offline' : 'reconnecting' });
      timer = setTimeout(start, Math.min(8000, 500 * 2 ** tries) * (0.6 + Math.random() * 0.4)); tries += 1;
    };
    const start = async () => {
      if (dead) return;
      if (!ref.current.state) {
        try { await load(); } catch (e) { if (dead) return; set({ status: 'error', error: e.message }); clearTimeout(timer); timer = setTimeout(start, 4000); return; }
      }
      connect();
    };
    const online = () => { tries = 0; clearTimeout(timer); if (ws.current?.readyState !== 1) start(); };
    const offline = () => { set({ status: 'offline' }); ws.current?.close(); };
    window.addEventListener('online', online); window.addEventListener('offline', offline);
    start();
    return () => { dead = true; clearTimeout(timer); clearInterval(ping); ws.current?.close();
      window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, [matchId, set]);

  const react = useCallback((emoji) => { if (ws.current?.readyState === 1) ws.current.send(JSON.stringify({ type: 'reaction', emoji })); }, []);
  const onReaction = useCallback((fn) => { reactionFns.current.add(fn); return () => reactionFns.current.delete(fn); }, []);
  return { ...m, react, onReaction };
}
