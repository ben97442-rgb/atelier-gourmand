const CACHE_PREFIX = "atelier-gourmand-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-v5`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-v1`;
const APP_SHELL = [
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];
const REMOTE_ASSET_HOSTS = new Set([
  "cdn.jsdelivr.net",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "tessdata.projectnaptha.com",
  "unpkg.com",
  "www.gstatic.com"
]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== SHELL_CACHE && key !== RUNTIME_CACHE)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch (error) {
      console.warn("Impossible de mettre une ressource locale en cache.", error);
    }
  }
  return response;
}

async function networkFirstAsset(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok || response.type === "opaque") {
      try {
        await cache.put(request, response.clone());
      } catch (error) {
        console.warn("Impossible de mettre une ressource distante en cache.", error);
      }
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(async (response) => {
        if (response.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(new URL("./index.html", self.location.href).href, response.clone());
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(new URL("./index.html", self.location.href).href);
        return cached || new Response("Hors connexion : la page de l’application n’est pas encore en cache.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      })
    );
    return;
  }

  if (url.origin === self.location.origin) {
    if (["script", "style", "font", "image", "manifest"].includes(request.destination)
      || /\.(?:html|css|js|json|png|svg|ico)$/i.test(url.pathname)) {
      event.respondWith(cacheFirst(request));
    }
    return;
  }

  if (REMOTE_ASSET_HOSTS.has(url.hostname)) {
    event.respondWith(networkFirstAsset(request));
  }
});
