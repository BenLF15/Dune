// Offline-Cache: zuerst Netz, sonst Cache.
const CACHE = 'flutlicht-v23';
const CORE = ['./', './index.html', './css/app.css', './js/main.js', './js/game.js', './js/player.js', './js/levels.js', './js/career.js', './js/store.js', './js/audio.js', './js/post.js', './vendor/three.min.js', './manifest.webmanifest', './icons/fl-192.png', './icons/fl-icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then((m) => m || caches.match('./index.html'))));
});
