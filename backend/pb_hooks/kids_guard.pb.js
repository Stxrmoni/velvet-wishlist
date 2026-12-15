/// <reference path="../pb_data/types.d.ts" />
// Server-side checks that rules can't express:
// - only board managers or a kid's parents can edit/remove that kid,
//   and new kids must list the person adding them as a parent
// - only managers or a kid's parents can add/edit/delete a kid's own
//   (non-secret) gifts; anyone on the board can still claim them

onRecordUpdateRequest((e) => {
  if (e.hasSuperuserAuth() || !e.auth) return e.next();
  const parse = (rec) => { try { return JSON.parse(toString(rec.get("kidProfiles"))) || []; } catch (_) { return []; } };
  const isMgr = (rec) => { try { return (JSON.parse(toString(rec.get("managers"))) || []).includes(e.auth.id); } catch (_) { return false; } };
  const before = parse(e.record.original());
  const after = parse(e.record);
  if (isMgr(e.record.original())) return e.next();
  const uid = e.auth.id;
  const byId = (list) => Object.fromEntries(list.map((k) => [k.id, k]));
  const b = byId(before), a = byId(after);
  for (const id of Object.keys(b)) {
    const changed = !a[id] || JSON.stringify(a[id]) !== JSON.stringify(b[id]);
    if (changed && !(b[id].managerIds || []).includes(uid)) {
      throw new ForbiddenError(`Only ${b[id].name}'s parents or a board manager can change them.`);
    }
  }
  for (const id of Object.keys(a)) {
    if (!b[id] && !(a[id].managerIds || []).includes(uid)) {
      throw new ForbiddenError("You must be one of the parents of a child you add.");
    }
  }
  return e.next();
}, "boards");

onRecordCreateRequest((e) => {
  if (e.auth && !e.hasSuperuserAuth()) {
    const kidId = e.record.getString("recipientProfile");
    if (kidId) {
      // kid gifts never belong to a user account
      e.record.set("recipient", "");
      const board = $app.findRecordById("boards", e.record.getString("board"));
      let kids = [];
      try { kids = JSON.parse(toString(board.get("kidProfiles"))) || []; } catch (_) {}
      if (!kids.some((k) => k.id === kidId)) throw new BadRequestError("That child isn't on this board.");
      // public (non-secret) kid gifts need a parent or manager; also block claims on create
      if (!e.record.getBool("isSecret")) {
        const own = require(`${__hooks}/kids_guard_lib.js`);
        own.assertKidParent(e, board, kidId);
        e.record.set("claims", []);
      }
    } else if (!e.record.getString("recipient")) {
      throw new BadRequestError("A gift needs someone to be for.");
    }
  }
  return e.next();
}, "items");

onRecordUpdateRequest((e) => {
  if (e.auth && !e.hasSuperuserAuth()) {
    const lib = require(`${__hooks}/kids_guard_lib.js`);
    const orig = e.record.original();
    const kidId = orig.getString("recipientProfile");
    if (lib.contentChanged(e.record) && !orig.getBool("isSecret")) {
      if (kidId) {
        const board = $app.findRecordById("boards", orig.getString("board"));
        lib.assertKidParent(e, board, kidId);
      } else if (orig.getString("recipient") !== e.auth.id) {
        throw new ForbiddenError("Only the person this gift is for can change it.");
      }
    }
  }
  return e.next();
}, "items");

onRecordDeleteRequest((e) => {
  if (e.auth && !e.hasSuperuserAuth()) {
    const kidId = e.record.getString("recipientProfile");
    if (kidId && !e.record.getBool("isSecret")) {
      const board = $app.findRecordById("boards", e.record.getString("board"));
      require(`${__hooks}/kids_guard_lib.js`).assertKidParent(e, board, kidId);
    }
  }
  return e.next();
}, "items");
