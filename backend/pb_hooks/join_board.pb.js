/// <reference path="../pb_data/types.d.ts" />
// Join a board by invite code. Boards are no longer listable by
// non-members, so joining goes through this server-side route.
routerAdd("POST", "/api/velvet/join", (e) => {
  const code = String(e.requestInfo().body.code || "").trim().toUpperCase();
  if (!code) throw new BadRequestError("Enter a board invite code.");
  let board;
  try {
    board = $app.findFirstRecordByData("boards", "code", code);
  } catch (_) {
    throw new NotFoundError(`No board found with code "${code}".`);
  }
  const uid = e.auth.id;
  if (!board.get("members").includes(uid)) {
    board.set("members+", uid);
    $app.save(board);
  }
  return e.json(200, { id: board.id });
}, $apis.requireAuth("users"));
