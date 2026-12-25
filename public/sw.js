/* Velvet Wishlist service worker: lets the app open offline and show the last saved lists.
   - App files: cached the first time they load; the page itself is fetched fresh when online,
     but if that takes over a second the saved page opens instead and the new one is ready next time.
   - List data (GET only): fetched fresh when online, last saved copy used when offline.
   - Sign-in, live updates and anything that changes data are never cached or intercepted. */
const VERSION = 'v4'; // bump when pictures in /scenes change: they are cached for good
const SHELL = `vw-shell-${VERSION}`;
const API = 'vw-api-v1';
const FILES = 'vw-files-v1';
const PRECACHE = ['/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];

// Saves the page together with the script and styles it names, files first, so a saved page
// always works without a download.
async function savePage(cache, res) {
  const page = await res.clone().text();
  for (const file of new Set(page.match(/\/assets\/[^"']+/g) || [])) {
    if (!(await cache.match(file))) await cache.add(file);
  }
  await cache.put('/', res);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(PRECACHE);
      await savePage(cache, await fetch('/'));
      await self.skipWaiting();
    })()
  );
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

async function networkFirst(request, cacheName, ms) {
  const cache = await caches.open(cacheName);
  try {
    const res = await withTimeout(request, ms);
    if (res && res.status === 200) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit) return hit;
    throw err;
  }
}

// The page: fresh if the network answers quickly, otherwise the saved one while the fresh one is
// still saved for next time.
async function openPage(event) {
  const cache = await caches.open(SHELL);
  const fresh = fetch(event.request);
  event.waitUntil(
    fresh
      .then((res) => (res.status === 200 ? savePage(cache, res.clone()) : undefined))
      .catch(() => {})
  );
  const saved = await cache.match('/');
  if (!saved) return fresh;
  return Promise.race([fresh.catch(() => saved), new Promise((done) => setTimeout(() => done(saved), 1000))]);
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  // A missing file is answered with the page itself; never keep that under the file's name.
  const isPage = (res.headers.get('content-type') || '').includes('text/html');
  if (res.status === 200 && !isPage) cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (path.startsWith('/_/')) return; // the admin dashboard is not part of the app
  if (req.mode === 'navigate') {
    event.respondWith(openPage(event));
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
