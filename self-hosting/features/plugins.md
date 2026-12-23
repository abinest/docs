# Plugins

Plugins add routes, slash commands and panel UI to an instance. This page covers running them. To write one, see the plugin development guide.

## Where plugins live

Installed plugins sit in one folder, `PLUGINS_DIR`. In the images it defaults to `/app/data/plugins`, and the image declares `/app/data` as a volume. Both the Compose file and the Swarm stack mount a named volume there, so plugins survive container replacement.

The folder must be writable by the API process. The API creates it on start and refuses to boot when it cannot write to it, naming the folder in the error.

## The registry

Administrators install plugins from a registry: a GitHub repository whose default branch holds an `index.json` listing every published release.

Choose it in the panel under [Settings > Plugins](/self-hosting/system-settings#plugins). Changes apply without a restart.

| Setting                 | Default                   | Purpose                                                                           |
| ----------------------- | ------------------------- | --------------------------------------------------------------------------------- |
| GitHub repository       | `abinest/plugin-registry` | Which repository to read, as `<owner>/<name>`.                                    |
| GitHub access token     | not set                   | A GitHub token with read access to the registry and every plugin repository.      |
| Keep the plugin list for (seconds) | `300`          | How long the index is cached, in seconds. `0` turns the cache off.                |

- Leave the token unset when the repositories are public. When they are private, the token is required. It is only ever sent to `api.github.com`.
- Without a token, GitHub limits anonymous requests to 60 per hour. A longer cache lifetime keeps you under that.
- If GitHub is unreachable after the index was read once, the API keeps serving the last good index.

## Installing and managing

Administrators manage plugins on the **Plugins** page of the panel. Open the account menu and choose **Plugins** under **Admin**, or go to `/plugins`. The page is only available to administrators. The same operations are available through the API, described [below](#using-the-api).

### The Plugins page

The page lists every plugin that is installed or published in the registry. Use **All**, **Installed** and **Available** to narrow the list, search by name, description or id, and **Refresh** to read it again. The category filter offers the categories that the listed plugins belong to, and is hidden when none has one.

Each plugin shows its name, id, description and category. They come from the newest release in the registry that is not a prerelease, or from the installed `plugin.json` for a plugin placed by hand or when the registry does not have them. A plugin that declares none is listed by its id.

Each plugin also shows its installed version, the latest registry version and one state:

| State           | Meaning                                                                 | Actions                               |
| --------------- | ----------------------------------------------------------------------- | ------------------------------------- |
| Available       | In the registry with a release that fits your instance.                 | Install                               |
| Incompatible    | In the registry, but no release fits your instance.                     | None                                  |
| Running         | Installed, enabled and started.                                         | Disable, Update, Uninstall            |
| Disabled        | Installed but switched off.                                             | Enable, Update, Uninstall             |
| Failed to start | Installed and enabled, but the plugin did not start. Check the API log. | Disable, Update, Uninstall            |
| Missing         | Installed before, but its folder is gone from `PLUGINS_DIR`.            | Uninstall, Install                    |
| Local           | Placed in `PLUGINS_DIR` by hand, not installed from the registry.       | Enable or Disable only                |

**Missing** means the plugin's install record is still there, but its folder is no longer in `PLUGINS_DIR`, for example because `PLUGINS_DIR` was changed. The page offers Uninstall, and Install when the registry has a release that fits your instance. A missing plugin cannot be enabled, disabled or updated.

**Update to x.y.z** appears only when the registry has a newer version than the installed one. The panel always installs and updates to the newest compatible release; to install a specific version, use the API.

**Uninstall** asks for confirmation. By default the plugin's database is kept, and its bot user, messages and files always stay. To drop the database as well, tick **Also delete the plugin's database** and type the plugin id to confirm. This cannot be undone.

If the registry cannot be reached, the page says so and still lists installed plugins, but Install and Update are unavailable until it is back.

The panel loads plugin screens once per page load. After you install or update a plugin, the page asks you to reload it before the plugin's panel UI appears or changes.

### Plugin rooms

Some plugins add their own kind of room to workspaces. Project administrators create these rooms while the plugin is running.

| The plugin is                  | Its rooms                                                              |
| ------------------------------ | ---------------------------------------------------------------------- |
| Running                        | Work normally.                                                         |
| Enabled but failed to start    | Stay listed. Opening one says the plugin is currently unavailable.     |
| Disabled or uninstalled        | Are hidden from the sidebar and search. Open pages change on reload.   |

Disabling or uninstalling a plugin deletes none of its rooms. They return when the plugin is installed and enabled again. If you also deleted its database, they return empty.

### Using the API

Signed in as an administrator, you can do the same through the API.

| Action                                       | Request                                                                          |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| List installed plugins and registry releases | `GET /api/v1/plugins`                                                            |
| Install                                      | `POST /api/v1/plugins` with `{ "pluginId": "hello-plugin" }`                     |
| Install a specific version                   | `POST /api/v1/plugins` with `{ "pluginId": "hello-plugin", "version": "0.1.0" }` |
| Enable or disable                            | `PATCH /api/v1/plugins/<id>` with `{ "enabled": true }`                          |
| Update to the latest release                 | `POST /api/v1/plugins/<id>/update` (no body)                                     |
| Uninstall, keeping data                      | `DELETE /api/v1/plugins/<id>`                                                    |
| Uninstall and drop its database              | `DELETE /api/v1/plugins/<id>?purgeData=true`                                     |

The list, and the responses to install, update, enable and disable, give each plugin a `listing` object with `name`, `description` and `category`. A value is `null` when the plugin does not declare it.

Without a version, the newest release compatible with your instance is installed. The API verifies the archive's SHA-256 checksum and its contents before it writes anything, and a plugin that is already installed is refused. A successful install is enabled and started immediately, without a restart.

Disabling a plugin stops it but keeps its database schema and rows.

### Updating

An update always moves to the newest compatible release. You cannot pick a version or go back to an older one. The new release is downloaded and verified while the current version keeps running; only then is the plugin stopped, its folder replaced, and the new version started with its migrations.

If the new version fails to start, the API puts the previous files back and leaves the plugin stopped. Database migrations that already ran are not rolled back, so the previous version is not started again on its own. Read the API log, then enable the plugin again once you know the old version works against the migrated schema, or install a fixed release. A plugin that is already on the latest release answers `409` with `PLUGIN_UP_TO_DATE`.

### Uninstalling

Uninstalling stops the plugin, deletes its folder and removes its install record. The plugin's bot user, the messages that user posted and the files it uploaded always stay, so chat history is never changed. By default the plugin's database schema stays too, and installing the plugin again picks it up.

With `purgeData=true` the API also drops the plugin's database schema and everything in it. This cannot be undone.

A plugin whose folder is already gone can still be uninstalled, whatever way it got there. The API stops it if it was running and removes its install record, so a leftover record never needs a manual database edit.

### Which plugins can be changed

Update and uninstall only work on plugins that were installed from the registry. A plugin you placed in `PLUGINS_DIR` yourself, and any plugin whose folder is a symbolic link, answers `409` with `PLUGIN_NOT_MANAGED`. Plugins that were installed from the registry before this feature existed are treated as placed by hand; remove their folder and install them again from the registry once.

The one exception is a plugin whose folder is gone: uninstall accepts it whatever its source. Update still answers `409` with `PLUGIN_NOT_MANAGED` for a plugin that was not installed from the registry.

Only one change to a plugin runs at a time. A second request for the same plugin answers `409` with `PLUGIN_BUSY`. This assumes a single API replica.

If the API stops in the middle of an update, it restores the previous version from `PLUGINS_DIR/.staging` on the next start.

## Compatibility

Each plugin declares the oldest abinest version it works with, as `engines.abinest` in its `plugin.json`. The API starts a plugin when that version is at least the minimum supported version, `0.2.0`, and at most the version you run. It checks this when it starts, when a plugin is enabled and when it reloads.

A plugin therefore keeps running after an upgrade. The exception is a release that removes plugin API: it raises the minimum supported version, and plugins that declare an older version stop until they are updated. The release notes announce it. [Compatibility](/plugins/compatibility) has the details for plugin developers.

A plugin that does not pass is not started. Its install record, data and `enabled` value are kept.

### Finding stopped plugins after an upgrade

1. Open [the Plugins page](#the-plugins-page) and look for plugins in the state **Failed to start**. A plugin placed in `PLUGINS_DIR` by hand always shows as **Local**, so check the log for those.
2. Search the API log for `not started`. The line names the plugin and the reason:

   ```
   plugin hello-plugin not started: engines.core >=0.1.0 is below the minimum supported version 0.2.0
   plugin hello-plugin not started: engines.abinest >=0.4.0 needs abinest 0.4.0 or newer, host is 0.3.0
   ```

3. Act on the reason:

   | The log says                            | What to do                                                                                  |
   | --------------------------------------- | ------------------------------------------------------------------------------------------- |
   | `is below the minimum supported version` | Update the plugin. If no newer release is compatible, ask its developer for one.            |
   | `needs abinest X or newer`              | Upgrade abinest to that version.                                                            |

A disabled plugin is not checked until you enable it, so it does not appear in the log.

### Plugins with the old keys

Plugins written for 0.2 declare `engines.core` and `engines.sdk` instead of `engines.abinest`. They still work, and only `engines.core` is checked. When the API starts such a plugin, it logs a warning, once per plugin until the API restarts:

```
plugin hello-plugin declares the deprecated engines.core and engines.sdk: replace them with engines.abinest
```

You do not need to do anything. The warning is for the plugin's developer.

## Isolation and limits

Every running plugin has its own worker thread. A plugin that crashes, runs out of memory or hangs takes down only its own worker, not the API.

| Limit                                                  | Default        | What happens when it is exceeded                            |
| ------------------------------------------------------ | -------------- | ----------------------------------------------------------- |
| `PLUGIN_WORKER_MAX_OLD_GEN_MB`                         | `256`          | The worker exits. The API stays up.                         |
| `PLUGIN_INVOKE_TIMEOUT_MS`                             | `10000`        | The request fails with `504` and code `PLUGIN_TIMEOUT`.     |
| `PLUGIN_PING_INTERVAL_MS` and `PLUGIN_PING_MAX_MISSES` | `5000` and `3` | A worker that stops answering pings is terminated.          |
| `PLUGIN_START_TIMEOUT_MS`                              | `30000`        | The plugin does not start.                                  |

Waiting on a slow database call does not count as a hang, because the worker still answers pings.

## Hot reload

`PLUGINS_WATCH` reloads a plugin when its build output changes. It is on in development and off in production, and you should leave it off on a live instance.
