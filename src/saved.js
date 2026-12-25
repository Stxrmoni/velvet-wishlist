// The service worker keeps the last lists it fetched, for when you're offline. Reading that copy
// straight away means the app opens on your lists while the fresh ones are still on their way.
const API_CACHE = 'vw-api-v1';
const OWNER_KEY = 'velvet_cache_user';

// The saved copy belongs to whoever was signed in. If that's someone else now, throw it away:
// what a person may see (such as who claimed what) is different for everyone.
export async function claimSaved(userId) {
  try {
    if (localStorage.getItem(OWNER_KEY) === userId) return true;
    await caches.delete(API_CACHE);
    localStorage.setItem(OWNER_KEY, userId);
  } catch {
    // no storage here: simply wait for the server
  }
  return false;
}

// The saved list for one collection and filter, or null.
export async function savedList(userId, collection, filter) {
  try {
    if (!(await claimSaved(userId))) return null;
    const cache = await caches.open(API_CACHE);
    const path = `/api/collections/${collection}/records`;
    const keys = (await cache.keys()).filter((req) => {
      const url = new URL(req.url);
      return url.pathname === path && url.searchParams.get('filter') === filter;
    });
    // More than one page means a huge list: leave that to the server.
    if (keys.length !== 1) return null;
    const body = await (await cache.match(keys[0])).json();
    return Array.isArray(body.items) ? body.items : null;
  } catch {
    return null;
  }
}
