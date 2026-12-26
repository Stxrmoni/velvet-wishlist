// Shared helper for kids_guard.pb.js (not a hook file itself).
// Fields that make up a gift's content (as opposed to claims/comments/splits).
const CONTENT_FIELDS = ["title", "link", "notes", "currentPrice", "originalPrice", "imageUrl", "photo", "isMostWanted", "recipientProfile", "sortOrder", "allowMultiple"];

module.exports = {
  contentChanged(rec) {
    const o = rec.original();
    return CONTENT_FIELDS.some((k) => String(rec.get(k) == null ? "" : rec.get(k)) !== String(o.get(k) == null ? "" : o.get(k)));
  },
  assertKidParent(e, board, kidId) {
    let kids = [], managers = [];
    try { kids = JSON.parse(toString(board.get("kidProfiles"))) || []; } catch (_) {}
    try { managers = JSON.parse(toString(board.get("managers"))) || []; } catch (_) {}
    const kid = kids.find((k) => k.id === kidId);
    if (!kid) throw new BadRequestError("That child isn't on this board.");
    if (!managers.includes(e.auth.id) && !(kid.managerIds || []).includes(e.auth.id)) {
      throw new ForbiddenError(`Only ${kid.name}'s parents can change their list.`);
    }
  },
};
