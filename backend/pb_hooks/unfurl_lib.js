// Helpers for /api/velvet/unfurl (reads a product page and returns title, image and price).

function decodeEntities(s) {
  return String(s || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/\s+/g, " ").trim();
}

// Only plain public http(s) addresses. Anything that looks like a private/local host is refused.
function checkUrl(raw) {
  const m = /^(https?):\/\/([^\/?#]+)([^#]*)/i.exec(String(raw || "").trim());
  if (!m) return null;
  const host = m[2].toLowerCase();
  if (host.indexOf("@") !== -1 || host.indexOf("[") !== -1) return null;
  const hp = host.split(":");
  if (hp.length > 2 || (hp[1] && hp[1] !== "80" && hp[1] !== "443")) return null;
  const h = hp[0];
  if (!/^[a-z0-9.-]+$/.test(h) || h.indexOf(".") === -1) return null;
  if (/(^|\.)(localhost|local|internal|lan|home|corp|intranet)$/.test(h)) return null;
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (ip) return null; // no raw IP addresses at all
  if (/^\d+$/.test(h.replace(/\./g, ""))) return null;
  return { url: m[1].toLowerCase() + "://" + m[2] + m[3], origin: m[1].toLowerCase() + "://" + m[2], host: h };
}

function metaContent(html, keys) {
  for (const key of keys) {
    const re1 = new RegExp('<meta[^>]+(?:property|name|itemprop)=["\']' + key + '["\'][^>]*content=["\']([^"\']*)["\']', "i");
    const re2 = new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name|itemprop)=["\']' + key + '["\']', "i");
    const m = re1.exec(html) || re2.exec(html);
    if (m && m[1]) return decodeEntities(m[1]);
  }
  return "";
}

function parsePrice(v) {
  if (v === null || v === undefined) return null;
  let s = String(v).replace(/[^0-9.,]/g, "");
  if (!s) return null;
  if (s.indexOf(",") !== -1 && s.indexOf(".") !== -1) s = s.replace(/,/g, "");
  else if (/,\d{2}$/.test(s) && s.indexOf(".") === -1) s = s.replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = parseFloat(s);
  return isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null;
}

function* walk(node) {
  if (Array.isArray(node)) { for (const n of node) yield* walk(n); }
  else if (node && typeof node === "object") {
    yield node;
    for (const k of Object.keys(node)) yield* walk(node[k]);
  }
}

function fromJsonLd(html) {
  const out = { title: "", image: "", price: null };
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    let data;
    try { data = JSON.parse(m[1].trim()); } catch (_) { continue; }
    for (const n of walk(data)) {
      const t = [].concat(n["@type"] || []).join(",");
      if (!/Product/i.test(t)) continue;
      if (!out.title && typeof n.name === "string") out.title = decodeEntities(n.name);
      if (!out.image && n.image) {
        const im = [].concat(n.image)[0];
        out.image = typeof im === "string" ? im : (im && im.url) || "";
      }
      if (out.price === null && n.offers) {
        for (const o of [].concat(n.offers)) {
          const p = parsePrice(o.price !== undefined ? o.price : o.lowPrice);
          if (p !== null) { out.price = p; break; }
          if (o.priceSpecification) {
            const q = parsePrice([].concat(o.priceSpecification)[0].price);
            if (q !== null) { out.price = q; break; }
          }
        }
      }
    }
  }
  return out;
}

function absolute(src, origin) {
  if (!src) return "";
  if (/^https?:\/\//i.test(src)) return src;
  if (src.indexOf("//") === 0) return "https:" + src;
  if (src.charAt(0) === "/") return origin + src;
  return "";
}

const WALLS = /robot check|are you a human|just a moment|access denied|attention required|captcha|verify you are|page not found|^403|^404|service unavailable/i;

// A readable name from the web address itself, e.g. /Lego-Technic-Set/dp/B0123 -> "Lego Technic Set".
function titleFromPath(url) {
  const path = url.replace(/^https?:\/\/[^\/]+/i, "").split(/[?#]/)[0];
  const segs = path.split("/").filter(Boolean).filter((s) => !/^(dp|gp|product|products|p|item|ip|dp|b|www)$/i.test(s));
  let best = "";
  for (const s of segs) {
    if (/^[A-Z0-9]{8,}$/.test(s) || /^\d+$/.test(s)) continue;
    if ((s.match(/-/g) || []).length >= 2 && s.length > best.length) best = s;
  }
  if (!best) return "";
  const words = decodeURIComponent(best).replace(/\.(html?|php)$/i, "").split(/[-_]+/).filter(Boolean);
  const t = words.join(" ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}


function divBlock(html, id) {
  const m = new RegExp('<div[^>]+id=["\']' + id + '["\'][^>]*>').exec(html);
  if (!m) return "";
  let depth = 1;
  const start = m.index + m[0].length;
  const re = /<(\/?)div\b/g;
  re.lastIndex = start;
  let t;
  while ((t = re.exec(html)) && re.lastIndex - start < 120000) {
    depth += t[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, t.index);
  }
  return html.slice(start, start + 8000);
}

function spanBlock(text, start) {
  let depth = 0;
  const re = /<(\/?)span\b/g;
  re.lastIndex = start;
  let t;
  while ((t = re.exec(text)) && re.lastIndex - start < 4000) {
    depth += t[1] ? -1 : 1;
    if (depth === 0) return text.slice(start, text.indexOf(">", t.index) + 1);
  }
  return text.slice(start, start + 600);
}

// Amazon: only the main buy box counts; carousels and "other sellers" rows have prices too.
function amazonPrices(html) {
  const out = { price: null, original: null, unavailable: false };
  let block = "";
  for (const id of ["corePriceDisplay_desktop_feature_div", "corePrice_feature_div", "apex_desktop_newAccordionRow", "price_inside_buybox", "newBuyBoxPrice", "tp_price_block_total_price_ww"]) {
    block = divBlock(html, id);
    if (block && (block.indexOf("a-price") !== -1 || block.indexOf("a-offscreen") !== -1)) break;
    block = "";
  }
  if (!block) {
    const low = html.toLowerCase();
    out.unavailable = low.indexOf("cannot be shipped to your selected delivery location") !== -1 || low.indexOf("currently unavailable") !== -1;
    return out;
  }
  const read = (span) => {
    const w = /a-price-whole">([\d,]+)/.exec(span), f = /a-price-fraction">(\d+)/.exec(span);
    if (w) return parsePrice(w[1] + "." + (f ? f[1] : "00"));
    const o = /a-offscreen">([^<]+)</.exec(span);
    return o ? parsePrice(o[1]) : null;
  };
  const re = /<span[^>]+class="a-price([^"]*)"[^>]*>/g;
  let m;
  while ((m = re.exec(block))) {
    const v = read(spanBlock(block, m.index));
    if (v === null) continue;
    if (m[1].indexOf("a-text-price") !== -1 || m[0].indexOf('data-a-strike="true"') !== -1) { if (out.original === null) out.original = v; }
    else if (out.price === null) out.price = v;
  }
  if (out.original !== null && out.price !== null && out.original <= out.price) out.original = null;
  return out;
}

function isBlocked(status, html) {
  if ([401, 403, 407, 429, 451, 503].indexOf(status) !== -1) return true;
  const low = String(html || "").slice(0, 60000).toLowerCase();
  const t = /<title[^>]*>([\s\S]*?)<\/title>/.exec(low);
  const title = t ? t[1] : "";
  const marks = ["robot check", "enter the characters you see", "are you a human", "just a moment", "access denied", "attention required", "captcha", "verify you are human", "unusual traffic", "pardon our interruption"];
  if (marks.some((m) => title.indexOf(m) !== -1)) return true;
  if (String(html || "").length < 3000 && (low.indexOf("<script") !== -1 || low.indexOf("<style") !== -1) && low.indexOf("og:title") === -1) return true;
  return false;
}

function parsePage(html, url, origin) {
  const ld = fromJsonLd(html);
  let title = metaContent(html, ["og:title", "twitter:title"]) || ld.title;
  if (!title) {
    const t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
    title = t ? decodeEntities(t[1]) : "";
  }
  if (WALLS.test(title)) title = "";
  // A title that is only the shop's own name (e.g. "Amazon.com") means we were shown a blocker page.
  const bare = title.toLowerCase().replace(/[^a-z0-9.]/g, "");
  const hostName = origin.replace(/^https?:\/\/(www\.)?/i, "").toLowerCase();
  if (bare && (hostName === bare || hostName.indexOf(bare + ".") === 0)) title = "";
  if (!title) title = titleFromPath(url);
  title = title.replace(/\s*[|\-–—:]\s*(Amazon\.[a-z.]+|Walmart\.com|Target|Best Buy|eBay|Etsy)[^|]*$/i, "").slice(0, 180);

  let image = absolute(metaContent(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]) || ld.image, origin);
  let price = ld.price;
  let original = null;
  if (/amazon\./i.test(origin) || html.indexOf('id="productTitle"') !== -1) {
    const az = amazonPrices(html);
    if (az.price !== null) price = az.price;
    original = az.original;
  }
  if (price === null) price = parsePrice(metaContent(html, ["product:price:amount", "og:price:amount", "twitter:data1", "price"]));
  if (price === null) {
    const m = /itemprop=["']price["'][^>]*content=["']([^"']+)["']/i.exec(html) || /["']price["']\s*:\s*["']?(\d[\d.,]*)/i.exec(html);
    if (m) price = parsePrice(m[1]);
  }
  if (original === null) original = parsePrice(metaContent(html, ["product:original_price:amount", "og:price:standard_amount"]));
  if (original !== null && price !== null && original <= price) original = null;
  return { title: title, image: image, price: price, original: original };
}

module.exports = { checkUrl, parsePage, titleFromPath, isBlocked };
