const CACHE = "mi-vida-shoji-v3";

const CORE = [
  "./",
  "./index.html",
  "./manifest.webmanifest"
];

// Instalación
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => {
      return cache.addAll(CORE);
    })
  );

  self.skipWaiting();
});

// Activación y limpieza de caché anterior
self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key => key.startsWith("mi-vida-") && key !== CACHE)
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// Actualización de archivos
self.addEventListener("fetch", event => {
  const request = event.request;

  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== self.location.origin
  ) {
    return;
  }

  const isHTML =
    request.mode === "navigate" ||
    request.destination === "document" ||
    new URL(request.url).pathname.endsWith("/");

  if (isHTML) {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request, {
            cache: "no-store"
          });

          const cache = await caches.open(CACHE);
          cache.put(request, fresh.clone());

          return fresh;
        } catch (error) {
          return (
            await caches.match(request)
          ) || (
            await caches.match("./index.html")
          );
        }
      })()
    );

    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);

      if (cached) return cached;

      const response = await fetch(request);

      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());

      return response;
    })()
  );
});
