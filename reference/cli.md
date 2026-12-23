# CLI

`@abinest/cli` provides the `abinest` command for creating, building and packaging plugins. Install it as a development dependency of your plugin:

```sh
pnpm add -D @abinest/cli
```

Run it from the plugin's root folder, the one holding `plugin.json`. The exception is `abinest create`, which makes that folder and runs from anywhere:

```sh
pnpm exec abinest <command>
```

```
usage: abinest build|watch|pack [--out <dir>]|migrate --create-only --name <name>
       abinest create <id|.> [--dir <path>] [--ref <ref>]
```

A command exits `0` on success and `1` on failure. Any other first argument prints the usage line and exits `1`.

## `abinest create <id|.>`

Creates a new plugin from the [plugin-template](https://github.com/abinest/plugin-template) repository. It needs no existing project, so run it with `pnpm dlx`:

```sh
pnpm dlx @abinest/cli create poll-plugin
```

The `@abinest` scope has to be mapped to GitHub Packages in your user `.npmrc` before the first run. See [Packages](/reference/packages#configure-the-registry).

While the template repository is private, the download needs a GitHub token that can read its contents. Set `GITHUB_TOKEN`, `GH_TOKEN` or `NODE_AUTH_TOKEN` (the first one set is used). A fine-grained token needs **Contents: read** on `abinest/plugin-template`; a classic token needs `repo`. A token with only `read:packages` is not enough. Without a token the request is anonymous, and a private repository answers 404. The token is never printed.

`<id>` becomes the plugin `id`, so it must be a valid id: lowercase letters, digits and single hyphens, starting with a letter, at most 64 characters. See [Manifest](/plugins/manifest).

To create the plugin in the folder you are already in, pass `.`. The folder name becomes the id, so it has to be a valid id as well. This suits a freshly cloned, empty repository, because a folder that holds only `.git` is accepted and `.git` is left alone:

```sh
git clone git@github.com:my-org/poll-plugin.git
cd poll-plugin
pnpm dlx @abinest/cli create .
```

`.` cannot be combined with `--dir`.

| Option          | Meaning                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------- |
| `--dir <path>`  | Folder to create. Defaults to `./<id>`. It must not exist, or must be empty (a `.git` folder is fine). |
| `--ref <ref>`   | Branch, tag or commit of the template to use. Defaults to `main`.                            |

The command asks three questions and needs an interactive terminal. Press `Ctrl+C` at any question to cancel; nothing is created.

| Question              | Default       | Effect                                                                                           |
| --------------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| Persona name          | `<Id Words>`  | The account the plugin writes as. 1 to 120 characters, without quotes, backticks, `\` or `$`.    |
| Needs storage?        | no            | Keeps the Prisma schema, the first migration and the database client, and sets `storage: true`.  |
| Set up OpenSpec?      | no            | Runs `openspec init` in the new folder, so its skills match your OpenSpec version.               |

The new plugin has a session `GET /ping` route, a slash command named after the id and a room header button. Its `plugin.json` and `package.json` start at version `0.1.0`. With storage, the Postgres schema is `p_` plus the id with `-` replaced by `_`.

After creating the folder the command runs `pnpm install` and `pnpm exec prettier --write .` in it. A step that fails prints a warning with the command to run by hand, and the files stay. The usual cause is a missing `NODE_AUTH_TOKEN`; see [Packages](/reference/packages). Finally it prints the next steps: `pnpm run db:generate` (only with storage), `pnpm build` and `pnpm run pack`.

## `abinest build`

Bundles the plugin into `dist/`: the server entry to `dist/index.js` with a source map, and, when the manifest sets `ui: true`, the panel entry to `dist/ui.js` and `dist/ui.css`.

It does not run Prisma. Generate the client first if your source imports it. See [Packaging](/plugins/packaging#build).

## `abinest watch`

Runs the build again whenever a source file changes, until you stop it with `Ctrl+C`. It only rebuilds `dist/`. To reload the plugin on a running instance, start the API with `PLUGINS_WATCH=true`.

## `abinest pack`

Validates the manifest and the listing items, builds and writes a release archive.

The listing items are `name`, `description` and `category` in `plugin.json`, an [`engines` range](/plugins/manifest#engines) that starts at `0.2.0` or newer, `icon.png` and a `screenshots/` folder. See [Listing items](/plugins/packaging#listing-items).

| Option         | Meaning                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------- |
| `--out <dir>`  | Folder to write to. Created if missing. Defaults to `out/` in the plugin folder.         |

Writes two files: `<id>-<version>.tgz` and `<id>-<version>.tgz.sha256`, and prints the digest. If a check or the build fails, nothing is written. `--out` without a value is an error. See [Packaging](/plugins/packaging#pack) for the archive contents.

## `abinest migrate --create-only --name <name>`

Creates a new Prisma migration for the plugin without applying it. Both options are required.

```sh
pnpm exec abinest migrate --create-only --name add_hello_calls
```

The migration lands in `prisma/migrations/`. The plugin applies it when it starts, through `runPrismaMigration`. See [definePlugin](/plugins/server/define-plugin#storage).

## Checks the commands make

`build`, `watch` and `pack` read one range from `plugin.json`: `engines.abinest`, or `engines.core` when the manifest uses the deprecated keys. `engines.sdk` is not checked.

| Situation | `build` and `watch` | `pack` |
| --------- | ------------------- | ------ |
| The installed `@abinest/plugin-sdk-server` is older than the lower bound of the range | Fail | Fails |
| `@abinest/plugin-sdk-server` cannot be found | Warn | Warns |
| The range starts below the minimum supported version, `0.2.0` | Warn | Fails |
| The manifest uses the deprecated `engines.core` and `engines.sdk` | Warn | Warns |
| The range has an upper bound | No message | Warns |
| `engines.abinest` allows a version older than `0.3.0`, which cannot read that key | No message | Warns |

A command that fails writes nothing. No command checks the range against an instance, because the CLI does not know which instance you will run on, and none looks for deprecated API in your code. See [Manifest](/plugins/manifest#engines) and [Compatibility](/plugins/compatibility).
