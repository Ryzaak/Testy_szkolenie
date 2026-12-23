// Strona działa też bez zasięgu: pliki z odciskiem w nazwie z pamięci, reszta najpierw z sieci.
const C = 'buma-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), baza = new URL('./', self.location).pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^(panel|api|dane\/prywatne)(\/|$)/.test(u.pathname.slice(baza.length))) return;
  const staly = /\/assets\/(js|fonts)\//.test(u.pathname);
  const siec = () => fetch(e.request).then(r => { if (r.ok && r.status === 200) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; });
  e.respondWith(staly ? caches.match(e.request).then(r => r || siec()) : siec().catch(async () => (await caches.match(e.request)) || Response.error()));
});
