// Service worker minimale: rende il gioco installabile e utilizzabile offline.
// Rete prima, cache come ripiego (cosi' gli aggiornamenti arrivano subito).
const CACHE = 'tabboz-v1';

// La pagina e i suoi file sono gia' stati scaricati quando il worker si installa,
// quindi non passano dal gestore `fetch`: la pagina ci manda l'elenco (messaggio
// 'precache') e li mettiamo in cache qui, cosi' il primo avvio offline funziona.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['./', './manifest.webmanifest']))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('message', (e) => {
  const d = e.data;
  if (!d || d.tipo !== 'precache' || !Array.isArray(d.url)) return;
  const stessaOrigine = d.url.filter((u) => typeof u === 'string' && new URL(u, location.href).origin === location.origin);
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(stessaOrigine.map((u) => c.add(u).catch(() => undefined)))),
  );
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true, ignoreVary: true })),
  );
});
