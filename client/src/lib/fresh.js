// A tab that was left open keeps the old version of the site. When the fan comes back to it, look for a newer version and load it.
const mine = document.querySelector('script[type=module][src*="/assets/"]')?.getAttribute('src');
let busy = false;
async function check() {
  if (!mine || busy || document.hidden) return;
  busy = true;
  try {
    const html = await (await fetch('/index.html', { cache: 'no-store' })).text();
    const now = html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    const typing = document.activeElement?.matches('input, textarea') && document.activeElement.value;
    // Once per version, so a page can never reload again and again.
    if (now && now !== mine && !typing && sessionStorage.getItem('krikbuzz.fresh') !== now) { sessionStorage.setItem('krikbuzz.fresh', now); location.reload(); }
  } catch { /* offline: keep the page that is open */ } finally { busy = false; }
}
export function keepFresh() {
  document.addEventListener('visibilitychange', check);
  addEventListener('focus', check); addEventListener('pageshow', (e) => { if (e.persisted) check(); });
  setInterval(check, 60000);
}
