# Embed renderers

When a message holds a `<plugin:id>` token for one of your embeds, the panel draws your component at the position of the token. The text around the token renders as usual.

These APIs need abinest `0.2.0` or newer.

```ts
ctx.embeds.registerRenderer({ kind: "poll", component: PollCard });
```

| Rule                                                                                         |
| -------------------------------------------------------------------------------------------- |
| `kind` follows the same rules as the server's `kind`.                                        |
| One renderer per `kind` and plugin. A second one fails `setup` and none of your registrations are kept. |
| A renderer only applies to embeds created by the plugin that registered it.                  |

## Props

The component receives:

| Prop       | Type                              | Meaning                                                                    |
| ---------- | --------------------------------- | -------------------------------------------------------------------------- |
| `embedId`  | `string`                          | The host's embed id.                                                       |
| `roomId`   | `string`                          | The room the message is in.                                                |
| `kind`     | `string`                          | The embed kind.                                                            |
| `embedRef` | `string`                          | Your `ref` from `embeds.create`. It is not called `ref` because Vue reserves that name. |

A component whose props do not accept `embedId: string` fails typechecking.

## Live updates

Load the card's state from your own routes with the plugin `api`, and open your server's [card channel](/plugins/server/embeds#live-updates) to learn that it changed:

```vue
<script setup lang="ts">
import { usePluginContext } from "@abinest/plugin-sdk-panel";
import { ref } from "vue";

const props = defineProps<{ embedId: string; roomId: string; embedRef: string }>();
const { api, realtime } = usePluginContext();

const voterCount = ref(0);

async function load() {
  const poll = await api.get<{ voterCount: number }>("/polls", { embedId: props.embedId });
  voterCount.value = poll.voterCount;
}

const cards = realtime.channel("cards", { roomId: props.roomId });
cards.on("poll.updated", (data) => {
  if (data.ref === props.embedRef) {
    voterCount.value = Number(data.voterCount);
  }
});
cards.onReconnect(() => load());
void load();
</script>
```

All cards in the room share one subscription, and the handle is released when the card unmounts. Every copy of the same card receives each event. See [Realtime events](/plugins/panel/realtime) for the handle and its statuses.

Your renderer can also be shown to someone who has left the group. Your `GET` routes work for them, other methods fail with `409` `ROOM_LEFT`, and their channel is `denied`, so no live updates arrive. The renderer is not told that the viewer has left, so handle that error where you handle a failed action. See [Former group members](/plugins/server/routes#former-group-members).

## Opening a plugin room from a card

A card can take the member to the item it shows in one of your [plugin rooms](/plugins/panel/rooms). The card's `roomId` is the room of the message, so have your server return the id of the room that holds the item:

```vue
<script setup lang="ts">
import { usePluginContext } from "@abinest/plugin-sdk-panel";
import { ref } from "vue";

const props = defineProps<{ embedId: string; roomId: string; embedRef: string }>();
const { api, navigation } = usePluginContext();

const issue = ref<{ id: string; boardRoomId: string }>();

async function load() {
  issue.value = await api.get("/issues", { embedId: props.embedId });
}

function open() {
  if (issue.value) {
    navigation.openRoom(issue.value.boardRoomId, { query: { issue: issue.value.id } });
  }
}

void load();
</script>

<template>
  <button type="button" :disabled="!issue" @click="open">Open issue</button>
</template>
```

The board room then gets `{ issue: "..." }` in its [`query` prop](/plugins/panel/rooms#linking-inside-a-room).

## When a card cannot be drawn

The panel shows an inert chip with the kind in brackets, for example `[poll]`, when your plugin is disabled or has no panel entry, when no renderer matches, or when your component throws. The error is logged and other cards are not affected. Previews such as quotes and thread rows show the same label.
