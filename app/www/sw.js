// Skisprung Weltcup – Service Worker (nur Browser/GitHub Pages; die Android-App lädt ihre Dateien lokal).
// __BUILD_ID__ wird beim Bauen durch Version + Hash aller Spieldateien ersetzt (scripts/stamp.mjs):
// jede Änderung am Spiel ergibt einen neuen Cache – kein Hochzählen von Hand.
const BUILD = '__BUILD_ID__';
const CACHE = 'skisprung-' + BUILD;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  // Kein skipWaiting(): der neue Stand wartet, bis der Spieler im Hinweis „Neu laden“ antippt
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('skisprung-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

const isPage = req => req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.endsWith('/sw.js')) return; // immer frisch vom Server

  if (isPage(req)) {
    // Spiel (index.html): Netzwerk zuerst (höchstens 4 s), offline aus dem Cache
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const net = await Promise.race([
          fetch(req, { cache: 'no-cache' }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
        ]);
        if (net && net.ok) cache.put(req, net.clone());
        return net;
      } catch (_) {
        return (await cache.match(req)) || (await cache.match('index.html')) || Response.error();
      }
    })());
    return;
  }

  // Statische Dateien (Symbole, Manifest): Cache zuerst, fehlende nachladen
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(net => {
    if (net && net.ok) { const copy = net.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return net;
  })));
});
