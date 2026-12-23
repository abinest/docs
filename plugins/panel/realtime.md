# Realtime events

A component of your plugin opens a **channel** that your server [registered](/plugins/server/realtime) and receives the events published to it, for example to update a plugin room or an embed card.

These APIs need abinest `0.2.0` or newer.

The plugin context gives your components a `realtime` object. Read it with `usePluginContext()` inside a component the panel renders for you.

```ts
const { realtime } = usePluginContext();
const session = realtime.channel("session", { key: sessionId });
```

## Opening a channel

`channel(name, target)` returns a handle on one instance of a channel. `target` holds the `roomId` and `key` the channel [needs](/plugins/server/realtime#targets).

| Member        | Meaning                                                  |
| ------------- | -------------------------------------------------------- |
| `status`      | A ref with the state of the subscription.                |
| `on`          | Listens for an event.                                    |
| `onReconnect` | Runs each time the server accepts the subscription.      |
| `release`     | Stops this handle.                                       |

A handle reaches only your own plugin's channels. Handles with the same name and target share one subscription, so twelve cards in a room can each open `channel("cards", { roomId })` and the panel subscribes once.

## Listening for an event

```ts
const stop = session.on("vote.cast", (data) => {
  voterCount.value = Number(data.voterCount);
});
```

| Rule                                                                                            |
| ----------------------------------------------------------------------------------------------- |
| You receive only events published to this channel and target, with this event name.             |
| `data` is the object your server sent. Treat it as read-only.                                   |
| A handler that throws, or returns a promise that rejects, is logged. Other handlers still run. |
| The function `on` returns removes the listener. A listener lasts at most as long as its handle. |

## Status

| `status`      | Meaning                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------- |
| `joining`     | Waiting for the server, or the connection is down.                                            |
| `joined`      | Subscribed. Events arrive.                                                                    |
| `denied`      | The host or your `authorize` refused the subscription.                                        |
| `unavailable` | Your plugin is not running or has no such channel, or it stopped while you were subscribed.   |
| `kicked`      | Your server removed this user with `kick`.                                                    |
| `closed`      | Your server ended the channel with `close`.                                                   |
| `revoked`     | The user lost access to the room.                                                             |

`denied`, `unavailable`, `kicked`, `closed` and `revoked` are final. The panel does not subscribe again by itself. To try again, release every handle of that channel and target, then open a new one.

`status` is a ref. To use it in a template, give it a name of its own:

```ts
const status = session.status;
```

## Loading the state

Events are not stored or replayed, so one sent while the connection was down is lost. Load the state from your own routes when the component opens, and again in `onReconnect`.

```ts
session.onReconnect(() => load());
void load();
```

| Rule                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------- |
| `onReconnect` runs every time the server accepts the subscription: the first time and after each reconnect.            |
| It does not run when the subscription is refused. A refused viewer sees only what you loaded when the component opened. |
| A handle opened on a channel that is already `joined` is not called for the past.                                      |
| A handler that throws or rejects is logged. It has no arguments.                                                       |

## Releasing a handle

A handle opened while a Vue effect scope is active, such as in a component's `setup`, is released when that scope is disposed, for example when the component unmounts. Opened anywhere else, for example inside a watcher callback, it is not tied to a scope: call `release` yourself. When the last handle of a channel and target is released, the panel unsubscribes.

## Example

A room component that loads its cards, applies moves as they arrive and loads again after a reconnect. The component receives new props when the member switches rooms, so it opens the channel in a watcher and releases it when `roomId` changes.

The server registers the channel for your plugin rooms:

```ts
app.realtime.registerChannel({ name: "board", scope: "room", roomKinds: ["PLUGIN"] });
```

```vue
<script setup lang="ts">
import { usePluginContext } from "@abinest/plugin-sdk-panel";
import { ref, watch } from "vue";

const props = defineProps<{ roomId: string }>();
const { api, realtime } = usePluginContext();

const cards = ref<{ id: string; column: string }[]>([]);

async function load(roomId: string) {
  cards.value = await api.get("/cards", { roomId });
}

watch(
  () => props.roomId,
  (roomId, _previous, onCleanup) => {
    const board = realtime.channel("board", { roomId });
    onCleanup(() => board.release());

    board.on("card.moved", (data) => {
      const card = cards.value.find((item) => item.id === data.cardId);
      if (card) {
        card.column = String(data.column);
      }
    });
    board.onReconnect(() => load(roomId));
    void load(roomId);
  },
  { immediate: true },
);
</script>
```

The first load and the one in `onReconnect` read the same route. Keep that route as the source of truth, and let events only avoid the extra request.
