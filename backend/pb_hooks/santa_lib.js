// Shared helpers for santa.pb.js (route handlers run in isolated scopes, so
// anything they share has to be require()d rather than defined at file level).
function managersOf(board) {
  try { return JSON.parse(toString(board.get("managers"))) || []; } catch (_) { return []; }
}

function loadBoardForManager(e, boardId) {
  let board;
  try { board = $app.findRecordById("boards", boardId); } catch (_) { throw new NotFoundError("Board not found."); }
  const members = board.get("members") || [];
  if (!members.includes(e.auth.id)) throw new ForbiddenError("You're not on this board.");
  if (!managersOf(board).includes(e.auth.id)) throw new ForbiddenError("Only a board manager can do that.");
  return board;
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// Random permutation where nobody draws themselves or a banned pair.
function draw(ids, banned) {
  for (let n = 0; n < 2000; n++) {
    const r = shuffle(ids.slice());
    let ok = true;
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] === r[i] || banned.has(ids[i] + ">" + r[i])) { ok = false; break; }
    }
    if (ok) return r;
  }
  return null;
}

module.exports = { managersOf, loadBoardForManager, shuffle, draw };
