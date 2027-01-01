/* Small offline shell for the public Chemistry website.
   Lesson data and videos stay network-only so old content is never shown as current. */
const CACHE_NAME = "devkatte-chemistry-shell-v6";
const SHELL_FILES = [
  "/",
  "/manifest.webmanifest",
  "/mobile.css",
  "/chemistry-experience.css",
  "/cobalt-copper.css",
  "/cobalt-copper.js",
  "/study.css",
  "/study.js",
  "/lab",
  "/lab.css",
  "/lab.js",
  "/chemistry-carousel.js",
  "/pwa.js",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon.svg",
  "/icons/teacher-search.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith("devkatte-chemistry-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache teacher pages, API responses, uploaded lessons, or private data.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin")) return;

  if (request.mode === "navigate") {
    if (!["/","/index.html","/lab","/lab.html"].includes(url.pathname)) return;
    const page = url.pathname.startsWith("/lab") ? "/lab" : "/";
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(page, copy));
          }
          return response;
        })
        .catch(() => caches.match(page))
    );
    return;
  }

  if (SHELL_FILES.includes(url.pathname) || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request))
    );
  }
});

