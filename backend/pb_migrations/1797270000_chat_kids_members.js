/// <reference path="../pb_data/types.d.ts" />
// - messages: per-person secret chat (hidden from the person it's about)
// - items.recipient optional so kid gifts (recipientProfile = kid id) work
// - item rules allow kid gifts; parent-only checks live in pb_hooks
const AUTH = '@request.auth.id != ""';
const M = `${AUTH} && board.members.id ?= @request.auth.id`;
const SHARED_ONLY = ['title','link','notes','board','recipient','isSecret','currentPrice','originalPrice','imageUrl','isMostWanted','recipientProfile']
  .map((f) => `@request.body.${f}:isset = false`).join(' && ');
const LOCKED = '@request.body.board:isset = false && @request.body.recipient:isset = false && @request.body.recipientProfile:isset = false && @request.body.isSecret:isset = false';
const ADULT_OWN = 'recipientProfile = "" && recipient = @request.auth.id && isSecret = false';
const SECRET_FOR_OTHER = 'recipient != @request.auth.id && isSecret = true';
const KID_PUBLIC = 'recipientProfile != "" && isSecret = false';

migrate((app) => {
  const items = app.findCollectionByNameOrId('items');
  items.fields.getByName('recipient').required = false;
  items.createRule = `${M} && (${ADULT_OWN} || ${SECRET_FOR_OTHER} || ${KID_PUBLIC})`;
  items.updateRule = `${M} && ((${ADULT_OWN} && @request.body.claims:isset = false && @request.body.paidSplits:isset = false && ${LOCKED}) || (${SECRET_FOR_OTHER} && ${LOCKED}) || (${KID_PUBLIC} && ${LOCKED}) || (recipient != @request.auth.id && ${SHARED_ONLY}))`;
  items.deleteRule = `${M} && (${ADULT_OWN} || ${SECRET_FOR_OTHER} || ${KID_PUBLIC})`;
  app.save(items);

  const boards = app.findCollectionByNameOrId('boards');
  const users = app.findCollectionByNameOrId('users');
  const messages = new Collection({
    type: 'base',
    name: 'messages',
    fields: [
      { name: 'board', type: 'relation', required: true, collectionId: boards.id, cascadeDelete: true, maxSelect: 1 },
      { name: 'about', type: 'text', required: true, max: 64 },
      { name: 'author', type: 'relation', required: true, collectionId: users.id, cascadeDelete: false, maxSelect: 1 },
      { name: 'text', type: 'text', required: true, max: 1000 },
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
    ],
    indexes: ['CREATE INDEX idx_messages_board_about ON messages (board, about)'],
    listRule: `${M} && about != @request.auth.id`,
    viewRule: `${M} && about != @request.auth.id`,
    createRule: `${M} && about != @request.auth.id && author = @request.auth.id`,
    updateRule: null,
    deleteRule: `${AUTH} && author = @request.auth.id`,
  });
  app.save(messages);
}, (app) => {
  app.delete(app.findCollectionByNameOrId('messages'));
  const items = app.findCollectionByNameOrId('items');
  items.fields.getByName('recipient').required = true;
  const OWN = 'recipient = @request.auth.id && isSecret = false';
  items.createRule = `${M} && (${OWN} || ${SECRET_FOR_OTHER})`;
  items.updateRule = `${M} && ((${OWN} && @request.body.claims:isset = false && @request.body.paidSplits:isset = false && @request.body.board:isset = false && @request.body.recipient:isset = false && @request.body.isSecret:isset = false) || (${SECRET_FOR_OTHER} && @request.body.board:isset = false && @request.body.recipient:isset = false && @request.body.isSecret:isset = false) || (recipient != @request.auth.id && ${SHARED_ONLY}))`;
  items.deleteRule = `${M} && (${OWN} || ${SECRET_FOR_OTHER})`;
  app.save(items);
});
