// Who is logged in, shared by the live match page and the Match Centre.
import { useCallback, useEffect, useState } from 'react';
import { api, getToken, setToken } from './api.js';

// While a page is open, a logged-in fan checks in every 30 s, so the Fans number counts them. Runs on every page.
export function startPresence() {
  const seen = () => { if (getToken()) api('/auth/seen', { method: 'POST' }).catch(() => {}); };
  seen(); setInterval(seen, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) seen(); });
}

export function useAccount() {
  const [user, setUser] = useState(null);
  useEffect(() => {
    const load = () => {
      if (!getToken()) { setUser(null); return; }
      api('/auth/me').then((d) => setUser(d.user)).catch((e) => { if (e.status === 401) { setToken(null); setUser(null); } });
    };
    load();
    // Logging in or out in another tab of this browser changes this tab too.
    const other = (e) => { if (e.key === 'krikbuzz.token' || e.key === null) load(); };
    addEventListener('storage', other); return () => removeEventListener('storage', other);
  }, []);
  const logIn = useCallback((d) => { setToken(d.token); setUser(d.user); }, []);
  const logOut = useCallback(async () => {
    const gone = api('/auth/logout', { method: 'POST' }).catch(() => {}); // sent with the token before it is removed
    setToken(null); setUser(null); await gone;
  }, []);
  return { user, logIn, logOut };
}
