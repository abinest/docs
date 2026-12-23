# Composer actions

A panel plugin can add a button to the message composer. The host draws the button. When a member presses it, your handler runs, and you show whatever you need, usually a dialog.

These APIs need abinest `0.2.0` or newer.

```ts
import { definePanelPlugin } from "@abinest/plugin-sdk-panel";
import { BarChartIcon } from "@lucide/vue";

export default definePanelPlugin({
  setup(ctx) {
    ctx.composer.registerAction({
      id: "create-poll",
      label: "composer.label",
      icon: BarChartIcon,
      roomKinds: ["CHAT", "GROUP"],
      onActivate: (activation) => openPollDialog(activation),
    });
  },
});
```

## Action fields

| Field        | Rule                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `id`         | Lowercase letters, digits and single hyphens, starting with a letter, 1 to 64 characters. Unique in your plugin. |
| `label`      | A key in your [catalog](/plugins/panel/i18n). It is the tooltip and the accessible name.              |
| `icon`       | A component.                                                                                         |
| `roomKinds`  | One or more of `CHAT` and `GROUP`. Other room kinds have no embeds, and [plugin rooms](/plugins/panel/rooms) have no composer. |
| `onActivate` | Called when the member presses the button. May be async.                                             |

A bad action, such as an unsupported room kind, a duplicate id or a missing handler, fails `setup` and none of your registrations are kept.

The button sits after the attach button on the composer's icon row, ordered by plugin id and then by the order you registered. It is not shown in edit mode, in thread replies or in private rooms, and it is disabled when the composer is, for example in an archived room.

## What `onActivate` receives

| Property                                  | Meaning                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `roomId`, `roomKind`                      | The room of the composer.                                                                        |
| `pluginId`, `version`, `api`, `t`, `locale` | The same context your components read. `api` is rooted at your plugin's routes.                |
| `me()`, `avatarUrl(user, size)`           | The [signed-in user](/plugins/panel/current-user) and avatar URLs.                                |
| `navigation.openRoom(roomId, options?)`   | Opens a room, optionally with a [query](/plugins/panel/rooms#openroom).                           |
| `insert(embedId)`                         | Puts a card chip into the member's draft. Returns `false` when it did not.                        |
| `signal`                                  | An `AbortSignal`. It aborts when the member switches rooms or the composer goes away.            |

The host does not open a dialog for you. You mount your own UI and you close it. A throw or a rejected promise from `onActivate` is logged and the composer keeps working.

### Inserting a card

Create the embed on your server, then pass its id to `insert`:

```ts
const { embedId } = await activation.api.post<{ embedId: string }>("/polls", {
  roomId: activation.roomId,
  question,
});
activation.insert(embedId);
```

`insert` puts one chip at the caret, or at the end when the editor has no caret, and moves focus back to the composer. It never sends the message. It ignores an id that cannot be part of a token, and does nothing once `signal` has aborted.

### Closing on a room change

Close your UI when `signal` aborts, so a dialog that belongs to one room is never left open in another:

```ts
activation.signal.addEventListener("abort", close, { once: true });
```

## Mounting your own dialog

Your component runs in a separate Vue app, so it does not inherit the panel's providers or theme. Provide the plugin context yourself so `usePluginContext` and `usePluginI18n` work inside it, and wrap your Naive UI components in your own `NConfigProvider` if you need the theme.

```ts
import { createApp } from "vue";
import { PLUGIN_CONTEXT_KEY, type PanelComposerActivation } from "@abinest/plugin-sdk-panel";

function openPollDialog(activation: PanelComposerActivation): void {
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(PollDialog, { roomId: activation.roomId, onDone: close });
  app.provide(PLUGIN_CONTEXT_KEY, activation);

  function close(): void {
    app.unmount();
    host.remove();
  }

  activation.signal.addEventListener("abort", close, { once: true });
  app.mount(host);
}
```

The host adds no focus trap, Escape handling or error boundary around a dialog you mount yourself.
