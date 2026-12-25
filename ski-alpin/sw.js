// Ski Alpin World Cup – Service Worker (nur Website; die Android-App lädt ihre Dateien lokal).
// scripts/build.mjs setzt Kennung und Dateiliste ein. Skripte und Stile tragen die Kennung in der Adresse (?v=…),
// dadurch mischen sich nie Dateien aus zwei Versionen.
const CACHE = 'skialpin-__ID__';
const FILES = __FILES__;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('skialpin-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  if (r.mode === 'navigate') {
    // Spielseite: Netz zuerst (höchstens 4 s), ohne Netz aus dem Speicher
    e.respondWith(Promise.race([fetch(r, { cache: 'no-cache' }), new Promise((_, j) => setTimeout(j, 4000))])
      .catch(() => caches.open(CACHE).then(c => c.match('index.html')).then(x => x || Response.error())));
    return;
  }
  e.respondWith(caches.match(r).then(x => x || fetch(r)));
});
