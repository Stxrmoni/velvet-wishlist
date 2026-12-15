/* Velvet Wishlist service worker: lets the app open offline and show the last saved lists.
   - App files: cached the first time they load; the page itself is fetched fresh when online.
   - List data (GET only): fetched fresh when online, last saved copy used when offline.
   - Sign-in, live updates and anything that changes data are never cached or intercepted. */
const VERSION = 'v3'; // bump when pictures in /scenes change: they are cached for good
const SHELL = `vw-shell-${VERSION}`;
const API = 'vw-api-v1';
const FILES = 'vw-files-v1';
const PRECACHE = ['/', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('vw-shell-') && key !== SHELL) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  // Sent on sign-out so the next person on this phone never sees the last person's lists.
  if (event.data && event.data.type === 'clear-api') event.waitUntil(caches.delete(API));
});

async function withTimeout(request, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(request, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function networkFirst(request, cacheName, ms, fallbackKey) {
  const cache = await caches.open(cacheName);
  try {
    const res = await withTimeout(request, ms);
    if (res && res.status === 200) cache.put(fallbackKey || request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(fallbackKey || request);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.status === 200) cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, SHELL, 5000, '/'));
    return;
  }
  if (path.startsWith('/assets/')) {
    event.respondWith(cacheFirst(req, SHELL));
    return;
  }
  if (path.startsWith('/api/files/')) {
    event.respondWith(cacheFirst(req, FILES));
    return;
  }
  if (path.startsWith('/api/')) {
    if (
      path.startsWith('/api/realtime') ||
      path.startsWith('/api/velvet/') ||
      path.startsWith('/api/health') ||
      path.startsWith('/api/admins') ||
      path.includes('/auth-') ||
      path.startsWith('/api/collections/_superusers')
    ) {
      return;
    }
    event.respondWith(networkFirst(req, API, 8000));
    return;
  }
  if (path.startsWith('/scenes/')) {
    event.respondWith(cacheFirst(req, SHELL));
    return;
  }
  if (/\.(png|svg|webmanifest|ico)$/.test(path)) {
    event.respondWith(networkFirst(req, SHELL, 4000));
  }
});
