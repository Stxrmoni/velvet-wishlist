/// <reference path="../pb_data/types.d.ts" />
// users.shirtSize / pantsSize / shoeSize: dedicated size fields on the profile
migrate((app) => {
  const users = app.findCollectionByNameOrId('users');
  for (const name of ['shirtSize', 'pantsSize', 'shoeSize']) {
    if (!users.fields.getByName(name)) users.fields.add(new Field({ name, type: 'text', max: 24 }));
  }
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId('users');
  for (const name of ['shirtSize', 'pantsSize', 'shoeSize']) users.fields.removeByName(name);
  app.save(users);
});
