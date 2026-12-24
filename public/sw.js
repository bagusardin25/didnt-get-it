// Lets a class open in a lecture hall without signal.
// Pages come from the network when there is one, and from this phone when there isn't.
const PAGES = "pages-v2";
const FILES = "files-v1";
const MAX_FILES = 200;
const SLOW_MS = 4000;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== PAGES && name !== FILES) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

const isFile = (url) => url.pathname.startsWith("/_next/static/");

/** Build files never change under the same name, so the saved copy is always right. */
async function file(request) {
  const cache = await caches.open(FILES);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_FILES))) await cache.delete(old);
  }
  return response;
}

async function page(request) {
  const cache = await caches.open(PAGES);
  const { pathname } = new URL(request.url);
  const saved = await cache.match(pathname);
  const fresh = fetch(request).then(async (response) => {
    if (response.ok && !response.redirected) await cache.put(pathname, response.clone());
    return response;
  });
  if (!saved) return fresh.catch(() => noSignal());
  // Barely any signal is worse than none: don't make people wait for it.
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW_MS, saved));
  return Promise.race([fresh, slow]).catch(() => saved);
}

function noSignal() {
  return new Response(
    `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>No signal</title>
<body style="margin:0;padding:3rem 1.25rem;background:#16211c;color:#eef3ef;font:1.125rem/1.5 system-ui,sans-serif">
<h1 style="margin:0 0 .75rem;font-size:2rem;line-height:1.1">No signal here.</h1>
<p style="margin:0 0 1.5rem;max-width:34ch">This page hasn't been opened on this phone yet. Classes you opened before still work.</p>
<a href="/" style="color:#ffe03d;font-weight:700">Start page</a></body></html>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

/** Saves pages someone will probably need later, with the files they use. */
async function keep(paths) {
  const cache = await caches.open(PAGES);
  for (const path of paths) {
    try {
      const response = await fetch(path);
      if (!response.ok || response.redirected) continue;
      const html = await response.clone().text();
      await cache.put(path, response);
      const files = new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) ?? []);
      await Promise.allSettled([...files].map((name) => file(new Request(new URL(name, self.location.origin)))));
    } catch {
      return; // No signal right now. The next visit tries again.
    }
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (isFile(url)) event.respondWith(file(request));
  else if (request.mode === "navigate" && !url.pathname.startsWith("/api/")) event.respondWith(page(request));
});

/** Silent on purpose: this may arrive during a lecture. */
self.addEventListener("push", (event) => {
  const { title, body, url, tag } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, { body, tag, silent: true, icon: "/icon-192.png", data: { url } }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.url, self.location.origin).href;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window" });
      const here = open.find((client) => client.url === url);
      return here ? here.focus() : self.clients.openWindow(url);
    })(),
  );
});

self.addEventListener("message", (event) => {
  const paths = event.data?.keep;
  if (Array.isArray(paths)) event.waitUntil(keep(paths.filter((p) => typeof p === "string" && p.startsWith("/")).slice(0, 20)));
});
