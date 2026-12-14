"""Velvet Wishlist price bot.

Every POLL_INTERVAL_SECONDS it looks at each gift that has a link, reads the product page
the way an ordinary request sees it, and keeps price / was-price / picture up to date.

It does not try to get past bot protection. If a shop shows a challenge, captcha or error
page, the gift is marked "blocked", the price is left exactly as it was, and that shop is
left alone for a while. Those gifts can be priced by hand, or added with the "Add from any
site" button in the app, which reads the page in your own browser.

Run `python3 bot.py --check <url or saved .html file>` to see what it would read.
"""
import os, sys, time, json, random, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone

import pricing

PB_URL = os.environ.get("PB_URL", "http://127.0.0.1:8090").rstrip("/")
PB_ADMIN_EMAIL = os.environ.get("PB_ADMIN_EMAIL", "")
PB_ADMIN_PASSWORD = os.environ.get("PB_ADMIN_PASSWORD", "")
POLL_INTERVAL_SECONDS = int(os.environ.get("POLL_INTERVAL_SECONDS", "21600"))
MAX_REASONABLE_PRICE = float(os.environ.get("MAX_REASONABLE_PRICE", "1500.0"))
MIN_REASONABLE_PRICE = float(os.environ.get("MIN_REASONABLE_PRICE", "0.50"))
MAX_PRICE_MULTIPLIER = float(os.environ.get("MAX_PRICE_MULTIPLIER", "3.0"))
MIN_PRICE_MULTIPLIER = float(os.environ.get("MIN_PRICE_MULTIPLIER", "0.25"))
BLOCK_BACKOFF_SECONDS = int(os.environ.get("BLOCK_BACKOFF_SECONDS", str(24 * 3600)))
NEW_ITEM_POLL_SECONDS = int(os.environ.get("NEW_ITEM_POLL_SECONDS", "30"))
PAUSE_BETWEEN_PAGES = (3.0, 8.0)  # seconds, so we're never a burst of requests

USER_AGENT = os.environ.get(
    "BOT_USER_AGENT",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
)

_blocked_until = {}  # host -> epoch seconds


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


def fetch_all_items(token, flt=""):
    items, page = [], 1
    q = "&filter=" + urllib.parse.quote(flt) if flt else ""
    while True:
        res = http_json("GET", f"/api/collections/items/records?page={page}&perPage=200{q}", token=token)
        batch = res.get("items", [])
        items.extend(batch)
        if page >= res.get("totalPages", 1) or not batch:
            break
        page += 1
    return items


def fetch_page(url):
    """-> (status, html). Redirects (amzn.asia, a.co, bit.ly...) are followed."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-AU,en;q=0.9",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, resp.read(3_000_000).decode("utf-8", errors="ignore")
    except urllib.error.HTTPError as err:
        try:
            body = err.read(200_000).decode("utf-8", errors="ignore")
        except Exception:
            body = ""
        return err.code, body


def is_price_reasonable(new_price, existing_current):
    if new_price < MIN_REASONABLE_PRICE or new_price > MAX_REASONABLE_PRICE:
        return False, f"${new_price:.2f} outside ${MIN_REASONABLE_PRICE}-${MAX_REASONABLE_PRICE}"
    if isinstance(existing_current, (int, float)) and existing_current > 0:
        if new_price > existing_current * MAX_PRICE_MULTIPLIER or new_price < existing_current * MIN_PRICE_MULTIPLIER:
            return False, f"${new_price:.2f} too far from ${existing_current:.2f}"
    return True, "ok"


def check_url(url):
    """Read one page. -> (state, info) where state is ok / blocked / error."""
    status, body = fetch_page(url)
    state = pricing.classify(status, body)
    if state != "ok":
        return state, {}
    return "ok", pricing.parse_page(body, url)


def number(v):
    return v if isinstance(v, (int, float)) and v > 0 else None


def check_item(item, token):
    item_id, title, link = item.get("id"), item.get("title", "Item"), (item.get("link") or "").strip()
    host = urllib.parse.urlparse(link).netloc.lower()
    now = time.time()
    patch = {}

    if _blocked_until.get(host, 0) > now:
        return  # this shop blocked us recently: leave it (and the gift) alone

    current_image = (item.get("imageUrl") or item.get("photo") or "").strip()
    existing_current = number(item.get("currentPrice"))
    existing_original = number(item.get("originalPrice"))

    try:
        state, info = check_url(link)
    except Exception as err:
        log(f"Skip '{title}': {err}")
        return

    if state == "blocked":
        _blocked_until[host] = now + BLOCK_BACKOFF_SECONDS
        patch["priceNote"] = "blocked"
        log(f"'{title}': {host} blocked the request, leaving the price as it is and pausing that shop")
    elif state == "error":
        patch["priceNote"] = "error"
        log(f"'{title}': page error")
    else:
        if not current_image and info.get("image"):
            patch["imageUrl"] = info["image"]
            log(f"Image found for '{title}'")
        scraped, was = info.get("price"), info.get("original")
        if scraped is None:
            patch["priceNote"] = "unavailable" if info.get("unavailable") else "no-price"
            log(f"'{title}': no price on the page ({patch['priceNote']})")
        else:
            patch["priceNote"] = "ok"
            ok, reason = is_price_reasonable(scraped, existing_current)
            if not ok:
                patch["priceNote"] = "odd-price"
                log(f"Blocked '{title}': {reason}")
            else:
                new_original = existing_original
                if existing_current is None:
                    patch["currentPrice"] = scraped
                    new_original = scraped
                    log(f"Initial price '{title}': ${scraped:.2f}")
                elif scraped != existing_current:
                    patch["currentPrice"] = scraped
                    if scraped < existing_current:
                        new_original = max(existing_original or 0, existing_current)
                        log(f"Price drop '{title}': ${existing_current:.2f} -> ${scraped:.2f}")
                    else:
                        if existing_original is None or scraped > existing_original:
                            new_original = scraped
                        log(f"Price update '{title}': ${existing_current:.2f} -> ${scraped:.2f}")
                # A was-price shown by the shop itself is a real discount worth showing.
                if was and was > scraped and was <= scraped * MAX_PRICE_MULTIPLIER and (new_original is None or was > new_original):
                    new_original = was
                if new_original is not None and new_original != existing_original:
                    patch["originalPrice"] = new_original

    patch["priceCheckedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    # Only save what actually changed: every save is pushed live to everyone's phones.
    patch = {k: v for k, v in patch.items() if item.get(k) != v}
    if not patch:
        return
    try:
        http_json("PATCH", f"/api/collections/items/records/{item_id}", patch, token=token)
    except Exception as err:
        log(f"Update failed '{title}': {err}")


def process_cycle(token):
    items = fetch_all_items(token)
    log(f"Checking {len(items)} item(s)...")
    for item in items:
        link = (item.get("link") or "").strip()
        if not item.get("id") or not link.startswith(("http://", "https://")):
            continue
        check_item(item, token)
        time.sleep(random.uniform(*PAUSE_BETWEEN_PAGES))


_tried_new = set()  # new gifts already attempted by this process (a failed one waits for the next full cycle)


def process_new(token):
    """Look at gifts added since the last check: they have a link but no priceCheckedAt yet."""
    fresh = fetch_all_items(token, 'link ~ "http" && priceCheckedAt = ""')
    fresh = [i for i in fresh if i["id"] not in _tried_new]
    for item in fresh:
        _tried_new.add(item["id"])
        log(f"New gift '{item.get('title', 'Item')}': checking now")
        check_item(item, token)
        time.sleep(random.uniform(1.0, 3.0))


def cli_check(target):
    if os.path.isfile(target):
        body, url = open(target, encoding="utf-8", errors="ignore").read(), "https://saved.example/"
        state, info = pricing.classify(200, body), pricing.parse_page(body, url)
    else:
        state, info = check_url(target)
    print(json.dumps({"state": state, **info}, indent=2))


def main():
    if len(sys.argv) >= 3 and sys.argv[1] == "--check":
        cli_check(sys.argv[2])
        return
    log("Bot started.")
    next_full = 0.0
    while True:
        try:
            token = authenticate_pocketbase()
            if time.time() >= next_full:
                process_cycle(token)
                _tried_new.clear()
                next_full = time.time() + POLL_INTERVAL_SECONDS
            else:
                process_new(token)
        except Exception as err:
            log(f"Cycle error: {err}")
        time.sleep(NEW_ITEM_POLL_SECONDS)


if __name__ == "__main__":
    main()
