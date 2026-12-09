# Realtime events

A plugin can push a live event to everyone who has one of its own plugin rooms open, so a board or a dashboard updates without a reload. The host does not store the event. The state of the room stays in your plugin.

These APIs need `engines.sdk` `^0.2.0`.

A plugin room is a room of kind `PLUGIN`. Your plugin declares its type with [`app.rooms.registerType`](/plugins/server/define-plugin#room-types) during `start`, and draws its body in the panel with a [room renderer](/plugins/panel/rooms).

## Publishing an event

```ts
await app.realtime.publish({
  roomId,
  event: "card.moved",
  data: { cardId: "c1", column: "done" },
});
```

| Field    | Rule                                                                                                       |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| `roomId` | An existing plugin room that belongs to your plugin.                                                       |
| `event`  | Lowercase segments separated by single dots, such as `card.moved`. A segment starts with a lowercase letter and holds lowercase letters, digits and hyphens. 1 to 64 characters in all. |
| `data`   | A JSON object of at most 4096 bytes once serialized.                                                       |

The call rejects, and nothing is sent, when the room does not exist, is not a plugin room, or belongs to another plugin, and when `event` or `data` break the rules. Your plugin cannot publish to chat, group, private or announcement rooms, or to the plugin rooms of another plugin.

## What happens to the event

| Rule                                                                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------- |
| Everyone who has the room open and can see it receives the event, once. People who are not in the room receive nothing.      |
| The host does not store `data` and does not replay it. Someone who opens the room later, or whose connection was down, misses earlier events. |
| The call resolves when the host has handed the event over for delivery. It does not tell you who received it.                |
| Publishing changes nothing else: no room, no unread count and no notification.                                              |
| An archived room still receives events.                                                                                      |

::: warning
`data` reaches every member who has the room open. Do not put anything in it that a member should not see, such as another member's private notes.
:::

## Keep the state in your plugin

Treat an event as a hint that something changed, not as the only copy of it. Store the real state yourself and let the panel load it through a [room-scoped route](/plugins/server/routes#scoped-routes). The panel applies each event as it arrives and loads the state again after a reconnect. See [Realtime events](/plugins/panel/realtime) in the panel guide.

## Embeds are separate

`app.realtime.publish` sends to a plugin room. To update a card that sits in a chat or group message, use [`app.embeds.publish`](/plugins/server/embeds#publishing-live-data).
