/// <reference path="../pb_data/types.d.ts" />
// - items.photo: a photo uploaded from the phone (alongside imageUrl)
// - users.sizes / users.likes: short profile notes, visible to board-mates
// - santa_rounds / santa_assignments: Secret Santa (assignments are only
//   readable by the giver; the draw runs in pb_hooks/santa.pb.js)
const AUTH = '@request.auth.id != ""';
const M = `${AUTH} && board.members.id ?= @request.auth.id`;
const SHARED_FIELDS = ['title','link','notes','board','recipient','isSecret','currentPrice','originalPrice','imageUrl','isMostWanted','recipientProfile'];
const sharedOnly = (extra) => SHARED_FIELDS.concat(extra).map((f) => `@request.body.${f}:isset = false`).join(' && ');
const LOCKED = '@request.body.board:isset = false && @request.body.recipient:isset = false && @request.body.recipientProfile:isset = false && @request.body.isSecret:isset = false';
const ADULT_OWN = 'recipientProfile = "" && recipient = @request.auth.id && isSecret = false';
const SECRET_FOR_OTHER = 'recipient != @request.auth.id && isSecret = true';
const KID_PUBLIC = 'recipientProfile != "" && isSecret = false';
const updateRule = (extra) => `${M} && ((${ADULT_OWN} && @request.body.claims:isset = false && @request.body.paidSplits:isset = false && ${LOCKED}) || (${SECRET_FOR_OTHER} && ${LOCKED}) || (${KID_PUBLIC} && ${LOCKED}) || (recipient != @request.auth.id && ${sharedOnly(extra)}))`;

migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.add(new Field({ name: 'sizes', type: 'text', max: 400 }));
  users.fields.add(new Field({ name: 'likes', type: 'text', max: 600 }));
  app.save(users);

  const items = app.findCollectionByNameOrId('items');
  items.fields.add(new Field({
    name: 'photo', type: 'file', maxSelect: 1, maxSize: 6 * 1024 * 1024,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    thumbs: ['200x200', '640x0'],
  }));
  items.updateRule = updateRule(['photo']);
  app.save(items);

  const boards = app.findCollectionByNameOrId('boards');
  const rounds = new Collection({
    type: 'base',
    name: 'santa_rounds',
    fields: [
      { name: 'board', type: 'relation', required: true, collectionId: boards.id, cascadeDelete: true, maxSelect: 1 },
      { name: 'name', type: 'text', required: true, max: 80 },
      { name: 'budget', type: 'text', max: 40 },
      { name: 'date', type: 'text', max: 40 },
      { name: 'participants', type: 'relation', collectionId: users.id, cascadeDelete: false, maxSelect: 50 },
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
    ],
    listRule: `${AUTH} && board.members.id ?= @request.auth.id`,
    viewRule: `${AUTH} && board.members.id ?= @request.auth.id`,
    createRule: null, updateRule: null, deleteRule: null,
  });
  app.save(rounds);

  const assignments = new Collection({
    type: 'base',
    name: 'santa_assignments',
    fields: [
      { name: 'round', type: 'relation', required: true, collectionId: rounds.id, cascadeDelete: true, maxSelect: 1 },
      { name: 'board', type: 'relation', required: true, collectionId: boards.id, cascadeDelete: true, maxSelect: 1 },
      { name: 'giver', type: 'relation', required: true, collectionId: users.id, cascadeDelete: true, maxSelect: 1 },
      { name: 'receiver', type: 'relation', required: true, collectionId: users.id, cascadeDelete: true, maxSelect: 1 },
    ],
    indexes: ['CREATE UNIQUE INDEX idx_santa_round_giver ON santa_assignments (round, giver)'],
    // Only the giver can read their own match. Nobody can write from the app.
    listRule: `${AUTH} && giver = @request.auth.id`,
    viewRule: `${AUTH} && giver = @request.auth.id`,
    createRule: null, updateRule: null, deleteRule: null,
  });
  app.save(assignments);
}, (app) => {
  app.delete(app.findCollectionByNameOrId('santa_assignments'));
  app.delete(app.findCollectionByNameOrId('santa_rounds'));
  const items = app.findCollectionByNameOrId('items');
  items.updateRule = updateRule([]);
  items.fields.removeByName('photo');
  app.save(items);
  const users = app.findCollectionByNameOrId('users');
  users.fields.removeByName('sizes');
  users.fields.removeByName('likes');
  app.save(users);
});
