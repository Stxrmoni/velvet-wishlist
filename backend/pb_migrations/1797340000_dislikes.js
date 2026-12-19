/// <reference path="../pb_data/types.d.ts" />
// users.dislikes: things to avoid, kept apart from likes
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  if (!users.fields.getByName('dislikes')) users.fields.add(new Field({ name: 'dislikes', type: 'text', max: 600 }));
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId('users');
  users.fields.removeByName('dislikes');
  app.save(users);
});
