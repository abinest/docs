# Plugins overview

A plugin extends an abinest instance without changing abinest itself. It can add server behaviour, panel interface, or both, and it ships as a single archive that an administrator installs.

## What a plugin can do

| Capability       | How                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| HTTP routes      | Register `GET`, `POST`, `PUT`, `PATCH` and `DELETE` handlers served under `/api/v1/ext/<pluginId>`.             |
| Slash commands   | Register a command such as `hello`. A chat or group message that starts with that command, picked from the `/` list, is passed to your handler after it is saved. |
| Send messages    | Post into chat and group rooms as the plugin's own account (its **persona**).                                    |
| Store data       | Own a private Postgres schema with its own Prisma migrations.                                                    |
| Panel interface  | Render Vue components into named places in the panel, such as the header of a room.                              |
| Room types       | Add a [kind of room](/plugins/panel/rooms) to workspaces, drawn entirely by your panel entry.                    |
| Live updates     | Push events over the plugin's own channels with [`app.realtime.publish`](/plugins/server/realtime), and receive them in the panel with [`realtime.channel`](/plugins/panel/realtime). |
| Host reads       | Look up users, projects, rooms and the people in them with [host reads](/plugins/server/host-reads). |

A plugin cannot mount routes outside its own prefix, and it cannot read or write the abinest tables.

## What a plugin is

A plugin is a folder with a manifest and a build:

```
hello-plugin/
├── plugin.json        the manifest
├── dist/
│   ├── index.js       server entry, required
│   ├── ui.js          panel entry, when ui is true
│   └── ui.css         panel styles, if the panel entry has any
└── prisma/            migrations, when storage is true
```

You write TypeScript against two SDKs and build it with the `abinest` command line tool:

| Package                      | For                                                          |
| ---------------------------- | ------------------------------------------------------------ |
| `@abinest/plugin-sdk-server` | The server entry: `definePlugin`, routes, commands, messages. |
| `@abinest/plugin-sdk-panel`  | The panel entry: `definePanelPlugin` and panel slots.        |
| `@abinest/cli`               | `abinest create`, `build`, `watch` and `pack`.               |

## Lifecycle

1. **Installed.** An administrator installs a release from the registry, or the folder is placed in the instance's plugins directory.
2. **Discovered.** On start the API scans the plugins directory and reads each `plugin.json`. A new plugin is enabled by default. A folder whose name differs from the manifest `id` is skipped.
3. **Checked.** The lower bound of the manifest's `engines` range must be between the minimum supported version and the abinest version the instance runs. Otherwise the plugin is not started. See [Compatibility](/plugins/compatibility).
4. **Prepared.** If the manifest asks for a persona, the instance creates the plugin's account. If it asks for storage, the instance creates the plugin's Postgres schema.
5. **Started.** The plugin runs in its own worker thread and your `start` function is called. Routes and commands you register during `start` go live together once it returns, or not at all if anything is invalid.
6. **Stopped.** Disabling a plugin, or stopping the API, calls your optional `stop` function. Disabling keeps the plugin's data.

Administrators can enable and disable a plugin without restarting the API.

## Isolation

Each running plugin has its own worker thread with its own memory limit. If a plugin throws, runs out of memory, hangs or calls `process.exit`, only its worker stops. The API keeps running, the plugin's routes and commands go away, and its `enabled` setting stays as it was. A dead worker is not restarted automatically: an administrator enables it again, or the API restarts.

The limits and timeouts are described under [Plugins](/self-hosting/features/plugins#isolation-and-limits) for operators.

## Next steps

1. [Quickstart](/plugins/quickstart): build the sample plugin and run it on a local instance. Then run `abinest create` to start your own from the [plugin-template](https://github.com/abinest/plugin-template) repository.
2. [Manifest](/plugins/manifest): describe your plugin in `plugin.json`.
3. [definePlugin](/plugins/server/define-plugin) and [Routes](/plugins/server/routes): write the server side.
4. [Packaging](/plugins/packaging): turn the build into a release archive.
5. [Releasing](/plugins/releasing) and [Publishing to the registry](/plugins/publishing-to-registry): ship it.
