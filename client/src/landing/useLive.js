// The landing page shows the REAL match, not a fake one.
// It loads the score once, then listens to the same WebSocket every fan uses.
import { useEffect, useState } from 'react';

const overs = (legalBalls) => `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
const EMPTY = { status: 'loading', teams: {}, innings: [], venue: '', viewers: 0, balls: [], delay: null, result: null, seq: 0 };

export function useLive() {
  const [live, setLive] = useState(EMPTY);

  useEffect(() => {
    let dead = false; let ws; let timer; let tries = 0; let seq = 0;
    const get = (path) => fetch(path).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

    const start = async () => {
      try {
        const { matches } = await get('/api/matches');
        const m = matches.find((x) => x.id === 'demo') || matches[0];
        const { balls } = await get(`/api/matches/${m.id}/balls?since=${Math.max(0, m.seq - 8)}`);
        if (dead) return;
        seq = m.seq;
        const s0 = m.innings[0]?.score; const maxBalls = s0 ? s0.legalBalls + s0.ballsLeft : 120; // balls in one innings
        setLive({ ...EMPTY, status: 'live', maxBalls, teams: Object.fromEntries(m.teams.map((t) => [t.id, t])), innings: m.innings,
          venue: m.venue, viewers: m.viewers, result: m.result, seq, balls: balls.filter((b) => b.seq <= m.seq && b.loop === m.loop).slice(-8) });
        connect(m.id);
      } catch {
        if (dead) return;
        setLive((x) => ({ ...x, status: 'offline' }));
        timer = setTimeout(start, 4000);
      }
    };

    const onBall = (b) => setLive((x) => {
      const innings = x.innings.filter((i) => i.number !== b.innings);
      innings.push({ number: b.innings, batting: b.batting, score: { runs: b.score.runs, wickets: b.score.wickets, legalBalls: b.score.legalBalls, overs: overs(b.score.legalBalls) } });
      innings.sort((p, q) => p.number - q.number);
      const delay = Date.now() - b.ts; // same clock on one computer; hidden if the clocks clearly differ
      return { ...x, innings, seq: b.seq, balls: [...x.balls, b].slice(-8), delay: delay > 0 && delay < 5000 ? delay : x.delay };
    });

    const connect = (id) => {
      ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/ws?matchId=${id}&since=${seq}`);
      ws.onopen = () => { tries = 0; };
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === 'ball' && msg.seq > seq) { seq = msg.seq; onBall(msg); }
        else if (msg.type === 'commentary') setLive((x) => ({ ...x, balls: x.balls.map((b) => (b.seq === msg.seq ? { ...b, commentary: msg.commentary, commentarySource: msg.source } : b)) }));
        else if (msg.type === 'viewers' || msg.type === 'hello') setLive((x) => ({ ...x, viewers: msg.count ?? msg.viewers ?? x.viewers }));
        else if (msg.type === 'match') { ws.onclose = null; ws.close(); start(); } // a new match started: load it fresh
      };
      ws.onclose = () => { if (dead) return; setLive((x) => ({ ...x, status: 'reconnecting' })); timer = setTimeout(start, Math.min(8000, 500 * 2 ** tries++)); };
    };

    start();
    return () => { dead = true; clearTimeout(timer); if (ws) { ws.onclose = null; ws.close(); } };
  }, []);

  return live;
}
