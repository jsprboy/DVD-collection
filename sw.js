// Bewaart de app-bestanden en de hoesjes op het toestel, zodat de app ook zonder internet werkt.
// Bij een nieuwe versie van de app: verhoog het nummer hieronder.
const CACHE = "dvd-app-v2";
const IMAGES = "dvd-hoesjes";
const FILES = ["./", "./index.html", "./zxing.min.js", "./manifest.webmanifest", "./icon-180.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== IMAGES).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);

  // Hoesjes van TMDB: eerst uit de opslag, anders downloaden en bewaren.
  if (url.hostname === "image.tmdb.org") {
    e.respondWith(caches.open(IMAGES).then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok || r.type === "opaque") c.put(e.request, r.clone());
      return r;
    }));
    return;
  }

  // App-bestanden: eerst uit de opslag (snel en offline), op de achtergrond bijwerken.
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
