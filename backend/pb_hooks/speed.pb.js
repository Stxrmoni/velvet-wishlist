/// <reference path="../pb_data/types.d.ts" />
// Smaller, better cached downloads.
// - The app's own files and list data are compressed (about a quarter of the size, or less).
// - Files in /assets have a new name in every build, so phones can keep them for good.
// Live updates (/api/realtime), uploads and pictures are left exactly as they were.
routerUse((e) => {
  const path = e.request.url.path;
  const asset = path.startsWith("/assets/") && !path.includes("..");
  if (e.request.method !== "GET") return e.next();
  if (asset) {
    // Set only when the file exists: a "not found" must never be remembered.
    try {
      $os.stat("pb_public" + path);
      e.response.header().set("Cache-Control", "public, max-age=31536000, immutable");
    } catch (_) {
      return e.next();
    }
  }
  if (asset || path === "/" || path === "/sw.js" || path.startsWith("/api/collections/")) {
    return $apis.gzip().func(e);
  }
  return e.next();
});
