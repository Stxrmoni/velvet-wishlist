/// <reference path="../pb_data/types.d.ts" />
// Secret Santa. The draw happens here and the pairs are written straight to
// santa_assignments, which only the giver can read. The response never
// contains the pairs, so even the person who starts a round can't see them.

routerAdd("POST", "/api/velvet/santa/draw", (e) => {
  const { loadBoardForManager, draw } = require(`${__hooks}/santa_lib.js`);
  const body = e.requestInfo().body || {};
  const board = loadBoardForManager(e, String(body.board || ""));
  const members = board.get("members") || [];

  const ids = Array.from(new Set(body.participants || [])).filter((id) => members.includes(id));
  if (ids.length < 3) throw new BadRequestError("You need at least 3 people for a draw.");
  const name = String(body.name || "").trim().slice(0, 80) || "Secret Santa";

  const base = new Set();
  (Array.isArray(body.exclusions) ? body.exclusions : []).forEach((p) => {
    if (Array.isArray(p) && p.length === 2) { base.add(p[0] + ">" + p[1]); base.add(p[1] + ">" + p[0]); }
  });

  // Last time's pairs (so people don't get the same person again).
  const previous = new Set();
  const oldRounds = $app.findRecordsByFilter("santa_rounds", "board = {:b}", "-created", 0, 0, { b: board.id });
  oldRounds.forEach((r) => {
    $app.findRecordsByFilter("santa_assignments", "round = {:r}", "", 0, 0, { r: r.id })
      .forEach((a) => previous.add(a.getString("giver") + ">" + a.getString("receiver")));
  });

  let banned = new Set(Array.from(base).concat(Array.from(previous)));
  let result = draw(ids, banned);
  let repeats = false;
  if (!result && previous.size) { result = draw(ids, base); repeats = true; }
  if (!result) throw new BadRequestError("There's no way to draw with those rules. Remove a 'don't match' pair and try again.");

  let roundId = "";
  $app.runInTransaction((tx) => {
    oldRounds.forEach((r) => tx.delete(tx.findRecordById("santa_rounds", r.id)));
    const round = new Record(tx.findCollectionByNameOrId("santa_rounds"));
    round.set("board", board.id);
    round.set("name", name);
    round.set("budget", String(body.budget || "").trim().slice(0, 40));
    round.set("date", String(body.date || "").trim().slice(0, 40));
    round.set("participants", ids);
    tx.save(round);
    roundId = round.id;
    const ac = tx.findCollectionByNameOrId("santa_assignments");
    ids.forEach((giver, i) => {
      const a = new Record(ac);
      a.set("round", round.id);
      a.set("board", board.id);
      a.set("giver", giver);
      a.set("receiver", result[i]);
      tx.save(a);
    });
  });
  return e.json(200, { id: roundId, repeats: repeats });
}, $apis.requireAuth("users"));

routerAdd("DELETE", "/api/velvet/santa/{id}", (e) => {
  const { loadBoardForManager } = require(`${__hooks}/santa_lib.js`);
  let round;
  try { round = $app.findRecordById("santa_rounds", e.request.pathValue("id")); } catch (_) { throw new NotFoundError("Not found."); }
  loadBoardForManager(e, round.getString("board"));
  $app.delete(round);
  return e.json(200, { ok: true });
}, $apis.requireAuth("users"));
