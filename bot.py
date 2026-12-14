import os, re, time, json, html, urllib.parse, urllib.request
from datetime import datetime, timezone

PB_URL = os.environ.get("PB_URL", "http://127.0.0.1:8090").rstrip("/")
PB_ADMIN_EMAIL = os.environ.get("PB_ADMIN_EMAIL", "")
PB_ADMIN_PASSWORD = os.environ.get("PB_ADMIN_PASSWORD", "")
POLL_INTERVAL_SECONDS = int(os.environ.get("POLL_INTERVAL_SECONDS", "21600"))
MAX_REASONABLE_PRICE = float(os.environ.get("MAX_REASONABLE_PRICE", "1500.0"))
MIN_REASONABLE_PRICE = float(os.environ.get("MIN_REASONABLE_PRICE", "0.50"))
MAX_PRICE_MULTIPLIER = float(os.environ.get("MAX_PRICE_MULTIPLIER", "3.0"))
MIN_PRICE_MULTIPLIER = float(os.environ.get("MIN_PRICE_MULTIPLIER", "0.25"))

USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"

def log(msg):
    print(f"[{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')}] {msg}", flush=True)

def http_json(method, path, payload=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = token
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(f"{PB_URL}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}

def authenticate_pocketbase():
    if not PB_ADMIN_EMAIL or not PB_ADMIN_PASSWORD:
        return None
    for auth_path in ("/api/collections/_superusers/auth-with-password", "/api/admins/auth-with-password"):
        try:
            res = http_json("POST", auth_path, {"identity": PB_ADMIN_EMAIL, "password": PB_ADMIN_PASSWORD})
            if res.get("token"):
                return res["token"]
        except Exception:
            continue
    return None

def fetch_all_items(token):
    items, page = [], 1
    while True:
        res = http_json("GET", f"/api/collections/items/records?page={page}&perPage=200", token=token)
        batch = res.get("items", [])
        items.extend(batch)
        if page >= res.get("totalPages", 1) or not batch:
            break
        page += 1
    return items

def fetch_page_html(url):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-AU,en;q=0.9",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read(2_000_000).decode("utf-8", errors="ignore")

def extract_image_url(page_html, base_url):
    for pat in (
        r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
        r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'data-old-hires=["\'](https?://[^"\']+)["\']',
        r'"hiRes"\s*:\s*"(https?://[^"]+)"',
        r'"large"\s*:\s*"(https?://[^"]+)"',
        r'<img[^>]+id=["\']landingImage["\'][^>]+src=["\'](https?://[^"\']+)["\']',
    ):
        m = re.search(pat, page_html, flags=re.IGNORECASE)
        if m:
            resolved = urllib.parse.urljoin(base_url, html.unescape(m.group(1)).strip())
            if resolved.startswith(("http://", "https://")) and "transparent-pixel" not in resolved:
                return resolved
    return ""

def extract_candidate_price(page_html):
    # 1. Structured product price tags & Amazon main offscreen price
    for pat in (
        r'<meta[^>]+property=["\']product:price:amount["\'][^>]+content=["\']([^"\']+)["\']',
        r'<span[^>]+class=["\'][^"\']*a-price[^"\']*["\'][^>]*>\s*<span[^>]+class=["\']a-offscreen["\'][^>]*>\s*(?:A\$|\$|US\$)?\s*([0-9]{1,4}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)',
        r'"priceAmount"\s*:\s*([0-9]+(?:\.[0-9]{1,2})?)',
        r'"price"\s*:\s*"?([0-9]+(?:\.[0-9]{1,2})?)"?',
    ):
        m = re.search(pat, page_html, flags=re.IGNORECASE)
        if m:
            try:
                val = round(float(re.sub(r"[^0-9.]", "", m.group(1))), 2)
                if MIN_REASONABLE_PRICE <= val <= MAX_REASONABLE_PRICE:
                    return val
            except ValueError:
                pass

    # 2. Fallback text scan that skips Afterpay / Zip / Pay-in-4 / shipping lines
    text = html.unescape(re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>|<[^>]+>", " ", page_html, flags=re.IGNORECASE))
    text = re.sub(r"\s+", " ", text)
    installment_words = ("afterpay", "zip", "klarna", "pay in 4", "/payment", "per week", "fortnight", "installment", "instalment", "off $")
    for match in re.finditer(r"(?:A\$|\$|US\$)\s*([0-9]{1,4}(?:,[0-9]{3})*\.[0-9]{2})", text):
        start, end = match.span()
        context = text[max(0, start - 35):min(len(text), end + 45)].lower()
        if any(w in context for w in installment_words):
            continue
        try:
            val = round(float(match.group(1).replace(",", "")), 2)
            if MIN_REASONABLE_PRICE <= val <= MAX_REASONABLE_PRICE:
                return val
        except ValueError:
            continue
    return None

def is_price_reasonable(new_price, existing_current):
    if new_price < MIN_REASONABLE_PRICE or new_price > MAX_REASONABLE_PRICE:
        return False, f"${new_price:.2f} outside ${MIN_REASONABLE_PRICE}-${MAX_REASONABLE_PRICE}"
    if isinstance(existing_current, (int, float)) and existing_current > 0:
        if new_price > existing_current * MAX_PRICE_MULTIPLIER or new_price < existing_current * MIN_PRICE_MULTIPLIER:
            return False, f"${new_price:.2f} too far from ${existing_current:.2f}"
    return True, "ok"

def process_cycle(token):
    items = fetch_all_items(token)
    log(f"Checking {len(items)} item(s)...")
    for item in items:
        item_id, title, link = item.get("id"), item.get("title", "Item"), (item.get("link") or "").strip()
        if not item_id or not link.startswith(("http://", "https://")):
            continue
        # An uploaded photo wins over scraping an image from the product page.
        current_image = (item.get("imageUrl") or item.get("photo") or "").strip()
        existing_current = item.get("currentPrice") if isinstance(item.get("currentPrice"), (int, float)) and item.get("currentPrice") > 0 else None
        existing_original = item.get("originalPrice") if isinstance(item.get("originalPrice"), (int, float)) and item.get("originalPrice") > 0 else None
        try:
            page_html = fetch_page_html(link)
        except Exception as err:
            log(f"Skip '{title}': {err}")
            continue
        patch = {}
        if not current_image:
            found_img = extract_image_url(page_html, link)
            if found_img:
                patch["imageUrl"] = found_img
                log(f"Image found for '{title}'")
        scraped_price = extract_candidate_price(page_html)
        if scraped_price is not None:
            ok, reason = is_price_reasonable(scraped_price, existing_current)
            if not ok:
                log(f"Blocked '{title}': {reason}")
            elif existing_current is None:
                patch["currentPrice"] = scraped_price
                patch["originalPrice"] = scraped_price
                log(f"Initial price '{title}': ${scraped_price:.2f}")
            elif scraped_price != existing_current:
                patch["currentPrice"] = scraped_price
                if scraped_price < existing_current:
                    patch["originalPrice"] = max(existing_original or 0, existing_current)
                    log(f"Price drop '{title}': ${existing_current:.2f} -> ${scraped_price:.2f}")
                else:
                    if existing_original is None or scraped_price > existing_original:
                        patch["originalPrice"] = scraped_price
                    log(f"Price update '{title}': ${existing_current:.2f} -> ${scraped_price:.2f}")
        if patch:
            try:
                http_json("PATCH", f"/api/collections/items/records/{item_id}", patch, token=token)
            except Exception as err:
                log(f"Update failed '{title}': {err}")

def main():
    log("Bot started.")
    while True:
        try:
            process_cycle(authenticate_pocketbase())
        except Exception as err:
            log(f"Cycle error: {err}")
        time.sleep(POLL_INTERVAL_SECONDS)

if __name__ == "__main__":
    main()
