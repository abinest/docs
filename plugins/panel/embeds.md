# Embed renderers

When a message holds a `<plugin:id>` token for one of your embeds, the panel draws your component at the position of the token. The text around the token renders as usual.

These APIs need `engines.sdk` `^0.2.0`.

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
| `data`     | `Record<string, unknown> \| null` | The latest data you published. `null` until the first update arrives while the room is open. |

Declare `data` as nullable, for example `data: { type: Object as PropType<Record<string, unknown> | null>, default: null }`. A component whose props do not accept `embedId: string` fails typechecking.

Load the card's real state from your own routes with the plugin `api`, and use `data` to learn that it changed:

```ts
const poll = await api.get("/polls", { embedId: props.embedId });
```

Every copy of the same card in the open room gets each new `data`, and a new `data` updates the component in place instead of mounting it again.

Your renderer can also be shown to someone who has left the group. Your `GET` routes work for them, other methods fail with `409` `ROOM_LEFT`, and no live `data` arrives. The renderer is not told that the viewer has left, so handle that error where you handle a failed action. See [Former group members](/plugins/server/routes#former-group-members).

## When a card cannot be drawn

The panel shows an inert chip with the kind in brackets, for example `[poll]`, when your plugin is disabled or has no panel entry, when no renderer matches, or when your component throws. The error is logged and other cards are not affected. Previews such as quotes and thread rows show the same label.
