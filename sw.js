/* Service worker: tải sẵn toàn bộ app + âm thanh để chạy không cần mạng. */
importScripts('js/version.js', 'precache.js');
const CACHE = 'behocchu-' + self.APP_VERSION + '-' + self.PRECACHE_HASH;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(self.PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('behocchu-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(cache => cache.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        // file giọng thu thêm sau này: lưu lại để lần sau chạy offline
        if (res.ok && url.pathname.includes('/voices/')) cache.put(req, res.clone());
        return res;
      }).catch(() => req.mode === 'navigate' ? cache.match('./index.html') : new Response('', { status: 504 }));
    }))
  );
});
