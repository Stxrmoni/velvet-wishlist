/// <reference path="../pb_data/types.d.ts" />
// items.priceNote / priceCheckedAt: written by the price bot so the app can say when a shop's
// price couldn't be checked (blocked, no price on the page, ...).
migrate((app) => {
  const items = app.findCollectionByNameOrId('items');
  items.fields.add(new Field({ name: 'priceNote', type: 'text', max: 40 }));
  items.fields.add(new Field({ name: 'priceCheckedAt', type: 'text', max: 30 }));
  app.save(items);
}, (app) => {
  const items = app.findCollectionByNameOrId('items');
  items.fields.removeByName('priceNote');
  items.fields.removeByName('priceCheckedAt');
  app.save(items);
});
