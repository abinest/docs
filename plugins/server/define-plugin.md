# definePlugin

The server entry of a plugin is `src/index.ts`. Its default export is the object `definePlugin` returns.

```ts
import { definePlugin } from "@abinest/plugin-sdk-server";

export default definePlugin({
  async start(app) {
    app.routes.register({
      method: "GET",
      path: "/ping",
      auth: "session",
      handle: (req) => ({ userId: req.auth.user?.userId }),
    });
  },
  async stop() {
    // release anything you opened in start
  },
});
```

`start` is required and `stop` is optional. No other keys are accepted. The entry runs inside the plugin's own worker thread.

## When it runs

- `start` runs once each time the plugin is started: at boot, when an administrator enables it, and when it is reloaded.
- `stop` runs when the plugin is disabled or the API shuts down.
- If `start` throws, or takes longer than `PLUGIN_START_TIMEOUT_MS` (30 seconds by default), the plugin does not run and the API carries on.

## The app context

`start` receives an `app` object.

| Property         | Type                    | Meaning                                                                            |
| ---------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| `pluginId`       | `string`                | The manifest `id`.                                                                 |
| `version`        | `string`                | The manifest `version`.                                                            |
| `root`           | `string`                | Absolute path of the plugin folder on the instance.                                |
| `log`            | `PluginLogger`          | `info`, `warn` and `error`, each taking a string. Output goes to the API log.      |
| `db`             | `PluginDb`              | `url`, `schema` and `migrate`. See [Storage](#storage).                            |
| `routes`         | `{ register(route) }`   | Add an HTTP route. See [Routes](/plugins/server/routes).                           |
| `commands`       | `{ register(command) }` | Add a slash command.                                                               |
| `rooms`          | `{ registerType, get, participants }` | Declare a kind of room your panel entry draws, and look rooms up. See [Room types](#room-types) and [Host reads](/plugins/server/host-reads). |
| `users`          | `{ get, search }`       | Look users up. See [Host reads](/plugins/server/host-reads). |
| `projects`       | `{ get, members }`      | Look projects and their members up. See [Host reads](/plugins/server/host-reads). |
| `messages`       | `{ send({ roomId, body }) }` | Send a message as the plugin's persona.                                       |

## Register during `start`

Routes, commands, room types and realtime channels must be registered while `start` runs. Registering afterwards fails.

What you register is held back until `start` returns, then checked and committed all at once. If any one registration is invalid or conflicts with another, the whole `start` fails and none of them go live.

## Slash commands

```ts
app.commands.register({
  name: "hello",
  description: "Say hello",
  handle: async (cmd) => {
    return app.messages.send({ roomId: cmd.roomId, body: `Hello from ${cmd.userId}` });
  },
});
```

| Rule             | Detail                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------- |
| Name             | Lowercase letters, digits and single hyphens, starting with a letter, 1 to 64 characters. No leading `/`. |
| Description      | Optional, 1 to 200 characters. It is shown next to the command in the composer. An empty value fails `start`. |
| Unique           | Two running plugins cannot own the same command. The second one fails to start.                         |
| Invocation       | A member picks the command from the `/` list at the start of the composer. The saved body then starts with `<command:name>`. Typing `/name` by hand sends plain text and runs nothing. |
| Dispatch         | A chat or group message that starts with the command token is passed to `handle` after the message is saved. Messages written by plugin accounts never trigger commands. A message that starts with a token for a command no running plugin registers is rejected with `COMMAND_INVALID`. |
| Failure          | If `handle` throws, the user's message stays.                                                           |

The `cmd` argument holds `name`, `args` (the text after the command token, trimmed), `roomId`, `messageId` and `userId`. Tokens in `args`, such as `<mention:userId>`, are passed as they were saved.

## Room types

```ts
app.rooms.registerType({ type: "board" });
```

A room type lets project administrators add rooms that your plugin draws. It needs `ui: true` in the manifest and a [room renderer](/plugins/panel/rooms) with the same `type`. It needs abinest `0.2.0` or newer.

| Rule   | Detail                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| `type` | Lowercase letters, digits and `-`, starting with a letter, at most 32 characters.                            |
| Unique | Once per plugin. A repeated or invalid type fails `start`. Two plugins can use the same type.                |
| Stable | Each room stores its type. If a release stops registering it, or its renderer, those rooms have nothing to show. |

New rooms of a type can be created only while your plugin is running.

## Sending messages

`app.messages.send({ roomId, body })` posts as the plugin's persona. It needs:

- `persona` in the [manifest](/plugins/manifest#persona),
- a room of kind chat or group that is not archived,
- a `body` of 1 to 4000 characters, with no title or attachments.

To mention a person, write `<mention:userId>` in the body. `<mention:everyone>` mentions the whole room. The old `@<user:id>` form and plain `@everyone` text are no longer mentions. Tokens inside code are ignored.

To put user-provided text in a body without letting it become a mention, command or card, wrap it with `escapeMessageText` from `@abinest/plugin-sdk-server`. It backslash-escapes every ASCII punctuation character, so the text renders literally:

```ts
import { escapeMessageText } from "@abinest/plugin-sdk-server";

await app.messages.send({ roomId, body: `New question: ${escapeMessageText(question)}` });
```

The plugin does not have to be a member of the room. The message goes out to the room live, like any other. Sending to a private room, or without a persona, stores nothing.

## Embeds

`app.embeds` lets a plugin put an interactive card inside a member's message. See [Embeds](/plugins/server/embeds).

## Realtime events

`app.realtime` lets a plugin declare channels, decide who may subscribe and push live events to the subscribers. See [Realtime events](/plugins/server/realtime).

## Storage

For a plugin with `storage: true`, `app.db` is scoped to the plugin's schema:

| Property  | Meaning                                                                                 |
| --------- | --------------------------------------------------------------------------------------- |
| `url`     | Connection string for the database.                                                     |
| `schema`  | The plugin's Postgres schema, `p_` plus the id with `-` replaced by `_`.                |
| `migrate` | `true` when pending migrations should be applied now, `false` on a reload.              |

The SDK applies your Prisma migrations with `runPrismaMigration`. Call it first in `start`, before registering routes that use the tables:

```ts
import { definePlugin, runPrismaMigration } from "@abinest/plugin-sdk-server";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./generated/prisma/client.js";

let prisma: PrismaClient | undefined;

export default definePlugin({
  async start(app) {
    await runPrismaMigration(app);
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: app.db.url }, { schema: app.db.schema }),
    });
    // register routes that use prisma
  },
  async stop() {
    await prisma?.$disconnect();
  },
});
```

`runPrismaMigration` does nothing when `app.db.migrate` is `false`. Declare the schema in `prisma/schema.prisma` with the same name as `app.db.schema`, and create migrations with `abinest migrate --create-only`. See the [CLI reference](/reference/cli).

## Things to know

- Build output must stand alone. `abinest build` bundles your code and its dependencies into one file. Only Node.js built-in modules stay external, and native addons are not supported.
- Return values must be cloneable. What a route or command returns crosses the worker boundary by structured clone. A function in the result is an error.
- Do not call `process.exit`. It stops your worker and the plugin shows as not running.
