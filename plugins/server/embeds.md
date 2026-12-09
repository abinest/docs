# Embeds

An embed is an interactive card, such as a poll, that a member places inside their own message. The host stores only a link to it. The state of the card stays in your plugin.

These APIs need `engines.sdk` `^0.2.0`.

## Creating an embed

```ts
const { id } = await app.embeds.create({ roomId, kind: "poll", ref: "p_81" });
```

| Field    | Rule                                                                                 |
| -------- | ------------------------------------------------------------------------------------ |
| `roomId` | An existing chat or group room that is not archived. One embed belongs to one room.  |
| `kind`   | Lowercase letters, digits and hyphens, starting with a letter, 1 to 32 characters.   |
| `ref`    | Your own id for the card, 1 to 128 characters from `A-Z`, `a-z`, `0-9`, `_` and `-`. |

The call resolves with the host's embed `id`. It rejects, and stores nothing, when the room is missing, private, announcement, a plugin room or archived, when `kind` or `ref` breaks the rules, or when your plugin already has an embed with the same `kind` and `ref`. Two plugins can use the same `kind` and `ref`.

The host keeps only `pluginId`, `kind`, `ref` and the room. It has no data column, and it keeps the row when your plugin is uninstalled.

## Placing the card in a message

A member puts the card in their text as the inline token `<plugin:{embedId}>`. In the panel, your composer action hands the id to `insert`, and the host adds a chip to the member's draft. See [Composer actions](/plugins/panel/composer-actions). Nothing is sent until the member sends the message.

When a message is created or edited, a plugin token must point at an embed that exists in that same room. Otherwise the write fails with `422` and `EMBED_INVALID` and nothing is saved. Typing `<plugin:id>` by hand does not make a card: typed token text is escaped, and only the composer action inserts one.

Messages come back with an `embeds` list of `{ id, pluginId, kind, ref }` for every card they hold, so a client can draw each one.

## Publishing live data

```ts
await app.embeds.publish("poll", "p_81", { voterCount: 3 });
```

Everyone who has the embed's room open receives the new `data` and the panel passes it to your renderer. See [Embed renderers](/plugins/panel/embeds).

| Rule                                                                                                   |
| ------------------------------------------------------------------------------------------------------ |
| `data` is a JSON object of at most 4096 bytes once serialized.                                         |
| The call rejects when your plugin has no embed with that `kind` and `ref`.                             |
| The host does not store `data`. A viewer who opens the room later gets `null` until you publish again. |
| Publishing does not change any message and does not touch unread counts.                               |

::: warning
`data` reaches every member who has the room open. Do not put anything in it that a member should not see, such as hidden counts or who voted for what.
:::

## Embed routes

Give a route `scope: "embed"` to have the host resolve the embed and check that the caller can see its room. See [Scoped routes](/plugins/server/routes#scoped-routes).

Someone who has left a group can still call your `GET` embed routes for cards in their history, but no other method. Keep reads and writes on separate methods. See [Former group members](/plugins/server/routes#former-group-members). They do not receive published `data`.
