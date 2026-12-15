/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3304927325")

  // add field
  collection.fields.addAt(4, new Field({
    "help": "",
    "hidden": false,
    "id": "json594241421",
    "maxSize": 0,
    "name": "kidProfiles",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "json"
  }))

  // add field
  collection.fields.addAt(5, new Field({
    "help": "",
    "hidden": false,
    "id": "json2840190982",
    "maxSize": 0,
    "name": "managers",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "json"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3304927325")

  // remove field
  collection.fields.removeById("json594241421")

  // remove field
  collection.fields.removeById("json2840190982")

  return app.save(collection)
})
