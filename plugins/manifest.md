# Manifest

Every plugin has a `plugin.json` at its root. It tells the instance who the plugin is, what it needs and which versions it works with.

```json
{
  "id": "hello-plugin",
  "version": "0.2.0",
  "name": "Hello",
  "description": "Says hello and remembers who did.",
  "category": "other",
  "engines": { "core": "^0.2.0", "sdk": "^0.2.0" },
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
| `engines`      | Yes      | object  | The versions of abinest and of the server SDK the plugin works with.                     |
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

Both ranges are required. They are semver ranges, such as `^0.1.0` or `>=0.1.0 <1.0.0`. A missing, empty or invalid range invalidates the manifest.

| Range         | Checked against                                                     |
| ------------- | ------------------------------------------------------------------- |
| `engines.core` | The version of the instance's API (`@abinest/api`).                |
| `engines.sdk`  | The version of `@abinest/plugin-sdk-server` installed on the instance. |

The instance checks both whenever it starts a plugin: at boot, when the plugin is enabled and when it is reloaded. A plugin that does not match is not started, a warning names the range and the instance version, and nothing is created for it. Its record and `enabled` value are kept, and it shows as not running.

- Only the `major.minor.patch` part of a version is compared. A host on `0.1.0-snapshot-20261117` counts as `0.1.0` and satisfies `^0.1.0`.
- `*` matches every version. It leaves compatibility entirely to you.
- `abinest build`, `watch` and `pack` check `engines.sdk` against the SDK installed in your plugin. If it does not match, they fail and write nothing.
- No command checks `engines.core` against an instance. `abinest pack` only requires that the range excludes versions older than `0.2.0`, for example `^0.2.0` or `>=0.2.0`.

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
