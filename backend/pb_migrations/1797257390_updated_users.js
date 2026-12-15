/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update collection data
  unmarshal({
    "listRule": "@request.auth.id != \"\" && (id = @request.auth.id || (@collection.boards.members ~ @request.auth.id && @collection.boards.members ~ id))"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("_pb_users_auth_")

  // update collection data
  unmarshal({
    "listRule": "@request.auth.id != \"\" && (id = @request.auth.id || (@collection.boards:me.members.id ?= @request.auth.id && @collection.boards:them.members.id ?= id && @collection.boards:them.id = @collection.boards:me.id))"
  }, collection)

  return app.save(collection)
})
