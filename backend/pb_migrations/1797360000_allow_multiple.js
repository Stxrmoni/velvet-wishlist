/// <reference path="../pb_data/types.d.ts" />
// items.allowMultiple: several people can each give this one, as many times as they like (e.g. money)
migrate((app) => {
  const items = app.findCollectionByNameOrId('items');
  if (!items.fields.getByName('allowMultiple')) items.fields.add(new Field({ name: 'allowMultiple', type: 'bool' }));
  app.save(items);
}, (app) => {
  const items = app.findCollectionByNameOrId('items');
  items.fields.removeByName('allowMultiple');
  app.save(items);
});
