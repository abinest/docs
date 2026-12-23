# Host reads

A plugin can look up users, projects, rooms and the people in them through the host. Use these lookups to turn stored user ids into names, to offer a person picker, or to list who belongs to a room. All of them only read: nothing is changed and no event is sent.

These APIs need abinest `0.2.0` or newer.

```ts
const [author] = await app.users.get([card.authorId]);
const room = await app.rooms.get(roomId);
const { data, nextCursor, hasMore } = await app.rooms.participants(roomId);
```

The lookups run on the server. To show a result in the panel, return it from one of your own [routes](/plugins/server/routes).

## The lookups

| Call                                 | Resolves with                                      |
| ------------------------------------ | -------------------------------------------------- |
| `app.users.get(ids)`                 | A list of [users](#user).                          |
| `app.users.search(query)`            | A list of [users](#user).                          |
| `app.projects.get(projectId)`        | A [project](#project), or `null`.                  |
| `app.projects.members(projectId, page?)` | A [page](#pages) of [members](#member).        |
| `app.rooms.get(roomId)`              | A [room](#room), or `null`.                        |
| `app.rooms.participants(roomId, page?)` | A [page](#pages) of [users](#user).             |

An argument that breaks a rule below makes the call reject. So does an empty or non-string id.

## What a plugin can see

The lookups read as your plugin, not as the signed-in user. They give the same result in `start`, in a route or command handler and in a background task. Your plugin can read every user, including email addresses, and every project and its members, whether or not the caller of your route belongs to it.

Two kinds of room are out of reach:

- private rooms,
- plugin rooms whose plugin is disabled or uninstalled.

For these, `rooms.get` resolves with `null` and `rooms.participants` rejects with `ROOM_NOT_FOUND`, the same as for a room that does not exist. Your plugin cannot tell the cases apart.

::: warning
The host does not check what you return to a caller. Take ids from [`req.room`](/plugins/server/routes#scoped-routes), which the host has already checked, or from your own data. If you pass an id from the query or body straight into a lookup, check that the caller may see the result first.
:::

## Users

### `users.get(ids)`

Takes 1 to 100 user ids. The result follows the order of `ids` and holds each user once. Ids that match no user are left out, so the list can be shorter than what you asked for. Match results by `id`, not by position.

### `users.search(query)`

Takes a string of 2 to 120 characters after trimming. If it equals a user id, the result holds only that user. Otherwise it holds up to 20 users whose name or email contains the query, ignoring case, sorted by name. Users without a name come last. Plugin personas are included.

## Projects

`projects.get(projectId)` resolves with `null` for an unknown project. `projects.members(projectId, page?)` lists the project's members in the order they joined, and rejects with `PROJECT_NOT_FOUND` for an unknown project.

## Rooms

`rooms.get(roomId)` resolves with the room. Archived rooms are returned with `archived: true`.

`rooms.participants(roomId, page?)` lists the people who can see the room now:

| Room kind                       | Result                                                                  |
| ------------------------------- | ----------------------------------------------------------------------- |
| Group                           | The participants who have not left, in the order they joined.           |
| Chat, announcement, plugin      | The members of the room's project, in the same order as `projects.members`. Items have no `role`. |

## Result shapes

### User

| Field             | Type             | Meaning                              |
| ----------------- | ---------------- | ------------------------------------ |
| `id`              | `string`         |                                      |
| `email`           | `string`         |                                      |
| `name`            | `string \| null` |                                      |
| `avatarUpdatedAt` | `string \| null` | ISO 8601 time of the last avatar change, `null` without an avatar. |
| `bot`             | `boolean`        | `true` for a plugin persona.         |

### Member

A [user](#user) with a `role` of `"ADMIN"` or `"MEMBER"`: the person's role in that project.

### Project

| Field         | Type             |
| ------------- | ---------------- |
| `id`          | `string`         |
| `name`        | `string`         |
| `slug`        | `string`         |
| `description` | `string \| null` |

### Room

| Field       | Type                          | Meaning                                              |
| ----------- | ----------------------------- | ---------------------------------------------------- |
| `id`        | `string`                      |                                                      |
| `kind`      | room kind                     | `CHAT`, `ANNOUNCEMENT`, `GROUP` or `PLUGIN`.         |
| `name`      | `string \| null`              | `null` for an unnamed group.                         |
| `archived`  | `boolean`                     |                                                      |
| `projectId` | `string \| null`              | `null` for a room that belongs to no project, such as a group. |
| `plugin`    | `{ id, type } \| null`        | Set for a plugin room. It may belong to another plugin. |

The result types are exported from `@abinest/plugin-sdk-server` as `PluginUser`, `PluginMember`, `PluginProject`, `PluginRoom`, `PluginUserPage` and `PluginMemberPage`.

## Pages

`projects.members` and `rooms.participants` return one page at a time.

| Input    | Rule                                          |
| -------- | --------------------------------------------- |
| `limit`  | An integer from 1 to 100. Defaults to 50.     |
| `cursor` | The `nextCursor` of the previous page. Leave it out for the first page. |

Each call resolves with `{ data, nextCursor, hasMore }`. When `hasMore` is `false`, `nextCursor` is `null`. Treat the cursor as an opaque string: it is not a user id.

```ts
const everyone = [];
let cursor: string | undefined;
do {
  const page = await app.projects.members(projectId, { cursor, limit: 100 });
  everyone.push(...page.data);
  cursor = page.nextCursor ?? undefined;
} while (cursor);
```

A list that changes between two calls can make pages incomplete:

- If the project member the cursor points at is removed, the next page is empty.
- If the group participant the cursor points at leaves, the next page skips one person.

When you need an exact list, read it again from the first page.
