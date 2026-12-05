'use strict';
const SHELL = 'chemin-maison-shell-v1';
const TILES = 'malta-tiles';
const SHELL_URLS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js',
  'https://tiles.openfreemap.org/styles/liberty'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // Tuiles, glyphes et sprites de carte : cache d'abord, réseau ensuite (et mise en cache)
  if (url.origin === 'https://tiles.openfreemap.org') {
    e.respondWith(
      caches.match(e.request).then((hit) => {
        if (hit) return hit;
        return fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(TILES).then((c) => c.put(e.request, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // Calcul d'itinéraire : réseau seulement (la page garde le dernier trajet en mémoire)
  if (url.origin === 'https://routing.openstreetmap.de') return;

  // App shell et CDN : cache d'abord, sinon réseau puis cache
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match('index.html'));
    })
  );
});
