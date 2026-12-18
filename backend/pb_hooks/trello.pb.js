/// <reference path="../pb_data/types.d.ts" />
// Trello import: a manager uploads a Trello board export (parsed in the browser).
// Each list becomes a placeholder column (a kid-style profile flagged `imported`)
// holding its cards as gifts. Later a manager "assigns" a column to a real member,
// which moves the gifts onto that person's own list.
// NOTE: handlers run in isolated VMs, so nothing at top level is visible inside them.

routerAdd("POST", "/api/velvet/import-lists", (e) => {
  if (!e.auth) throw new UnauthorizedError("Sign in first.");
  const data = e.requestInfo().body || {};
  const board = $app.findRecordById("boards", String(data.board || ""));
  let managers = [];
  try { managers = JSON.parse(toString(board.get("managers"))) || []; } catch (_) {}
  if (!managers.includes(e.auth.id)) throw new ForbiddenError("Only managers can import lists.");

  const lists = Array.isArray(data.lists) ? data.lists : [];
  if (!lists.length) throw new BadRequestError("No lists to import.");
  if (lists.length > 60) throw new BadRequestError("Too many lists (60 at most).");
  let total = 0;
  for (const l of lists) total += Array.isArray(l.cards) ? l.cards.length : 0;
  if (total > 600) throw new BadRequestError("Too many cards (600 at most).");

  const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
  let kids = [];
  try { kids = JSON.parse(toString(board.get("kidProfiles"))) || []; } catch (_) {}
  if (kids.length + lists.length > 150) throw new BadRequestError("This board has too many columns.");

  const itemsCol = $app.findCollectionByNameOrId("items");
  let made = 0, cards = 0;
  $app.runInTransaction((txApp) => {
    for (const l of lists) {
      const name = clip(l.name, 60);
      if (!name) continue;
      const id = "kid_" + Date.now() + "_" + $security.randomStringWithAlphabet(5, "abcdefghijkmnpqrstuvwxyz23456789");
      kids.push({ id: id, name: name, birthday: "", imported: true, managerIds: [e.auth.id] });
      made++;
      for (const c of (Array.isArray(l.cards) ? l.cards : [])) {
        const title = clip(c.title, 200);
        if (!title) continue;
        const rec = new Record(itemsCol);
        rec.set("board", board.id);
        rec.set("recipient", "");
        rec.set("recipientProfile", id);
        rec.set("title", title);
        rec.set("notes", clip(c.notes, 1000));
        const link = clip(c.link, 500);
        rec.set("link", /^https?:\/\/[^\s]+$/i.test(link) ? link : "");
        rec.set("isSecret", false);
        rec.set("claims", []);
        txApp.save(rec);
        cards++;
      }
    }
    board.set("kidProfiles", kids);
    txApp.save(board);
  });
  return e.json(200, { lists: made, cards: cards });
}, $apis.requireAuth());

routerAdd("POST", "/api/velvet/assign-list", (e) => {
  if (!e.auth) throw new UnauthorizedError("Sign in first.");
  const data = e.requestInfo().body || {};
  const board = $app.findRecordById("boards", String(data.board || ""));
  let managers = [], kids = [];
  try { managers = JSON.parse(toString(board.get("managers"))) || []; } catch (_) {}
  try { kids = JSON.parse(toString(board.get("kidProfiles"))) || []; } catch (_) {}
  if (!managers.includes(e.auth.id)) throw new ForbiddenError("Only managers can assign lists.");
  const listId = String(data.list || "");
  const memberId = String(data.member || "");
  const kid = kids.find((k) => k.id === listId);
  if (!kid || !kid.imported) throw new NotFoundError("That list isn't an imported list.");
  const members = board.get("members") || [];
  // the target is a board member, or a real (non-imported) child on this board
  const targetKid = kids.find((k) => k.id === memberId && !k.imported && k.id !== listId);
  if (!targetKid && !members.includes(memberId)) throw new NotFoundError("That person isn't on this board.");

  let moved = 0;
  $app.runInTransaction((txApp) => {
    const items = txApp.findRecordsByFilter("items", "board = {:b} && recipientProfile = {:k}", "", 0, 0, { b: board.id, k: listId });
    for (const it of items) {
      it.set("recipient", targetKid ? "" : memberId);
      it.set("recipientProfile", targetKid ? targetKid.id : "");
      txApp.save(it);
      moved++;
    }
    board.set("kidProfiles", kids.filter((k) => k.id !== listId));
    txApp.save(board);
  });
  return e.json(200, { moved: moved });
}, $apis.requireAuth());
