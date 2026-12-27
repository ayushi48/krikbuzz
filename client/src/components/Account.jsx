import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { Modal, Note } from './ui.jsx';

let gsi; // Google's script is loaded once, and only when someone opens the login box
const loadGoogle = () => { gsi ||= window.google?.accounts ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { gsi = null; s.remove(); no(); }; document.head.append(s); }); return gsi; };

function GoogleButton({ signup, onCredential }) {
  const box = useRef(null); const [state, setState] = useState('loading'); const send = useRef(onCredential); send.current = onCredential;
  useEffect(() => {
    let dead = false;
    (async () => {
      const { googleClientId } = await api('/config');
      if (!googleClientId) { if (!dead) setState('off'); return; }
      await loadGoogle();
      if (dead) return;
      window.google.accounts.id.initialize({ client_id: googleClientId, callback: (r) => send.current(r.credential) });
      box.current.replaceChildren();
      window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', text: signup ? 'signup_with' : 'signin_with', width: Math.min(400, box.current.clientWidth) });
      setState('ready');
    })().catch(() => { if (!dead) setState('failed'); });
    return () => { dead = true; };
  }, [signup]);
  if (state === 'off') return null;
  return <div className="mb-3"><div ref={box} className="min-h-11 [color-scheme:light]" />{state === 'failed' && <Note>Google sign-in could not load. Use your email below.</Note>}</div>;
}

export function Login({ open, onClose, onUser, start = 'login' }) {
  const [mode, setMode] = useState(start);
  useEffect(() => { if (open) setMode(start === 'signup' ? 'signup' : 'login'); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [f, setF] = useState({ name: '', email: '', password: '' }); const [error, setError] = useState(null); const [busy, setBusy] = useState(false);
  const go = async (path, body) => { setBusy(true); setError(null); try { onUser(await api(path, { method: 'POST', body })); onClose(); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  const input = (k, label, type, auto) => <label className="block"><span className="block font-medium mb-1">{label}</span><input className="field" type={type} autoComplete={auto} required minLength={k === 'password' && mode === 'signup' ? 6 : undefined} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  const signup = mode === 'signup';
  return (
    <Modal open={open} onClose={onClose} title={signup ? 'Create account' : 'Log in'}>
      <GoogleButton signup={signup} onCredential={(credential) => go('/auth/google', { credential })} />
      <button type="button" className="btn w-full" disabled={busy} onClick={() => go('/auth/guest', {})}>Try as a fan, no sign up</button>
      <p className="my-4 text-center text-soft">or use your email</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); go(signup ? '/auth/signup' : '/auth/login', f); }}>
        {signup && input('name', 'Name', 'text', 'name')}{input('email', 'Email', 'email', 'email')}{input('password', 'Password', 'password', signup ? 'new-password' : 'current-password')}
        {error && <Note bad>{error}</Note>}
        <button className="btn-plain w-full" disabled={busy}>{busy ? 'One moment' : signup ? 'Create account' : 'Log in'}</button>
      </form>
      <button type="button" className="min-h-11 mt-2 w-full font-semibold text-turf" onClick={() => { setMode(signup ? 'login' : 'signup'); setError(null); }}>{signup ? 'I have an account' : 'Create an account'}</button>
    </Modal>);
}

const EVENTS = [['0', 'Dot ball'], ['1', '1 run'], ['4', 'Four'], ['6', 'Six'], ['W', 'Wicket'], ['WD', 'Wide'], ['NB', 'No-ball']];
export function Admin({ open, onClose }) {
  const [msg, setMsg] = useState(null); const [bad, setBad] = useState(false); const [ms, setMs] = useState(2500);
  const run = async (body, done) => { try { await api('/matches/demo/simulate', { method: 'POST', body }); setBad(false); setMsg(done); } catch (e) { setBad(true); setMsg(e.message); } };
  return (
    <Modal open={open} onClose={onClose} title="Match controls">
      <h3 className="font-semibold mb-2">Bowl a ball now</h3>
      <div className="flex flex-wrap gap-2"><button type="button" className="btn" onClick={() => run({}, 'Bowled a ball')}>Any ball</button>{EVENTS.map(([event, label]) => <button key={event} type="button" className="btn-plain" onClick={() => run({ event }, `Bowled: ${label}`)}>{label}</button>)}</div>
      <h3 className="font-semibold mt-5 mb-2">Match clock</h3>
      <div className="flex gap-2"><button type="button" className="btn-plain" onClick={() => run({ action: 'pause' }, 'Paused. It starts again by itself after 1 minute.')}>Pause</button><button type="button" className="btn-plain" onClick={() => run({ action: 'resume' }, 'Match is running')}>Resume</button></div>
      <label className="block mt-4"><span className="font-medium">One ball every {(ms / 1000).toFixed(1)} s</span><input type="range" min="500" max="3000" step="250" value={ms} onChange={(e) => setMs(Number(e.target.value))} onPointerUp={() => run({ action: 'speed', ms }, 'Speed changed')} onKeyUp={() => run({ action: 'speed', ms }, 'Speed changed')} className="w-full h-11 accent-turf" /></label>
      <div className="min-h-6 mt-2">{msg && <Note bad={bad}>{msg}</Note>}</div>
    </Modal>);
}
