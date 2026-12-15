/// <reference path="../pb_data/types.d.ts" />
// messages.item: id of a gift this message is about; messages.replyTo: id of the message it answers.
// Plain text ids (no relation) so deleting a gift or message never cascades into the chat.
// A message may now be just a gift with no words.
migrate((app) => {
  const m = app.findCollectionByNameOrId('messages');
  m.fields.add(new Field({ name: 'item', type: 'text', max: 64 }));
  m.fields.add(new Field({ name: 'replyTo', type: 'text', max: 64 }));
  m.fields.getByName('text').required = false;
  app.save(m);
}, (app) => {
  const m = app.findCollectionByNameOrId('messages');
  m.fields.removeByName('item');
  m.fields.removeByName('replyTo');
  m.fields.getByName('text').required = true;
  app.save(m);
});
