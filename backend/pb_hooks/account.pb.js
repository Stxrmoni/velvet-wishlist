/// <reference path="../pb_data/types.d.ts" />
// Guest accounts and getting back into an account without email.
//
// - POST /api/velvet/guest          {name, birthday}        -> a real account with a hidden random login
// - POST /api/velvet/claim  (auth)  {email, password}       -> a guest adds their own email and password
// - POST /api/velvet/recovery-code (auth)                   -> a fresh recovery code (the old one stops working)
// - GET  /api/velvet/recovery-status (auth)                 -> { hasCode }
// - POST /api/velvet/reset-code (auth) {board, member}      -> a manager makes a one-day reset code for a member
// - POST /api/velvet/recover        {code, password, check} -> get back in with either kind of code
//
// Codes are stored only as hashes, in hidden fields that clients can't read or write.

routerAdd("POST", "/api/velvet/guest", (e) => {
  const lib = require(`${__hooks}/account_lib.js`);
  lib.throttle("guest", 10, 60 * 1000);
  const body = e.requestInfo().body || {};
  const name = String(body.name || "").trim().slice(0, 60);
  const birthday = String(body.birthday || "").trim();
  if (!name) throw new BadRequestError("Please enter your name.");
  if (!lib.validBirthday(birthday)) throw new BadRequestError("Please choose your birthday.");

  const email = "guest-" + $security.randomStringWithAlphabet(16, "abcdefghijkmnpqrstuvwxyz23456789") + lib.GUEST_DOMAIN;
  const password = $security.randomString(32);
  const code = lib.newCode(12);

  const rec = new Record($app.findCollectionByNameOrId("users"));
  rec.setEmail(email);
  rec.setPassword(password);
  rec.set("name", name);
  rec.set("birthday", birthday);
  rec.set("emailVisibility", false);
  rec.set("recoveryHash", lib.hashCode(code));
  $app.save(rec);
  return e.json(200, { email, password, recoveryCode: code });
});

routerAdd("POST", "/api/velvet/claim", (e) => {
  const lib = require(`${__hooks}/account_lib.js`);
  const rec = $app.findRecordById("users", e.auth.id);
  if (!lib.isGuestEmail(rec.email())) throw new BadRequestError("This account already has an email.");
  const body = e.requestInfo().body || {};
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || lib.isGuestEmail(email)) {
    throw new BadRequestError("Please enter a real email address.");
  }
  if (password.length < 8 || password.length > 72) {
    throw new BadRequestError("Password must be at least 8 characters.");
  }
  let taken = false;
  try {
    $app.findAuthRecordByEmail("users", email);
    taken = true;
  } catch (_) {}
  if (taken) throw new BadRequestError("That email already has an account. Sign in with it instead.");

  rec.setEmail(email);
  rec.setPassword(password);
  rec.set("emailVisibility", true);
  $app.save(rec);
  return e.json(200, { email });
}, $apis.requireAuth("users"));

routerAdd("POST", "/api/velvet/recovery-code", (e) => {
  const lib = require(`${__hooks}/account_lib.js`);
  const rec = $app.findRecordById("users", e.auth.id);
  const code = lib.newCode(12);
  rec.set("recoveryHash", lib.hashCode(code));
  $app.save(rec);
  return e.json(200, { recoveryCode: code });
}, $apis.requireAuth("users"));

// Whether the signed-in person has a recovery code yet (never the code itself).
routerAdd("GET", "/api/velvet/recovery-status", (e) => {
  const rec = $app.findRecordById("users", e.auth.id);
  return e.json(200, { hasCode: rec.getString("recoveryHash") !== "" });
}, $apis.requireAuth("users"));

routerAdd("POST", "/api/velvet/reset-code", (e) => {
  const lib = require(`${__hooks}/account_lib.js`);
  const body = e.requestInfo().body || {};
  let board;
  try {
    board = $app.findRecordById("boards", String(body.board || ""));
  } catch (_) {
    throw new NotFoundError("Board not found.");
  }
  let managers = [];
  try { managers = JSON.parse(toString(board.get("managers"))) || []; } catch (_) {}
  if (!managers.includes(e.auth.id)) {
    throw new ForbiddenError("Only a board manager can make a reset code.");
  }
  const memberId = String(body.member || "");
  if (!(board.get("members") || []).includes(memberId)) throw new NotFoundError("They aren't on this board.");
  if (memberId === e.auth.id) throw new BadRequestError("Use your own recovery code instead.");

  const rec = $app.findRecordById("users", memberId);
  const code = lib.newCode(8);
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  rec.set("resetHash", lib.hashCode(code));
  rec.set("resetExpires", expires);
  $app.save(rec);
  return e.json(200, { code, expires });
}, $apis.requireAuth("users"));

routerAdd("POST", "/api/velvet/recover", (e) => {
  const lib = require(`${__hooks}/account_lib.js`);
  lib.throttle("recover", 10, 60 * 1000);
  const body = e.requestInfo().body || {};
  const found = lib.findByCode(body.code);
  if (!found) throw new BadRequestError("That code doesn't match an account. Check it and try again.");
  const rec = found.record;
  const guest = lib.isGuestEmail(rec.email());

  if (body.check) return e.json(200, { name: rec.getString("name"), guest });

  let password = String(body.password || "");
  if (guest) {
    password = $security.randomString(32);
  } else if (password.length < 8 || password.length > 72) {
    throw new BadRequestError("Password must be at least 8 characters.");
  }

  // Both kinds of code are used up; the person gets a fresh recovery code.
  const code = lib.newCode(12);
  rec.setPassword(password);
  rec.set("recoveryHash", lib.hashCode(code));
  rec.set("resetHash", "");
  rec.set("resetExpires", "");
  $app.save(rec);
  const out = { email: rec.email(), recoveryCode: code };
  if (guest) out.password = password;
  return e.json(200, out);
});

// Clients may never set the hidden code fields, or use the guest address space.
// (Hook handlers run in isolation, so the list is repeated inside each one.)

onRecordCreateRequest((e) => {
  if (e.hasSuperuserAuth()) return e.next();
  const body = e.requestInfo().body || {};
  if (["recoveryHash", "resetHash", "resetExpires"].some((k) => k in body)) throw new BadRequestError("Not allowed.");
  if (String(body.email || "").toLowerCase().endsWith("@guest.velvet.local")) {
    throw new BadRequestError("Please use a real email address.");
  }
  return e.next();
}, "users");

onRecordUpdateRequest((e) => {
  if (e.hasSuperuserAuth()) return e.next();
  const body = e.requestInfo().body || {};
  if (["recoveryHash", "resetHash", "resetExpires"].some((k) => k in body)) throw new BadRequestError("Not allowed.");
  if ("email" in body) throw new BadRequestError("Email can't be changed here.");
  return e.next();
}, "users");
