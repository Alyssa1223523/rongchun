const CACHE = 'rongchun-v4';
const SCOPE = (self.registration && self.registration.scope) || self.location.href.replace(/[^/]*$/, '');
const url = p => new URL(p, SCOPE).href;

async function fillCache(c) {
  for (const p of ['index.html', 'manifest.json', 'icon.png', 'icon-512.png']) {
    try {
      const r = await fetch(url(p), { cache: 'no-cache' });
      if (r && r.ok) await c.put(url(p), r);
    } catch (e) {}
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try { await fillCache(await caches.open(CACHE)); } catch (e) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const isNav = e.request.mode === 'navigate' || e.request.destination === 'document';
    const key = isNav ? url('index.html') : e.request;
    const cached = await c.match(key);
    fetch(key === e.request ? e.request : url('index.html'), { cache: 'no-cache' }).then(res => {
      if (res && res.ok) c.put(key, res.clone());
    }).catch(() => {});
    if (cached) return cached;
    const res = await fetch(key);
    if (res && res.ok) await c.put(key, res.clone());
    return res;
  })());
});
