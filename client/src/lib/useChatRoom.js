// The fan chat room of one Match Centre match: its messages, reactions, and how many fans are here.
// (The main match gets all this through useMatch, together with the balls.)
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const EMPTY = { status: 'loading', chat: [], viewers: 0, fans: 0 };
export function useChatRoom(id) {
  const [m, setM] = useState(EMPTY); const ws = useRef(null); const fns = useRef(new Set());
  useEffect(() => {
    let dead = false; let timer; let tries = 0; setM(EMPTY);
    const patch = (p) => { if (!dead) setM((x) => ({ ...x, ...(typeof p === 'function' ? p(x) : p) })); };
    const retry = () => { if (dead) return; patch({ status: 'reconnecting' }); clearTimeout(timer); timer = setTimeout(start, Math.min(8000, 500 * 2 ** tries) * (0.6 + Math.random() * 0.4)); tries += 1; };
    // Listen first, then load: a message sent in between is never lost.
    const start = () => {
      const s = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/ws?matchId=${id}`); ws.current = s;
      s.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === 'hello') {
          tries = 0; patch({ status: 'live', viewers: msg.viewers });
          api(`/matches/${id}/chat`).then((d) => patch((x) => ({ fans: d.fans, chat: [...d.messages, ...x.chat.filter((c) => !d.messages.some((y) => y.id === c.id))].sort((a, b) => a.at - b.at).slice(-100) }))).catch(() => s.close());
        } else if (msg.type === 'chat') patch((x) => ({ chat: [...x.chat.filter((c) => c.id !== msg.message.id), msg.message].slice(-100) }));
        else if (msg.type === 'viewers') patch({ viewers: msg.count });
        else if (msg.type === 'fans') patch({ fans: msg.count });
        else if (msg.type === 'reaction') fns.current.forEach((f) => f(msg.emoji));
      };
      s.onclose = () => { if (ws.current === s) retry(); };
    };
    start();
    return () => { dead = true; clearTimeout(timer); const s = ws.current; ws.current = null; s?.close(); };
  }, [id]);
  const react = useCallback((emoji) => { if (ws.current?.readyState === 1) ws.current.send(JSON.stringify({ type: 'reaction', emoji })); }, []);
  const onReaction = useCallback((fn) => { fns.current.add(fn); return () => fns.current.delete(fn); }, []);
  return { ...m, react, onReaction };
}
