// Training Line service worker: makes the app open and work offline.
// Progress lives in the page (localStorage) and syncs through /api, which is never cached here.
const CACHE = "training-line-v1";
const SHELL = ["/", "/manifest.webmanifest", "/icon/192", "/icon/512"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const put = (req, res) => {
  if (res && res.ok && res.type === "basic") {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // live data and React Server Component payloads always go to the network
  if (url.pathname.startsWith("/api/") || url.searchParams.has("_rsc") || req.headers.get("RSC")) return;

  // pages: fresh when online, the saved app when offline
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => put(new Request(url.origin + url.pathname), res))
        .catch(() => caches.match(url.origin + url.pathname).then((hit) => hit || caches.match("/"))),
    );
    return;
  }

  // hashed build assets never change: cache first
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
    return;
  }

  // everything else (icons, manifest): serve saved, refresh in the background
  event.respondWith(
    caches.match(req).then((hit) => {
      const fresh = fetch(req)
        .then((res) => put(req, res))
        .catch(() => hit);
      return hit || fresh;
    }),
  );
});
