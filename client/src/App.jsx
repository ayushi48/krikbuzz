import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useMatch } from './lib/useMatch.js';
import { api, getToken, prefs, setToken } from './lib/api.js';
import { pushOff, pushOn, pushPossible } from './lib/push.js';
import { saveForOffline } from './lib/offline.js';
import Scoreboard from './components/Scoreboard.jsx';
import Feed from './components/Feed.jsx';
import Scorecard from './components/Scorecard.jsx';
import Predict from './components/Predict.jsx';
import Chat from './components/Chat.jsx';
import Ask from './components/Ask.jsx';
import Status from './components/Status.jsx';
import { LiveGraphs, Manhattan } from './components/LiveCharts.jsx';
import { Admin, Login } from './components/Account.jsx';
import { Skeleton, Tabs } from './components/ui.jsx';

// The 3D view of the live match (three.js is big, so it loads in its own file).
const Live3D = lazy(() => import('./features/match3d/Live3D.jsx'));
const Stadium3D = ({ m, lang, onShown }) => <Suspense fallback={<div className="h-[56vh] lg:h-[min(68vh,640px)] lg:rounded-3xl bg-night ring-1 ring-line animate-pulse" />}><Live3D m={m} lang={lang} onShown={onShown} /></Suspense>;

// While the 3D view is live, the scoreboard, graphs and ball-by-ball feed show a ball at the moment the 3D shows its
// result, so both move at exactly the same pace. If the 3D is rewound, paused, hidden or far behind, they show everything.
function useInSync(m, shown) {
  return useMemo(() => {
    const newest = m.balls.at(-1)?.seq ?? 0;
    if (!shown || !m.state || shown.state.loop !== m.state.loop || newest - shown.seq > 3 || document.hidden) return m;
    return { ...m, balls: m.balls.filter((b) => b.seq <= shown.seq), state: shown.state, flash: m.flash && m.flash.seq <= shown.seq ? m.flash : null };
  }, [m, shown]);
}


const LEFT = [{ id: 'live', label: 'Live' }, { id: 'card', label: 'Scorecard' }];
const RIGHT = [{ id: 'predict', label: 'Predict' }, { id: 'chat', label: 'Chat' }, { id: 'ask', label: 'Ask' }];
// Stadium layout on big screens: scoreboard and graphs on top, then ball by ball, charts and chat in three columns.
const STADIUM = [{ id: 'live', label: 'Ball by ball' }, { id: 'card', label: 'Scorecard' }, { id: 'predict', label: 'Predict' }, { id: 'ask', label: 'Ask' }];

function useWide() {
  const q = '(min-width: 1024px)'; const [wide, setWide] = useState(() => matchMedia(q).matches);
  useEffect(() => { const mq = matchMedia(q); const f = () => setWide(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  return wide;
}
function Floating({ onReaction }) {
  const [list, setList] = useState([]); const n = useRef(0);
  useEffect(() => onReaction((emoji) => { const id = n.current += 1; setList((l) => [...l.slice(-20), { id, emoji, x: 5 + Math.random() * 85 }]); setTimeout(() => setList((l) => l.filter((r) => r.id !== id)), 2400); }), [onReaction]);
  return <div aria-hidden="true" className="fixed inset-x-0 bottom-20 pointer-events-none z-40">{list.map((r) => <span key={r.id} className="floaty absolute bottom-0 text-3xl" style={{ left: `${r.x}%` }}>{r.emoji}</span>)}</div>;
}

export default function App() {
  const live = useMatch('demo'); const wide = useWide();
  const [shown, setShown] = useState(null); const m = useInSync(live, shown);
  const [tab, setTab] = useState('live');
  const [user, setUser] = useState(null); const [open, setOpen] = useState(null); const [menu, setMenu] = useState(false);
  const [lang, setLangRaw] = useState(() => prefs.get('krikbuzz.lang') || 'en'); const [alerts, setAlerts] = useState(false); const [toast, setToast] = useState(null);
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const menuRef = useRef(null);
  const setLang = (l) => { setLangRaw(l); prefs.set('krikbuzz.lang', l); };
  const say = (t) => { setToast(t); setTimeout(() => setToast((x) => (x === t ? null : x)), 4500); };

  useEffect(() => { if (getToken()) api('/auth/me').then((d) => setUser(d.user)).catch((e) => { if (e.status === 401) setToken(null); }); }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { if (pushPossible() && Notification.permission === 'granted') navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setAlerts(Boolean(s))); }, []);
  const latest = useRef(live); latest.current = live;
  useEffect(() => { const t = setInterval(() => latest.current.status === 'live' && saveForOffline('demo', latest.current), 10000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!menu) return undefined;
    const off = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !menuRef.current?.contains(e.target))) setMenu(false); };
    addEventListener('keydown', off); addEventListener('pointerdown', off); return () => { removeEventListener('keydown', off); removeEventListener('pointerdown', off); };
  }, [menu]);

  const onUser = (d) => { setToken(d.token); setUser(d.user); };
  const toggleAlerts = async () => { try { if (alerts) { await pushOff(); setAlerts(false); say('Wicket alerts are off'); } else { await pushOn(); setAlerts(true); say('Wicket alerts are on for 2 hours'); } } catch (e) { say(e.message); } };
  const flipTheme = () => { const t = theme === 'dark' ? 'light' : 'dark'; setTheme(t); prefs.set('krikbuzz.theme', t); };
  const item = (label, fn) => <button type="button" className="block w-full text-left min-h-11 px-4 hover:bg-sunk" onClick={() => { setMenu(false); fn(); }}>{label}</button>;
  const needLogin = () => setOpen('login');

  const panel = (id) => ({ live: wide ? <div className="space-y-4"><Manhattan m={m} /><Feed m={m} lang={lang} setLang={setLang} reactions={false} /></div> : <div className="space-y-4"><LiveGraphs m={m} /><div className="-mx-4"><Stadium3D m={live} lang={lang} onShown={setShown} /></div><Manhattan m={m} /><Feed m={m} lang={lang} setLang={setLang} /></div>, card: <Scorecard m={m} />, predict: <Predict m={live} user={user} needLogin={needLogin} />, chat: <Chat m={live} user={user} needLogin={needLogin} tall={wide} />, ask: <Ask lang={lang} /> }[id]);
  const link = { live: m.delay ? `Live, ${m.delay} ms` : 'Live', loading: 'Loading', reconnecting: 'Reconnecting', offline: 'Offline', error: 'Not connected' }[m.status];
  const tabs = wide ? STADIUM : [...LEFT, ...RIGHT]; const main = wide && !STADIUM.some((t) => t.id === tab) ? 'live' : tab;

  return (
    <div className="min-h-dvh pb-24 lg:pb-8">
      <a href="#main" className="skip">Skip to the match</a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-page/75 backdrop-blur-xl"><div className="max-w-7xl mx-auto flex items-center gap-2 sm:gap-3 px-4 h-14">
        <a href="/" aria-label="Krikbuzz Live home page" className="flex items-center gap-2 min-h-11 shrink-0"><span aria-hidden="true" className="seam relative size-7 rounded-full" />
          <span className="font-board text-[1.4rem] sm:text-[1.7rem] leading-none font-semibold pt-1 tracking-wide whitespace-nowrap">KRIKBUZZ <span className="text-gradient">LIVE</span></span></a>
        <button type="button" onClick={() => setOpen('status')} className="min-h-9 px-2.5 sm:px-3 text-sm whitespace-nowrap flex items-center gap-2 num rounded-full bg-sunk border border-line hover:border-turf transition"><span aria-hidden="true" className={`live-dot ${m.status === 'live' ? '' : 'ok bg-willow!'}`} />{link}</button>
        <div className="ml-auto relative" ref={menuRef}>
          <button type="button" aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu(!menu)} className="min-h-11 px-3 sm:px-4 rounded-xl font-semibold bg-sunk border border-line hover:border-turf max-w-36 truncate transition">{user ? user.name : 'Menu'}</button>
          {menu && <div className="enter absolute right-0 top-12 z-50 w-60 rounded-2xl glass text-ink py-2 overflow-hidden">
            {!user && item('Log in or join', needLogin)}
            {user?.role === 'admin' && item('Match controls', () => setOpen('admin'))}
            {pushPossible() && item(alerts ? 'Turn off wicket alerts' : 'Get wicket alerts', toggleAlerts)}
            {item(theme === 'dark' ? 'Use light colours' : 'Use dark colours', flipTheme)}{item('System status', () => setOpen('status'))}
            {user && item('Log out', () => { setToken(null); setUser(null); })}
          </div>}
        </div></div></header>

      {['reconnecting', 'offline'].includes(m.status) && <p role="status" className="bg-linear-to-r from-[#ffd76a] to-willow text-[#241a00] text-center py-2 px-4 font-medium">{m.status === 'offline' ? 'You are offline. This is the last saved score.' : 'Connection lost. Getting you back, no ball will be missed.'}</p>}
      {m.status === 'live' && m.caughtUp > 0 && <p role="status" className="enter bg-linear-to-r from-[#5cf7bd] to-[#1fd18c] text-[#03140d] text-center py-2 px-4 font-medium">You missed {m.caughtUp} ball{m.caughtUp === 1 ? '' : 's'}. They are all here now.</p>}

      <main id="main" className="max-w-7xl mx-auto lg:px-4 lg:pt-4">
        {!m.state ? <div className="p-4 max-w-xl mx-auto">{m.status === 'error' ? <div role="alert" className="text-center py-16"><p className="text-xl font-semibold">Could not load the match</p><p className="text-soft mt-1">{m.error} Trying again every few seconds.</p><button type="button" className="btn mt-4" onClick={() => location.reload()}>Try now</button></div> : <Skeleton rows={6} />}</div>
          : wide ? <div className="space-y-4">
            <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-4 items-stretch">
              <Scoreboard m={m} />
              <LiveGraphs m={m} className="h-full" />
            </div>
            <Stadium3D m={live} lang={lang} onShown={setShown} />
            {m.lastResult && m.balls.length < 12 && <p className="text-[15px]"><strong>Last match:</strong> {m.lastResult.text}</p>}
            <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-4 items-start">
              <div>
                <Tabs label="Match sections" tabs={tabs} value={main} onChange={setTab} panelId="main-panel" className="flex gap-1 glass rounded-2xl p-1 mb-4"
                  tabClass={(on) => `flex-1 min-h-11 rounded-xl font-semibold transition ${on ? 'tab-on' : 'text-soft hover:bg-sunk hover:text-ink'}`} />
                <div id="main-panel" role="tabpanel" aria-labelledby={`main-panel-tab-${main}`}>{panel(main)}</div>
              </div>
              <aside className="sticky top-18" aria-label="Fan chat">{panel('chat')}</aside>
            </div>
          </div>
          : <div>
              <Scoreboard m={m} compact={main !== 'live'} />
              {m.lastResult && m.balls.length < 12 && main === 'live' && <p className="mx-4 mt-3 text-[15px]"><strong>Last match:</strong> {m.lastResult.text}</p>}
              <Tabs label="Match sections" tabs={tabs} value={main} onChange={(t) => { setTab(t); window.scrollTo({ top: 0 }); }} panelId="main-panel"
                className="fixed bottom-0 inset-x-0 z-30 bg-page/85 backdrop-blur-xl border-t border-line flex gap-1 p-1.5 pb-[max(.375rem,env(safe-area-inset-bottom))]"
                tabClass={(on) => `flex-1 min-h-12 font-semibold rounded-xl transition ${on ? 'tab-on' : 'text-soft hover:text-ink'}`} />
              <div id="main-panel" role="tabpanel" aria-labelledby={`main-panel-tab-${main}`} className="p-4">{panel(main)}</div>
            </div>}
      </main>
      <Floating onReaction={m.onReaction} />
      {toast && <p role="status" className="enter fixed bottom-24 lg:bottom-6 inset-x-4 mx-auto w-fit z-50 bg-plate text-chalk rounded-2xl px-5 py-3 shadow-2xl ring-1 ring-white/10">{toast}</p>}
      <Login open={open === 'login'} onClose={() => setOpen(null)} onUser={onUser} />
      <Admin open={open === 'admin'} onClose={() => setOpen(null)} />
      <Status open={open === 'status'} onClose={() => setOpen(null)} m={live} />
    </div>
  );
}
