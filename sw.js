// LOGOMAKER by Ahmad Hilal Design - PWA service worker (offline app shell)
const CACHE = "ahd-logomaker-pwa-v8";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./manifest-fr.webmanifest", "./manifest-en.webmanifest", "./manifest-es.webmanifest", "./manifest-pt.webmanifest", "./manifest-de.webmanifest", "./manifest-it.webmanifest", "./manifest-ar.webmanifest", "./manifest-nl.webmanifest", "./manifest-tr.webmanifest", "./manifest-ru.webmanifest", "./icon-192.png", "./icon-512.png", "./logo.webp"];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.indexOf("ahd-") === 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // never intercept Stripe/analytics/etc.
  if (req.mode === "navigate") {
    // Network-first for pages, offline fallback to cached app shell.
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put("./index.html", copy));
        return res;
      }).catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  const isShell = /\/(manifest(?:-[a-z]{2})?\.webmanifest|icon-192\.png|icon-512\.png|index\.html|logo\.webp)$/.test(url.pathname);
  if (isShell) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }
  event.respondWith(fetch(req).catch(() => caches.match(req)));
});
