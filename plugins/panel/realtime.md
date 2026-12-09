# Realtime events

A component of your plugin can listen for the events your server publishes with [`app.realtime.publish`](/plugins/server/realtime) and update itself, for example the body of one of your plugin rooms.

These APIs need `engines.sdk` `^0.2.0`.

The plugin context gives your components a `realtime` object. Read it with `usePluginContext()` inside a component the panel renders for you.

```ts
const { realtime } = usePluginContext();
```

## Listening for an event

```ts
const stop = realtime.on(roomId, "card.moved", (data) => {
  moveCard(String(data.cardId), String(data.column));
});
```

| Rule                                                                                                          |
| ------------------------------------------------------------------------------------------------------------- |
| You receive only events your own plugin published. Events of other plugins never reach your handler.          |
| `roomId` and `event` must both match. A handler for `card.moved` in room `r5` ignores everything else.        |
| `data` is the object your server sent. Treat it as read-only.                                                  |
| The panel subscribes only to the room that is open, so you receive nothing for other rooms.                    |
| A handler that throws, or returns a promise that rejects, is logged. Other handlers still run.               |
| The function `on` returns removes the listener. Calling it twice is safe.                                      |

When you call `on` while a Vue effect scope is active, such as in a component's `setup`, the listener is also removed when that scope is disposed, for example when the component unmounts. Called anywhere else, for example inside a watcher callback, it is not tied to a scope: keep the returned function and call it yourself.

## Loading the state again after a reconnect

Events are not stored or replayed, so one sent while the connection was down is lost. Use `onReconnect` to load the state again.

```ts
const stop = realtime.onReconnect(roomId, () => load());
```

| Rule                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------- |
| It runs after every successful connect, the first one included, once the panel has subscribed `roomId` again and the server has confirmed it. |
| It runs only for the room that is open. It does not run when the server refuses the subscription, for example because the room is no longer visible to the member. |
| A handler that throws or rejects is logged. It has no arguments.                                                          |
| Scope handling and the returned function work as for `on`.                                                                |

## Example

A room component that loads its cards, applies moves as they arrive and loads again after a reconnect. The component receives new props when the member switches rooms, so the listeners follow `roomId` through a watcher and are removed when it changes.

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
    onCleanup(
      realtime.on(roomId, "card.moved", (data) => {
        const card = cards.value.find((item) => item.id === data.cardId);
        if (card) {
          card.column = String(data.column);
        }
      }),
    );
    onCleanup(realtime.onReconnect(roomId, () => load(roomId)));
    void load(roomId);
  },
  { immediate: true },
);
</script>
```

The load in the watcher and the one in `onReconnect` read the same route. Keep that route as the source of truth, and let events only avoid the extra request.
