# Room renderers

A plugin can add its own kind of room to a workspace. Your server declares a room type, your panel entry registers a renderer for it, and a project administrator can then create rooms of that type. The panel draws the room header and your component draws everything below it.

These APIs need `engines.sdk` `^0.2.0`.

Declare the type on the server, in [`start`](/plugins/server/define-plugin#room-types):

```ts
app.rooms.registerType({ type: "board" });
```

Then register the renderer in the panel entry:

```ts
import { definePanelPlugin } from "@abinest/plugin-sdk-panel";
import { KanbanIcon } from "@lucide/vue";

import BoardRoom from "./BoardRoom.vue";

export default definePanelPlugin({
  setup(ctx) {
    ctx.i18n.register({ en: { room: { board: "Board" } }, tr: { room: { board: "Pano" } } });
    ctx.rooms.registerRenderer({
      type: "board",
      label: "room.board",
      icon: KanbanIcon,
      component: BoardRoom,
    });
  },
});
```

## Renderer fields

| Field       | Rule                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| `type`      | The type you passed to `app.rooms.registerType`. One renderer per type.                                 |
| `label`     | A key in your `en` [catalog](/plugins/panel/i18n). It names the type in the add-room list, the sidebar and the room header. |
| `icon`      | A component. It is shown on the sidebar row and in the room header.                                     |
| `component` | The body of the room.                                                                                   |

A bad renderer, such as an invalid or repeated `type`, a missing `icon` or `component`, or a `label` that is not in your `en` catalog, discards all of your registrations. You can register the catalog before or after the renderer, because the label is checked when `setup` finishes.

A type is offered in the add-room list only while your plugin is running with that type and your panel entry has registered its renderer. If two choices have the same name, the plugin id is shown next to it.

A renderer only applies to rooms of the plugin that registered it, so two plugins can both use the type `board`.

## Props

| Prop       | Type      | Meaning                           |
| ---------- | --------- | --------------------------------- |
| `roomId`   | `string`  | The room being shown.             |
| `roomType` | `string`  | Your room type.                   |
| `archived` | `boolean` | `true` when the room is archived. |

A component whose props do not accept `roomId: string` fails typechecking. When the member switches to another room, your component is mounted again, so state from one room does not carry over to the next.

Components registered for the `room.header.actions` slot, by your plugin or any other, also appear in the header, with `roomKind` set to `PLUGIN`.

## Your data

A plugin room has no messages, composer, mentions, threads or calls. Keep what the room shows in your own [storage](/plugins/server/define-plugin#storage), keyed by `roomId`, and load it through [routes with `scope: "room"`](/plugins/server/routes#plugin-rooms) so the host checks who may see it. The host sends no live updates to a room body; push your own over a [realtime channel](/plugins/panel/realtime).

In an archived room, hide the controls that change data. Scoped routes already refuse anything but `GET` there.

The host does not tell your plugin when a room is deleted, so its data stays until you remove it.

## When a room cannot be drawn

The panel keeps the header and says the plugin is currently unavailable when your plugin is not running, your panel entry did not load, no renderer matches the room's type, or your component throws.

Rooms of a plugin that is disabled or uninstalled are not shown at all. See [Plugin rooms](/self-hosting/features/plugins#plugin-rooms).
