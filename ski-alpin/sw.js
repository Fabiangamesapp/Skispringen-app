// Ski Alpin World Cup – Service Worker (nur Website; die Android-App lädt ihre Dateien lokal).
// scripts/build.mjs setzt Kennung und Dateiliste ein: { Adresse: Prüfsumme }. Skripte und Stile tragen ihre Prüfsumme in der Adresse (?v=…),
// dadurch mischen sich nie Dateien aus zwei Versionen. Unveränderte Dateien übernimmt ein Update aus dem alten Speicher, nur der Rest wird geladen.
const CACHE = 'skialpin-__ID__';
const FILES = __FILES__;
const LISTE = '__liste';
async function fuellen() {
  const neu = await caches.open(CACHE), alt = [];
  for (const k of await caches.keys()) if (k.startsWith('skialpin-') && k !== CACHE) { const c = await caches.open(k), l = await c.match(LISTE); if (l) alt.push([c, await l.json()]); }
  await Promise.all(Object.keys(FILES).map(async u => {
    for (const [c, l] of alt) if (l[u] === FILES[u]) { const x = await c.match(u); if (x) return neu.put(u, x); }
    const r = await fetch(u, { cache: u.includes('?v=') ? 'default' : 'no-cache' });
    if (!r.ok) throw new Error(u + ' ' + r.status);
    return neu.put(u, r);
  }));
  await neu.put(LISTE, new Response(JSON.stringify(FILES)));
}
self.addEventListener('install', e => { e.waitUntil(fuellen().then(() => self.skipWaiting())); });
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
