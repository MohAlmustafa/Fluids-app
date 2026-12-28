const CACHE = 'dfapp-v0.22.0';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'videos/lesson1.jpg', 'videos/lesson2.jpg', 'videos/lesson3.jpg', 'videos/lesson4.jpg', 'videos/lesson5.jpg', 'videos/lesson6.jpg', 'videos/lesson7.jpg', 'videos/lesson8.jpg', 'videos/lesson9.jpg', 'videos/lesson10.jpg', 'videos/lesson11.jpg', 'videos/lesson12.jpg', 'videos/lesson13.jpg', 'videos/lesson14.jpg', 'videos/lesson15.jpg', 'videos/lesson16.jpg', 'videos/lesson17.jpg', 'videos/nonaq.jpg', 'videos/nonaqtest.jpg', 'videos/brines.jpg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Serve from the cache first so the app opens offline, and refresh the cached copy in the background when online.
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin || req.url.includes('.mp4')) return; // videos are streamed, never stored
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('Offline and not cached yet.', { status: 503 });
  }));
});
