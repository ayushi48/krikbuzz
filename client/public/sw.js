// Service worker: makes the site open offline with the last saved scorecard, and shows wicket alerts.
const CACHE = 'krikbuzz-v1';
const SAVED_API = [/^\/api\/matches\/[^/]+$/, /^\/api\/matches\/[^/]+\/(balls|summaries)$/];

self.addEventListener('install', (e) => { e.waitUntil(install().then(() => self.skipWaiting())); });
// Save the page and the script and style files it names, so offline works after the very first visit.
async function install() {
  const c = await caches.open(CACHE);
  const html = await (await fetch('/', { cache: 'reload' })).text();
  await c.put('/', new Response(html, { headers: { 'content-type': 'text/html' } }));
  await c.addAll(['/manifest.webmanifest', '/icon.svg', ...[...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])]);
}
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/ws') return;
  const isApi = url.pathname.startsWith('/api/');
  if (isApi && !SAVED_API.some((r) => r.test(url.pathname))) return;
  if (url.pathname.startsWith('/assets/')) { // names change when the content changes: safe to keep
    e.respondWith(caches.match(e.request).then((hit) => hit || save(e.request, e.request)));
    return;
  }
  // Network first, saved copy when offline. "?since=" is ignored so one copy is kept per match.
  const key = isApi ? url.pathname : e.request.mode === 'navigate' ? '/' : url.pathname;
  e.respondWith(save(e.request, key).catch(async () => (await caches.match(key)) || Response.error()));
});
async function save(req, key) {
  const res = await fetch(req);
  if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); }
  return res;
}
self.addEventListener('push', (e) => {
  const d = e.data?.json() || { title: 'Wicket!' };
  // Same tag = a new alert replaces the old one instead of piling up.
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: '/icon-192.png', tag: 'wicket', renotify: true }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((w) => (w[0] ? w[0].focus() : self.clients.openWindow('/live'))));
});
