// Keeps a free host awake: a request to our own public link every 10 minutes counts as a visitor.
import { config } from '../config.js';

export const awake = { url: config.keepAwakeUrl, lastOk: null, fails: 0 };

export function startKeepAwake() {
  if (!awake.url) return () => {};
  const ping = async () => {
    try { const r = await fetch(`${awake.url}/api/health`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); awake.lastOk = Date.now(); awake.fails = 0; }
    catch (e) { awake.fails += 1; console.warn('[keep-awake]', e.message); }
  };
  const t = setInterval(ping, 10 * 60 * 1000); t.unref();
  setTimeout(ping, 30000).unref();
  console.log(`[keep-awake] visiting ${awake.url}/api/health every 10 min`);
  return () => clearInterval(t);
}
