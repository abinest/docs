# Realtime events

A plugin can push live events to the people who are looking at something, so a board, a game table or a poll card updates without a reload. It does this through **channels**: your plugin declares a channel, decides who may subscribe to it and publishes to it. The host does not store events. The state stays in your plugin.

These APIs need abinest `0.2.0` or newer.

## Registering a channel

Register channels while `start` runs.

```ts
// Cards in chat and group rooms: anyone who can see the room.
app.realtime.registerChannel({ name: "cards", scope: "room", roomKinds: ["CHAT", "GROUP"] });

// A planning session: only the people your plugin invited.
app.realtime.registerChannel({
  name: "session",
  authorize: ({ user, key }) => isInvited(key, user.userId),
});
```

| Field       | Rule                                                                                                  |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `name`      | Lowercase letters, digits and `-`, starting with a letter, at most 32 characters. Unique within your plugin. Two plugins can use the same name. |
| `scope`     | Optional. `"room"` ties each instance of the channel to a room.                                       |
| `roomKinds` | Optional, and only with `scope`. A non-empty list of distinct room kinds the channel accepts.         |
| `authorize` | Decides who may subscribe. Required without `scope`, optional with it.                                |

A registration that breaks these rules fails `start`.

## Targets

One channel has many instances. A target names one of them.

| Channel           | `roomId`     | `key`    |
| ----------------- | ------------ | -------- |
| With `scope: "room"` | Required     | Optional |
| Without `scope`   | Not allowed  | Required |

`key` is your own id, such as a session id: 1 to 128 characters from `A-Z`, `a-z`, `0-9`, `_` and `-`. Every combination of channel, `roomId` and `key` is separate. A subscriber of session `s1` receives nothing published to session `s2`.

## Who may subscribe

A panel component of your plugin asks to subscribe. The host checks the request first, and your `authorize` can only narrow the result.

The host refuses when:

- nobody is signed in on the connection, or the target breaks the rules above,
- your plugin is not running or has not registered the channel,
- the channel has `scope: "room"` and the user cannot see the room, the room's kind is not in `roomKinds`, or the room is a plugin room of another plugin. Someone who has left a group cannot see it.

Then it calls `authorize`, if the channel has one:

| Argument | Type                    | Meaning                                                    |
| -------- | ----------------------- | ---------------------------------------------------------- |
| `user`   | `AuthUser`              | `userId`, `email` and `role` of the caller.                |
| `room`   | `PluginReqRoom \| null` | The room, for a `scope: "room"` channel. Otherwise `null`. |
| `key`    | `string \| null`        | The `key` of the target.                                   |

Only `true` grants the subscription. Any other result, a thrown error, a rejected promise or no answer within `PLUGIN_INVOKE_TIMEOUT_MS` (10 seconds by default) denies it.

`authorize` runs once for each subscription, including the new one after a reconnect. A later change in your data does not affect a subscription that is already open: [kick](#ending-subscriptions) the user or close the channel.

## Publishing an event

```ts
await app.realtime.publish({
  channel: "session",
  key: sessionId,
  event: "vote.cast",
  data: { voterCount: 3 },
});
```

| Field     | Rule                                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| `channel` | A channel your plugin registered.                                                                          |
| `roomId`, `key` | The [target](#targets).                                                                              |
| `event`   | Lowercase segments separated by single dots, such as `card.moved`. A segment starts with a lowercase letter and holds lowercase letters, digits and hyphens. 1 to 64 characters in all. |
| `data`    | A JSON object of at most 65536 bytes once serialized.                                                      |

The call rejects, and nothing is sent, when the channel is not registered or the target, `event` or `data` break the rules. `publish`, `kick` and `close` work once `start` has returned. Calling them during `start` rejects.

## What happens to the event

| Rule                                                                                                          |
| ------------------------------------------------------------------------------------------------------------- |
| Every connection subscribed to that instance receives the event once. Nobody else does.                       |
| The host does not store `data` and does not replay it. A later subscriber, or one whose connection was down, misses earlier events. |
| The call resolves when the host has handed the event over for delivery, also when nobody is subscribed. It does not tell you who received it. |
| Publishing changes nothing else: no message, no unread count and no notification.                             |

::: warning
`data` reaches every subscriber of the instance. Do not put anything in it that one of them should not see, such as hidden votes or another member's private notes.
:::

## Sending to one user

There is no `userId` on `publish`. Use the user's id as the `key`, and let `authorize` admit only that user:

```ts
app.realtime.registerChannel({
  name: "inbox",
  authorize: ({ user, key }) => key === user.userId,
});

await app.realtime.publish({ channel: "inbox", key: userId, event: "card.dealt", data: { card } });
```

The panel subscribes with its own user id:

```ts
const { realtime, me } = usePluginContext();
const user = me();
if (user) {
  realtime.channel("inbox", { key: user.id }).on("card.dealt", (data) => addCard(data));
}
```

The same works inside a room: give a `scope: "room"` channel both `roomId` and the user id as `key`.

::: warning
On a `scope: "room"` channel `authorize` is optional. Without the `key === user.userId` check, any member of the room can subscribe to another user's `key` and read what you send there.
:::

Only a user who has such a subscription open receives the event.

## Ending subscriptions

```ts
await app.realtime.kick({ channel: "session", key: sessionId, userId });
await app.realtime.close({ channel: "session", key: sessionId });
```

| Call    | Effect                                                              | Status in the panel |
| ------- | ------------------------------------------------------------------- | ------------------- |
| `kick`  | Unsubscribes every connection of one user from that instance.       | `kicked`            |
| `close` | Unsubscribes everyone from that instance.                           | `closed`            |

Neither one blocks a later subscription: it is checked like any other. Make `authorize` refuse the user in your own data first, then kick. Both calls reject for an unregistered channel or an invalid target. Kicking a user who is not subscribed succeeds.

The host also ends subscriptions on its own:

- A user who is removed from a group is unsubscribed from every `scope: "room"` channel of that room (`revoked`).
- When your plugin is disabled, reloaded or crashes, all of its subscriptions end (`unavailable`). The panel does not restore them by itself.

Removing someone from a project does not end subscriptions that are already open. They are checked again at the next reconnect. Kick the user if your plugin has to stop sooner.

## Keep the state in your plugin

Treat an event as a hint that something changed, not as the only copy of it. Store the real state yourself and let the panel load it through your [routes](/plugins/server/routes#scoped-routes), when the component opens and again after a reconnect. See [Realtime events](/plugins/panel/realtime) in the panel guide.

To update a card in a chat or group message, see [Live updates](/plugins/server/embeds#live-updates) in the embeds guide.
