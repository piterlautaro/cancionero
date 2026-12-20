/* Service worker de Cancionero: permite abrir la app instalada sin conexión.
 * - /_next/static/* (archivos con hash): caché primero.
 * - Navegaciones y /api/songs: red primero; si falla, lo último visto en caché.
 * Todo lo demás (otros orígenes, métodos distintos de GET) pasa directo a la red. */
const CACHE = "cancionero-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function put(request, response) {
  if (!response || !response.ok) return;
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            event.waitUntil(put(request, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate" || url.pathname.startsWith("/api/songs")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          event.waitUntil(put(request, res.clone()));
          return res;
        })
        .catch(async () => {
          const hit = await caches.match(request, { ignoreSearch: request.mode === "navigate" });
          if (hit) return hit;
          if (request.mode === "navigate") {
            const home = await caches.match("/");
            if (home) return home;
          }
          return Response.error();
        }),
    );
  }
});
