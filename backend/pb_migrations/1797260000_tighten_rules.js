/// <reference path="../pb_data/types.d.ts" />
// Tighten access rules: only board members see/edit their board, only
// managers change name/code/managers or delete it, people can only edit
// their own gifts (others may only update claims/comments/splits).
const AUTH = '@request.auth.id != ""';
const MEMBER_OF_ITEM_BOARD = `${AUTH} && board.members.id ?= @request.auth.id`;
const SHARED_FIELDS_ONLY = [
  'title', 'link', 'notes', 'board', 'recipient', 'isSecret',
  'currentPrice', 'originalPrice', 'imageUrl', 'isMostWanted', 'recipientProfile',
].map((f) => `@request.body.${f}:isset = false`).join(' && ');

const NEW = {
  users: {
    listRule: `${AUTH} && (id = @request.auth.id || (@collection.boards.members ?~ id && @collection.boards.members ?~ @request.auth.id))`,
    viewRule: `${AUTH} && (id = @request.auth.id || (@collection.boards.members ?~ id && @collection.boards.members ?~ @request.auth.id))`,
  },
  boards: {
    listRule: `${AUTH} && members.id ?= @request.auth.id`,
    viewRule: `${AUTH} && members.id ?= @request.auth.id`,
    createRule: `${AUTH} && @request.body.members:length = 1 && @request.body.members:each = @request.auth.id`,
    updateRule: `${AUTH} && members.id ?= @request.auth.id && (managers ~ @request.auth.id || (@request.body.name:isset = false && @request.body.code:isset = false && @request.body.managers:isset = false && @request.body.members:isset = false))`,
    deleteRule: `${AUTH} && managers ~ @request.auth.id`,
  },
  items: {
    createRule: `${MEMBER_OF_ITEM_BOARD} && (recipient = @request.auth.id && isSecret = false || recipient != @request.auth.id && isSecret = true)`,
    updateRule: `${MEMBER_OF_ITEM_BOARD} && ((recipient = @request.auth.id && isSecret = false && @request.body.claims:isset = false && @request.body.paidSplits:isset = false && @request.body.board:isset = false && @request.body.recipient:isset = false && @request.body.isSecret:isset = false) || (recipient != @request.auth.id && isSecret = true && @request.body.board:isset = false && @request.body.recipient:isset = false && @request.body.isSecret:isset = false) || (recipient != @request.auth.id && ${SHARED_FIELDS_ONLY}))`,
    deleteRule: `${MEMBER_OF_ITEM_BOARD} && (recipient = @request.auth.id && isSecret = false || recipient != @request.auth.id && isSecret = true)`,
  },
};
const RULE_KEYS = ['listRule', 'viewRule', 'createRule', 'updateRule', 'deleteRule'];

migrate((app) => {
  // Boards with no managers: make the first member the manager.
  for (const b of app.findAllRecords('boards')) {
    const managers = b.get('managers');
    if (!Array.isArray(managers) || managers.length === 0) {
      const first = b.get('members')[0];
      if (first) { b.set('managers', [first]); app.save(b); }
    }
  }
  for (const [name, rules] of Object.entries(NEW)) {
    const c = app.findCollectionByNameOrId(name);
    for (const [k, v] of Object.entries(rules)) c[k] = v;
    app.save(c);
  }
}, (app) => {
  // Down: restore the previous (open) rules.
  const OLD = {
    users: { listRule: AUTH, viewRule: AUTH },
    boards: { listRule: AUTH, viewRule: AUTH, createRule: AUTH, updateRule: AUTH, deleteRule: `${AUTH} && members.id ?= @request.auth.id` },
    items: { createRule: MEMBER_OF_ITEM_BOARD, updateRule: MEMBER_OF_ITEM_BOARD, deleteRule: MEMBER_OF_ITEM_BOARD },
  };
  for (const [name, rules] of Object.entries(OLD)) {
    const c = app.findCollectionByNameOrId(name);
    for (const [k, v] of Object.entries(rules)) c[k] = v;
    app.save(c);
  }
});
