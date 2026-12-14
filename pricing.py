"""Reading product pages: price, was-price, title and image.

This only reads what a shop sends to an ordinary request. It does not try to get past
bot protection: if a shop shows a challenge, captcha or error page, the page is
classified as "blocked" and left alone (the bot backs off and the price stays as it was).
"""
import html as htmllib
import json
import re
import urllib.parse

MIN_PRICE = 0.5
MAX_PRICE = 100000.0

BLOCK_MARKERS = (
    "robot check", "enter the characters you see", "are you a human", "just a moment",
    "access denied", "attention required", "captcha", "verify you are human",
    "unusual traffic", "request blocked", "pardon our interruption", "px-captcha",
)


def classify(status, page_html):
    """'blocked' when the shop didn't give us a real page, otherwise 'ok'."""
    if status in (401, 403, 407, 429, 451, 503):
        return "blocked"
    if status and status >= 400:
        return "error"
    low = (page_html or "")[:60000].lower()
    title = re.search(r"<title[^>]*>(.*?)</title>", low, re.S)
    title = title.group(1) if title else ""
    if any(m in title for m in BLOCK_MARKERS):
        return "blocked"
    # Tiny script-only pages are almost always a challenge, not a product page.
    if len(page_html or "") < 3000 and ("<script" in low or "<style" in low) and "og:title" not in low:
        return "blocked"
    if any(m in low for m in ("captcha-delivery", "/cdn-cgi/challenge", "g-recaptcha", "h-captcha")) and "og:title" not in low:
        return "blocked"
    return "ok"


def to_price(value):
    if value is None:
        return None
    s = re.sub(r"[^0-9.,]", "", str(value))
    if not s:
        return None
    if "," in s and "." in s:
        s = s.replace(",", "")
    elif re.search(r",\d{2}$", s) and "." not in s:
        s = s.replace(",", ".")
    else:
        s = s.replace(",", "")
    try:
        n = round(float(s), 2)
    except ValueError:
        return None
    return n if MIN_PRICE <= n <= MAX_PRICE else None


def _meta(page_html, *keys):
    for key in keys:
        for pat in (
            r'<meta[^>]+(?:property|name|itemprop)=["\']%s["\'][^>]*content=["\']([^"\']*)["\']' % re.escape(key),
            r'<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name|itemprop)=["\']%s["\']' % re.escape(key),
        ):
            m = re.search(pat, page_html, re.I)
            if m and m.group(1).strip():
                return htmllib.unescape(m.group(1)).strip()
    return ""


def _div_block(page_html, element_id):
    """The markup inside <div id="element_id">...</div>, matching nested divs."""
    m = re.search(r'<div[^>]+id=["\']%s["\'][^>]*>' % re.escape(element_id), page_html)
    if not m:
        return ""
    depth, i = 1, m.end()
    for t in re.finditer(r"<(/?)div\b", page_html[i:i + 120000]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return page_html[m.end(): i + t.start()]
    return page_html[m.end(): m.end() + 8000]


def _span_block(text, start):
    """The full <span ...>...</span> starting at `start`, matching nested spans."""
    depth = 0
    for t in re.finditer(r"<(/?)span\b", text[start:start + 4000]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            end = text.find(">", start + t.start())
            return text[start: end + 1]
    return text[start:start + 600]


def _walk(node):
    if isinstance(node, list):
        for n in node:
            yield from _walk(n)
    elif isinstance(node, dict):
        yield node
        for v in node.values():
            yield from _walk(v)


def _json_ld(page_html):
    out = {"title": "", "image": "", "price": None, "original": None, "currency": ""}
    for m in re.finditer(r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>', page_html, re.I):
        try:
            data = json.loads(m.group(1).strip())
        except ValueError:
            continue
        for n in _walk(data):
            t = n.get("@type")
            if "Product" not in (t if isinstance(t, list) else [t]) and "Product" not in str(t):
                continue
            out["title"] = out["title"] or (n.get("name") if isinstance(n.get("name"), str) else "")
            img = n.get("image")
            img = img[0] if isinstance(img, list) and img else img
            if isinstance(img, dict):
                img = img.get("url")
            out["image"] = out["image"] or (img if isinstance(img, str) else "")
            offers = n.get("offers")
            for o in (offers if isinstance(offers, list) else [offers]):
                if not isinstance(o, dict):
                    continue
                spec = o.get("priceSpecification")
                spec = spec[0] if isinstance(spec, list) and spec else spec
                p = to_price(o.get("price", o.get("lowPrice")))
                if p is None and isinstance(spec, dict):
                    p = to_price(spec.get("price"))
                if p is not None and out["price"] is None:
                    out["price"] = p
                    out["currency"] = str(o.get("priceCurrency") or "")
    return out


def _amazon(page_html):
    """Amazon: only the price in the main buy box counts. Carousels, 'other sellers' and
    sponsored rows also contain prices, and taking those gives the wrong number."""
    res = {"price": None, "original": None, "unavailable": False}
    block = ""
    for bid in ("corePriceDisplay_desktop_feature_div", "corePrice_feature_div", "apex_desktop_newAccordionRow",
                "price_inside_buybox", "newBuyBoxPrice", "priceblock_ourprice_row", "tp_price_block_total_price_ww"):
        block = _div_block(page_html, bid)
        if block and "a-price" in block or "a-offscreen" in block:
            break
        block = ""
    if not block:
        for pid in ("priceblock_dealprice", "priceblock_ourprice", "priceblock_saleprice"):
            m = re.search(r'id=["\']%s["\'][^>]*>([^<]+)<' % pid, page_html)
            if m:
                res["price"] = to_price(m.group(1))
                return res
        low = page_html.lower()
        res["unavailable"] = any(s in low for s in (
            "cannot be shipped to your selected delivery location", "currently unavailable", "no featured offers available"))
        return res

    def read(span_html):
        whole = re.search(r'a-price-whole">([\d,]+)', span_html)
        frac = re.search(r'a-price-fraction">(\d+)', span_html)
        if whole:
            return to_price(f"{whole.group(1)}.{frac.group(1) if frac else '00'}")
        off = re.search(r'a-offscreen">([^<]+)<', span_html)
        return to_price(off.group(1)) if off else None

    for m in re.finditer(r'<span[^>]+class="a-price([^"]*)"[^>]*>', block):
        cls = m.group(1)
        inner = _span_block(block, m.start())
        strike = "a-text-price" in cls or 'data-a-strike="true"' in m.group(0)
        val = read(inner)
        if val is None:
            continue
        if strike:
            res["original"] = res["original"] or val
        elif res["price"] is None:
            res["price"] = val
    if res["original"] is not None and res["price"] is not None and res["original"] <= res["price"]:
        res["original"] = None
    return res


def _title(page_html):
    t = _meta(page_html, "og:title", "twitter:title")
    if not t:
        m = re.search(r'id=["\']productTitle["\'][^>]*>\s*([^<]+?)\s*<', page_html)
        t = htmllib.unescape(m.group(1)).strip() if m else ""
    if not t:
        m = re.search(r"<title[^>]*>([\s\S]*?)</title>", page_html, re.I)
        t = htmllib.unescape(re.sub(r"\s+", " ", m.group(1))).strip() if m else ""
    return t[:180]


def _image(page_html, base_url):
    candidates = []
    m = re.search(r'id=["\']landingImage["\'][^>]*data-a-dynamic-image=["\']([^"\']+)["\']', page_html)
    if m:
        try:
            urls = json.loads(htmllib.unescape(m.group(1)))
            candidates.append(max(urls, key=lambda u: max(urls[u])))
        except (ValueError, TypeError):
            pass
    candidates.append(_meta(page_html, "og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"))
    for pat in (r'data-old-hires=["\'](https?://[^"\']+)["\']', r'"hiRes"\s*:\s*"(https?://[^"]+)"'):
        m = re.search(pat, page_html)
        if m:
            candidates.append(m.group(1))
    for c in candidates:
        if not c:
            continue
        url = urllib.parse.urljoin(base_url, htmllib.unescape(c).strip())
        if url.startswith(("http://", "https://")) and "transparent-pixel" not in url and "spinner" not in url:
            return url
    return ""


def parse_page(page_html, url):
    """-> {title, image, price, original, unavailable}; price/original are None when unknown."""
    host = urllib.parse.urlparse(url).netloc.lower()
    ld = _json_ld(page_html)
    price, original, unavailable = ld["price"], None, False

    if "amazon." in host or "productTitle" in page_html:
        az = _amazon(page_html)
        price = az["price"] if az["price"] is not None else price
        original, unavailable = az["original"], az["unavailable"]
        if az["price"] is None and not price:
            price = None

    if price is None:
        price = to_price(_meta(page_html, "product:price:amount", "og:price:amount", "price"))
    if price is None:
        m = re.search(r'itemprop=["\']price["\'][^>]*content=["\']([^"\']+)["\']', page_html, re.I)
        price = to_price(m.group(1)) if m else None
    if original is None:
        original = to_price(_meta(page_html, "product:original_price:amount", "og:price:standard_amount"))
    if original is not None and price is not None and original <= price:
        original = None

    title = ld["title"] or _title(page_html)
    return {
        "title": title or _title(page_html),
        "image": _image(page_html, url) or ld["image"],
        "price": price,
        "original": original,
        "unavailable": unavailable,
    }
