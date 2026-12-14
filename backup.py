#!/usr/bin/env python3
"""Nightly backup of Velvet Wishlist's data.

Copies the databases (using SQLite's own backup, which is safe while the site is running),
the uploaded photos, and the server rules/hooks into a new dated folder under
~/BACKUPS OF VELVET WISHLIST/nightly/. Each copy is checked before it's kept. Old ones are
pruned: the last 14 days plus one per week for 8 weeks.

  backup.py              back up now
  backup.py --if-needed  only if the newest backup is more than 20 hours old (used after a reboot)

It only ever deletes folders it made itself (named like 2026-12-15_0315).
"""
import os, re, shutil, sqlite3, sys, time
from datetime import datetime, timedelta

HOME = os.path.expanduser("~")
SRC = os.path.join(HOME, "pocketbase", "pb_data")
EXTRA = [os.path.join(HOME, "pocketbase", d) for d in ("pb_hooks", "pb_migrations")]
DEST = os.path.join(HOME, "BACKUPS OF VELVET WISHLIST", "nightly")
LOG = os.path.join(DEST, "backup.log")
NAME = re.compile(r"^\d{4}-\d{2}-\d{2}_\d{4}$")
KEEP_DAILY, KEEP_WEEKLY = 14, 8
# These must exist and have data, or something is wrong with the copy.
MUST_HAVE = {"data.db": ("users", "boards", "items")}


def log(msg):
    line = f"[{datetime.now():%Y-%m-%d %H:%M:%S}] {msg}"
    print(line, flush=True)
    try:
        with open(LOG, "a") as f:
            f.write(line + "\n")
    except OSError:
        pass


def existing():
    return sorted(d for d in os.listdir(DEST) if NAME.match(d) and os.path.isdir(os.path.join(DEST, d)))


def newest_age_hours():
    names = existing()
    if not names:
        return None
    t = datetime.strptime(names[-1], "%Y-%m-%d_%H%M")
    return (datetime.now() - t).total_seconds() / 3600


def copy_db(name, out_dir):
    src = sqlite3.connect(f"file:{os.path.join(SRC, name)}?mode=ro", uri=True, timeout=30)
    dst = sqlite3.connect(os.path.join(out_dir, name))
    try:
        src.backup(dst)
    finally:
        dst.close()
        src.close()
    chk = sqlite3.connect(os.path.join(out_dir, name))
    try:
        res = chk.execute("PRAGMA integrity_check").fetchone()[0]
        if res != "ok":
            raise RuntimeError(f"{name} failed its integrity check: {res}")
        for table in MUST_HAVE.get(name, ()):
            n = chk.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
            if table == "users" and n < 1:
                raise RuntimeError(f"{name}: {table} is empty, refusing to keep this backup")
    finally:
        chk.close()
    return os.path.getsize(os.path.join(out_dir, name))


def prune():
    names = existing()
    keep = set(names[-KEEP_DAILY:])
    weekly = {}
    for n in names:
        d = datetime.strptime(n, "%Y-%m-%d_%H%M")
        weekly.setdefault(d.isocalendar()[:2], n)  # the first backup of each week
    for key in sorted(weekly)[-KEEP_WEEKLY:]:
        keep.add(weekly[key])
    for n in names:
        if n not in keep:
            shutil.rmtree(os.path.join(DEST, n))
            log(f"pruned old backup {n}")


def main():
    os.makedirs(DEST, exist_ok=True)
    if "--if-needed" in sys.argv:
        age = newest_age_hours()
        if age is not None and age < 20:
            log(f"skipped: newest backup is {age:.1f}h old")
            return 0
    stamp = datetime.now().strftime("%Y-%m-%d_%H%M")
    work = os.path.join(DEST, f".incoming-{stamp}")
    final = os.path.join(DEST, stamp)
    if os.path.exists(final):
        log(f"skipped: {stamp} already exists")
        return 0
    shutil.rmtree(work, ignore_errors=True)
    os.makedirs(work)
    try:
        sizes = {n: copy_db(n, work) for n in ("data.db", "auxiliary.db")}
        storage = os.path.join(SRC, "storage")
        if os.path.isdir(storage):
            shutil.copytree(storage, os.path.join(work, "storage"))
        for d in EXTRA:
            if os.path.isdir(d):
                shutil.copytree(d, os.path.join(work, os.path.basename(d)))
        os.rename(work, final)
    except Exception as err:
        shutil.rmtree(work, ignore_errors=True)
        log(f"FAILED: {err}")
        with open(os.path.join(DEST, "LAST_FAILURE.txt"), "w") as f:
            f.write(f"{datetime.now():%Y-%m-%d %H:%M} {err}\n")
        return 1
    try:
        os.remove(os.path.join(DEST, "LAST_FAILURE.txt"))
    except OSError:
        pass
    files = sum(len(fs) for _, _, fs in os.walk(os.path.join(final, "storage"))) if os.path.isdir(os.path.join(final, "storage")) else 0
    log(f"OK {stamp}: data.db {sizes['data.db']//1024}KB, auxiliary.db {sizes['auxiliary.db']//1024}KB, {files} uploaded file(s)")
    prune()
    return 0


if __name__ == "__main__":
    sys.exit(main())
