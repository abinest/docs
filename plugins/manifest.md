# Manifest

Every plugin has a `plugin.json` at its root. It tells the instance who the plugin is, what it needs and which versions it works with.

```json
{
  "id": "hello-plugin",
  "version": "0.2.0",
  "name": "Hello",
  "description": "Says hello and remembers who did.",
  "category": "other",
  "engines": { "abinest": ">=0.3.0" },
  "persona": { "name": "Hello" },
  "storage": true,
  "ui": true
}
```

The manifest is strict: an unknown field is an error, and so is a missing required one. An instance that finds an invalid manifest skips that plugin, and `abinest build`, `watch` and `pack` fail.

## Fields

| Field          | Required | Type    | Meaning                                                                                  |
| -------------- | -------- | ------- | ---------------------------------------------------------------------------------------- |
| `id`           | Yes      | string  | Unique plugin id. Lowercase letters, digits and single hyphens, starting with a letter, up to 64 characters. |
| `version`      | Yes      | string  | `major.minor.patch`. No pre-release or build suffix.                                     |
| `engines`      | Yes      | object  | The oldest abinest version the plugin works with. See [`engines`](#engines).             |
| `name`         | No       | string  | The name shown on the Plugins page, 1 to 80 characters. `abinest pack` requires it.      |
| `description`  | No       | string  | What the plugin does, 1 to 200 characters. `abinest pack` requires it.                   |
| `category`     | No       | string  | One of the [categories](#categories). `abinest pack` requires it.                        |
| `persona`      | No       | object  | Gives the plugin its own account for sending messages. Holds `name`, 1 to 120 characters. |
| `storage`      | No       | boolean | `true` gives the plugin its own Postgres schema and migrations.                          |
| `ui`           | No       | boolean | `true` means the plugin has a panel entry, built to `dist/ui.js`.                        |

The `id` must equal the plugin's folder name on the instance. A valid id looks like `hello-plugin`, and `Hello` or `hello_plugin` are rejected.

## Listing

`name`, `description` and `category` tell an administrator what the plugin is before it is installed. The [Plugins page](/self-hosting/features/plugins#the-plugins-page) shows them. A plugin without them still installs and runs, and is listed by its `id`.

The instance reads them from your newest release that is not a prerelease, even when that release does not fit the instance. For a plugin placed in the plugins folder by hand, it reads the installed `plugin.json`.

abinest 0.1 does not know these fields. Because the manifest is strict, a 0.1 instance treats a release that declares any of them as incompatible.

### Categories

| Value                | Shown as           |
| -------------------- | ------------------ |
| `communication`      | Communication      |
| `meetings`           | Meetings           |
| `project-management` | Project management |
| `time-tracking`      | Time tracking      |
| `productivity`       | Productivity       |
| `knowledge`          | Knowledge          |
| `developer-tools`    | Developer tools    |
| `devops`             | DevOps             |
| `hr`                 | HR                 |
| `finance`            | Finance            |
| `customer-support`   | Customer support   |
| `culture`            | Culture            |
| `other`              | Other              |

`abinest pack` accepts only these values. An instance also accepts any other value of lowercase words joined by single hyphens, up to 32 characters, and shows it as Other, so that a category added later does not break older instances.

## `engines`

`engines.abinest` declares the oldest abinest version the plugin works with, as a semver range:

```json
"engines": { "abinest": ">=0.3.0" }
```

The instance reads only the lower bound of the range. It starts the plugin when the lower bound is at least the minimum supported version, `0.2.0`, and at most the version the instance runs. An upper bound is ignored, so write a `>=` range. [Compatibility](/plugins/compatibility) explains when the minimum supported version rises and how to choose the lower bound.

The instance checks this whenever it starts a plugin: at boot, when the plugin is enabled and when it is reloaded. For a plugin that does not pass, it logs an error with the range and the version that ruled it out, and creates nothing. The plugin's record and `enabled` value are kept, and it shows as not running.

- Only the `major.minor.patch` part of a version is compared. An instance on `0.3.0-snapshot-20261224` counts as `0.3.0`.
- A range that allows versions older than `0.2.0`, such as `*`, `<1.0.0` or `>=0.1.0`, is below the minimum supported version. The plugin does not start.
- A missing, empty or invalid range invalidates the manifest.
- `abinest build`, `watch` and `pack` compare the range with the SDK installed in your plugin, and `pack` rejects a range below the minimum supported version. See [Packaging](/plugins/packaging#sdk-compatibility-check).

### Deprecated keys

Before 0.3, a manifest declared two ranges, `engines.core` and `engines.sdk`. Both are deprecated. They still work, with these rules:

- `engines` holds either `abinest`, or both `core` and `sdk`. Any other combination invalidates the manifest.
- `engines.core` is checked in the same way as `engines.abinest`. `engines.sdk` must be a valid range, but nothing checks it against a version. A plugin that needs a newer SDK API has to say so in `engines.core`.
- The instance logs a warning when it starts a plugin with the old keys, once per plugin until the API restarts. `abinest build`, `watch` and `pack` warn too.

::: warning abinest 0.2 cannot read `engines.abinest`
A 0.2 instance does not find a plugin that declares `engines.abinest`. While your plugin must run on 0.2, keep the old keys: `"engines": { "core": ">=0.2.0", "sdk": ">=0.2.0" }`.
:::

## `persona`

A plugin that sends messages needs an account to send them as. When the manifest has `persona`, the instance creates one account for the plugin the first time it starts, named after `persona.name`, with the email `<id>@bot.example.com`. The account cannot sign in. The same account is reused afterwards.

Without `persona`, no account is created and the plugin cannot send messages.

## `storage`

With `storage: true`, the instance creates a Postgres schema for the plugin before it starts, named `p_` followed by the id with each `-` replaced by `_`. For `hello-plugin` that is `p_hello_plugin`. The plugin's tables live only there. The plugin applies its own migrations when it starts. Disabling a plugin keeps the schema and its data.

Without `storage`, no schema is created.

## `ui`

With `ui: true`, `abinest build` also bundles `src/ui.ts` to `dist/ui.js`, and `dist/ui.css` if it has styles. The instance serves these files to the panel. The build fails if `src/ui.ts` is missing.

## Version and releases

The manifest `version` is the version of your plugin. It is the only version that counts for a release: the release tag must equal it. See [Releasing](/plugins/releasing).
