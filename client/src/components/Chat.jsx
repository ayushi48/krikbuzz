import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { Card, Note } from './ui.jsx';
import { Reactions } from './Feed.jsx';

export default function Chat({ m, user, needLogin, tall, matchId = 'demo', title = '', onLogOut = null }) {
  const [text, setText] = useState(''); const [error, setError] = useState(null); const [busy, setBusy] = useState(false); const [wait, setWait] = useState(0);
  const list = useRef(null); const stick = useRef(true);
  useEffect(() => { const el = list.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [m.chat.length]);
  useEffect(() => { if (!wait) return undefined; const t = setTimeout(() => { setWait(wait - 1); if (wait === 1) setError(null); }, 1000); return () => clearTimeout(t); }, [wait]);

  const send = async (e) => {
    e.preventDefault(); if (!text.trim()) return; if (!user) { needLogin(); return; }
    setBusy(true); setError(null); stick.current = true;
    try { await api(`/matches/${matchId}/chat`, { method: 'POST', body: { text } }); setText(''); }
    catch (err) { setError(err.status === 429 ? 'You can send 5 messages in 10 seconds.' : err.message); if (err.retryAfter) setWait(err.retryAfter); } finally { setBusy(false); }
  };
  return (
    <Card title="Fan chat" action={<span className="text-right text-sm text-soft num">{m.fans} fan{m.fans === 1 ? '' : 's'} logged in · {m.viewers} watching</span>}>
      {(title || onLogOut) && <p className="-mt-1 mb-3 flex items-center justify-between gap-3 text-sm text-soft"><span className="font-semibold text-ink">{title}</span>
        {onLogOut && (user ? <span>{user.name} · <button type="button" onClick={onLogOut} className="min-h-8 font-semibold text-turf hover:underline">Log out</button></span> : <button type="button" onClick={needLogin} className="min-h-8 font-semibold text-turf hover:underline">Log in</button>)}</p>}
      <ul ref={list} tabIndex={0} role="log" aria-label="Chat messages" onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }} className={`${tall ? 'h-[calc(100dvh-19rem)] min-h-80' : 'h-[48vh] min-h-64'} overflow-y-auto space-y-3 pr-1`}>
        {!m.chat.length && <li className="h-full grid place-items-center text-soft text-center">No messages yet. Say something about the last ball.</li>}
        {m.chat.map((c) => <li key={c.id} className={c.userId === user?.id ? 'text-right' : ''}>
          <span className="text-sm text-soft">{c.name}{c.role === 'admin' && ' (admin)'} <time dateTime={new Date(c.at).toISOString()} className="num">{new Date(c.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></span>
          <p className={`enter w-fit max-w-[85%] rounded-2xl px-3.5 py-2 text-left break-words ${c.userId === user?.id ? 'ml-auto rounded-br-md bg-linear-to-b from-[#5cf7bd] to-[#1fd18c] text-[#03140d]' : 'rounded-bl-md bg-sunk border border-line'}`}>{c.text}</p></li>)}
      </ul>
      <div className="mt-3"><Reactions m={m} /></div>
      <form onSubmit={send} className="flex gap-2 mt-3"><label className="sr-only" htmlFor="chat-text">Message</label>
        <input id="chat-text" className="field" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={user ? 'Write a message' : 'Join to write a message'} autoComplete="off" />
        <button className="btn shrink-0" disabled={busy || wait > 0 || !text.trim()}>{busy ? 'Sending' : wait ? `${wait} s` : 'Send'}</button></form>
      <div className="min-h-6 mt-1">{error && <Note bad>{error}</Note>}</div>
    </Card>);
}
