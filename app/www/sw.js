// Offline: einmal geladen, läuft das Spiel auch ohne Netz (Cache zuerst, im Hintergrund aktualisieren)
const C='skisprung-store-v178';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'])));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>{const f=fetch(e.request).then(n=>{if(n&&n.ok)caches.open(C).then(c=>c.put(e.request,n.clone()));return n;}).catch(()=>r);return r||f;}));});
