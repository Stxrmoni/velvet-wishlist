/// <reference path="../pb_data/types.d.ts" />
// items.sortOrder: where the owner dragged a gift to in their list (0 = not placed)
migrate((app) => {
  const items = app.findCollectionByNameOrId('items');
  if (!items.fields.getByName('sortOrder')) items.fields.add(new Field({ name: 'sortOrder', type: 'number' }));
  app.save(items);
}, (app) => {
  const items = app.findCollectionByNameOrId('items');
  items.fields.removeByName('sortOrder');
  app.save(items);
});
