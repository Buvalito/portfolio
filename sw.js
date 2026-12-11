'use strict';
/* Service worker: zorgt dat de app offline opent.
   Alleen bestanden van de app zelf worden gecachet. Koersen, logo's en proxies
   (andere domeinen) gaan altijd rechtstreeks naar het netwerk.
   Strategie: meteen uit de cache tonen, en op de achtergrond verversen.
   Wijzigingen zie je dus bij de volgende keer openen.
   Grote omslag nodig? Verhoog VERSION. */
const VERSION = 'portfolio-v1';
const SHELL = [
  './', 'index.html', 'css/style.css',
  'js/data.js', 'js/prices.js', 'js/app.js',
  'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async cache => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
      if (hit) { net.catch(() => {}); return hit; }
      try { return await net; }
      catch (err) { return req.mode === 'navigate' ? cache.match('index.html') : Response.error(); }
    })
  );
});
