/// <reference path="../pb_data/types.d.ts" />
// Account recovery without email.
// users.recoveryHash: sha256 of the person's recovery code (one valid code at a time).
// users.resetHash / resetExpires: sha256 of a one-day reset code a board manager made for them.
// All hidden: never sent to any client, and a hook stops clients from writing them.
migrate((app) => {
  const u = app.findCollectionByNameOrId('users');
  u.fields.add(new Field({ name: 'recoveryHash', type: 'text', max: 64, hidden: true }));
  u.fields.add(new Field({ name: 'resetHash', type: 'text', max: 64, hidden: true }));
  u.fields.add(new Field({ name: 'resetExpires', type: 'text', max: 40, hidden: true }));
  app.save(u);
}, (app) => {
  const u = app.findCollectionByNameOrId('users');
  u.fields.removeByName('recoveryHash');
  u.fields.removeByName('resetHash');
  u.fields.removeByName('resetExpires');
  app.save(u);
});
