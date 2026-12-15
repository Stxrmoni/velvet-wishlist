/// <reference path="../pb_data/types.d.ts" />
// items.givenYear: set when a gift has been handed over (gift history).
// Only people other than the gift's owner can set it (owners can't mark their own gifts).
migrate((app) => {
  const items = app.findCollectionByNameOrId('items');
  items.fields.add(new Field({ name: 'givenYear', type: 'number', min: 2000, max: 2200, onlyInt: true }));
  items.updateRule = items.updateRule.replace(
    '@request.body.paidSplits:isset = false && ',
    '@request.body.paidSplits:isset = false && @request.body.givenYear:isset = false && '
  );
  app.save(items);
}, (app) => {
  const items = app.findCollectionByNameOrId('items');
  items.updateRule = items.updateRule.replace('@request.body.givenYear:isset = false && ', '');
  items.fields.removeByName('givenYear');
  app.save(items);
});
