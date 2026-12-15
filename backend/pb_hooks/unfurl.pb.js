/// <reference path="../pb_data/types.d.ts" />
// POST /api/velvet/unfurl { url } -> { title, image, price, ok }
// Reads the product page for you so the app can fill in the gift details.
// Needs a signed-in user, only fetches public http(s) hosts, and only returns a few parsed fields.
routerAdd("POST", "/api/velvet/unfurl", (e) => {
  const lib = require(`${__hooks}/unfurl_lib.js`);
  const body = e.requestInfo().body || {};
  const target = lib.checkUrl(body.url);
  if (!target) throw new BadRequestError("That doesn't look like a public web address.");

  let html = "";
  let status = 0;
  try {
    const res = $http.send({
      url: target.url,
      method: "GET",
      timeout: 10,
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    status = res.statusCode;
    html = String(res.raw || "").slice(0, 1500000);
  } catch (_) {
    // fall through: we may still manage a title from the address
  }

  // A shop that shows a challenge or error page is not read further (we don't try to get round it).
  const blocked = status !== 0 && lib.isBlocked(status, html);
  const info = lib.parsePage(blocked ? "" : html, target.url, target.origin);
  return e.json(200, {
    ok: Boolean(info.title || info.image || info.price !== null),
    blocked: blocked,
    title: info.title,
    image: info.image,
    price: info.price,
    original: info.original,
  });
}, $apis.requireAuth("users"));
