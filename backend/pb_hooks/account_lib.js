// Shared helpers for guest accounts and recovery codes (account.pb.js).

const GUEST_DOMAIN = "@guest.velvet.local";
// No 0/O, 1/I/L, so codes are easy to read out and type.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isGuestEmail(email) {
  return String(email || "").toLowerCase().endsWith(GUEST_DOMAIN);
}

// 12 characters from a 31-letter alphabet is about 59 bits: not guessable.
function newCode(len) {
  const raw = $security.randomStringWithAlphabet(len, ALPHABET);
  return raw.match(/.{1,4}/g).join("-");
}

function normalizeCode(code) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function hashCode(code) {
  return $security.sha256("velvet-recovery:" + normalizeCode(code));
}

function validBirthday(b) {
  const m = /^([A-Z][a-z]{2}) (\d{2})$/.exec(String(b || ""));
  if (!m || MONTHS.indexOf(m[1]) < 0) return false;
  const d = Number(m[2]);
  return d >= 1 && d <= 31;
}

// A small shared throttle so codes can't be tried quickly. Everyone arrives through the
// same tunnel address, so this counts all attempts together.
function throttle(key, max, windowMs) {
  const store = $app.store();
  const now = Date.now();
  const hits = (store.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    throw new ApiError(429, "Too many tries. Wait a minute and try again.");
  }
  hits.push(now);
  store.set(key, hits);
}

// Find the account a code belongs to: a recovery code, or an unexpired manager reset code.
function findByCode(code) {
  const norm = normalizeCode(code);
  if (norm.length < 8) return null;
  const h = hashCode(norm);
  try {
    return { record: $app.findFirstRecordByData("users", "recoveryHash", h), kind: "recovery" };
  } catch (_) {}
  try {
    const rec = $app.findFirstRecordByData("users", "resetHash", h);
    const exp = Date.parse(rec.getString("resetExpires"));
    if (exp && exp > Date.now()) return { record: rec, kind: "reset" };
  } catch (_) {}
  return null;
}

module.exports = { GUEST_DOMAIN, isGuestEmail, newCode, hashCode, validBirthday, throttle, findByCode };
