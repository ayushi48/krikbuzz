import { useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { Card, Note } from './ui.jsx';

const IDEAS = ['Who is the top scorer?', 'Best bowler so far?', 'How many runs in the powerplay?', 'What is the run rate?', 'Who won the toss?', 'What happened in the last over?'];
const Speech = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const VOICE = { en: 'en-IN', hing: 'hi-IN', hi: 'hi-IN' };

export default function Ask({ lang }) {
  const [q, setQ] = useState(''); const [items, setItems] = useState([]); const [busy, setBusy] = useState(false); const [error, setError] = useState(null); const [hearing, setHearing] = useState(false);
  const rec = useRef(null);
  const speak = (text) => { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = VOICE[lang]; speechSynthesis.speak(u); };

  const ask = async (question, aloud = false) => {
    if (!question.trim() || busy) return; setBusy(true); setError(null);
    try { const a = await api('/matches/demo/ask', { method: 'POST', body: { question, lang } }); setItems((x) => [{ id: Date.now(), question, ...a }, ...x].slice(0, 12)); setQ(''); if (aloud) speak(a.answer); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const listen = () => {
    if (hearing) { rec.current?.stop(); return; }
    const r = new Speech(); rec.current = r; r.lang = 'en-IN'; r.interimResults = true; setError(null);
    r.onresult = (e) => { const t = [...e.results].map((x) => x[0].transcript).join(''); setQ(t); if (e.results[e.results.length - 1].isFinal) ask(t, true); };
    r.onerror = (e) => setError(e.error === 'not-allowed' ? 'Allow the microphone in your browser to ask by voice.' : 'I did not hear that. Try again.');
    r.onend = () => setHearing(false); setHearing(true); r.start();
  };
  const proof = (e) => (e.balls === 1 ? `Counted from ball ${e.from} of innings ${e.innings[0]}` : `Counted from ${e.balls} balls, innings ${e.innings.join(' and ')}, ${e.from} to ${e.to}`);

  return (
    <Card title="Ask the match">
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2"><label className="sr-only" htmlFor="ask-text">Your question</label>
        <input id="ask-text" className="field" maxLength={300} value={q} onChange={(e) => setQ(e.target.value)} placeholder={hearing ? 'Listening' : 'Who is the top scorer?'} autoComplete="off" />
        {Speech && <button type="button" onClick={listen} aria-pressed={hearing} aria-label={hearing ? 'Stop listening' : 'Ask by voice'} className="btn-plain shrink-0"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></button>}
        <button className="btn shrink-0" disabled={busy || !q.trim()}>{busy ? 'Checking' : 'Ask'}</button></form>
      {error && <div className="mt-2"><Note bad>{error}</Note></div>}
      <ul className="flex flex-wrap gap-2 mt-3">{IDEAS.map((i) => <li key={i}><button type="button" disabled={busy} onClick={() => ask(i)} className="min-h-11 px-3.5 text-sm rounded-full bg-sunk border border-line hover:border-turf hover:text-turf transition text-left">{i}</button></li>)}</ul>
      <div aria-live="polite" className="mt-4 space-y-4">
        {!items.length && <p className="text-soft">Every answer is counted from the balls bowled in this match. If the data can't answer, I'll say so.</p>}
        {items.map((a) => <article key={a.id} className="enter border-t border-line pt-3"><h3 className="text-soft">{a.question}</h3><p className="mt-1 text-lg leading-snug">{a.answer}</p>
          <p className="flex items-center justify-between gap-3 text-sm text-soft">{a.evidence ? proof(a.evidence) : a.refused ? 'Not in the match data' : 'From the match details'}
            {'speechSynthesis' in window && <button type="button" onClick={() => speak(a.answer)} className="min-h-11 px-2 font-semibold text-turf">Read aloud</button>}</p></article>)}
      </div>
    </Card>);
}
