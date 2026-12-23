# Packaging

Two commands turn your source into something an instance can run. `abinest build` bundles the code, and `abinest pack` builds and wraps the result into a release archive.

## Build

```sh
abinest build
```

| Output              | When                       | Content                                                                    |
| ------------------- | -------------------------- | -------------------------------------------------------------------------- |
| `dist/index.js`     | always                     | The server entry (`src/index.ts`) with every dependency bundled into it.   |
| `dist/index.js.map` | always                     | Source map. Nothing is minified.                                           |
| `dist/ui.js`        | `ui: true` in the manifest | The panel entry (`src/ui.ts`), with Vue single-file components supported.  |
| `dist/ui.css`       | panel entry has styles     | Panel styles. A stale file is removed when there are none.                 |

### The server bundle

The bundle has to run on an instance that has no `node_modules` for your plugin. So everything your code imports is bundled in, and only Node.js built-in modules stay external. Native addons (`.node` files) are not supported.

### The panel bundle

The panel provides its own copy of `vue` and `naive-ui`, and your panel entry uses those instead of bundling a second copy. Importing from `vue` and `naive-ui` works as usual. Importing other `vue/*` or `@vue/*` modules fails the build. Everything else is bundled into `dist/ui.js`.

### Prisma

`abinest build`, `watch` and `pack` do not run the Prisma CLI. If your source imports a generated Prisma client, run `prisma generate` before the build, for example at the start of your `build` and `dev` scripts:

```json
{
  "scripts": {
    "db:generate": "prisma generate --config prisma.config.ts",
    "build": "pnpm run db:generate && abinest build"
  }
}
```

### SDK compatibility check

`build`, `watch` and `pack` compare the lower bound of your manifest's [`engines.abinest`](/plugins/manifest#engines) range with the `@abinest/plugin-sdk-server` version installed in the plugin. With the deprecated keys they use `engines.core`.

- If the installed SDK is older than the lower bound, the command fails and writes nothing. Upgrade the SDK or lower the range. A newer SDK passes.
- If the SDK cannot be found, you get a warning and the build continues.

The commands also warn about the deprecated `engines.core` and `engines.sdk`. `build` and `watch` warn about a range that starts below the minimum supported version, `0.2.0`, because no instance starts such a plugin. `pack` [rejects it](#listing-items).

### Watch

`abinest watch` rebuilds `dist/` whenever a source file changes and runs until you stop it. It only rebuilds. The instance reloads the plugin when it runs with `PLUGINS_WATCH=true`.

## Pack

```sh
abinest pack                  # out/hello-plugin-0.1.0.tgz
abinest pack --out ../dist    # writes to another folder, created if missing
```

`pack` validates the manifest and the [listing items](#listing-items), runs the same build, and writes a release-ready archive named `<id>-<version>.tgz`, taken from `plugin.json`. If a check or the build fails, no archive is written.

### Listing items

A release has to say what the plugin is, so `pack` requires the items below. `build` and `watch` do not.

| Item                                           | Requirement                                                                       |
| ---------------------------------------------- | --------------------------------------------------------------------------------- |
| `name`, `description`, `category` in `plugin.json` | All set, with a `category` from the [list](/plugins/manifest#categories).     |
| `engines.abinest`, or the deprecated `engines.core` | A range that starts at the minimum supported version, `0.2.0`, or newer.     |
| `icon.png` in the plugin root                  | A PNG file of at most 256 KiB.                                                    |
| `screenshots/`                                 | 1 to 8 files, `.png` or `.webp`, each at most 2 MiB. Hidden files are ignored.    |

The images must be regular files, not links, and their content has to match the file extension. Neither the icon nor the screenshots go into the archive.

`pack` reports everything that is missing or invalid in one message:

```
the plugin listing is incomplete:
  - description is missing in plugin.json
  - icon.png is missing
  - screenshots/ is missing or not a directory
```

A `name` or `description` over its length limit, or a malformed `category`, makes the manifest itself invalid. `pack` reports that first, on its own.

### Range warnings

`pack` also warns about two kinds of `engines` range. The archive is still written.

- **A range with an upper bound**, such as `>=0.3.0 <1.0.0`. Instances ignore the upper bound. Use `>=0.3.0`.
- **An `engines.abinest` range that allows a version older than `0.3.0`.** abinest 0.2 cannot read `engines.abinest`, so the plugin does not run there. Use `>=0.3.0`, or the [deprecated keys](/plugins/manifest#deprecated-keys) if the plugin must run on 0.2.

### Preview before a release

A plugin that runs from `PLUGINS_DIR`, for example a symbolic link to your checkout, shows its own `icon.png`, the files in `screenshots/` and `CHANGELOG.md` on the plugins page and on its detail page, with no release. The folder is read with the same rules as above: a PNG icon of at most 256 KiB, up to 8 screenshots of at most 2 MiB taken in name order, and a changelog of at most 256 KiB, all regular files. A file that is missing or fails a check is left out, and the plugin shows a letter avatar instead of an icon.

The files are read on every request and never cached, so replacing a file and reloading the page shows the new one. The registry is not asked, so this also works while it is unreachable. A plugin installed from the registry always shows what the registry published.

### What is in the archive

The files sit at the root of the archive, and which ones are included depends on the manifest:

| Condition       | Files                                                              |
| --------------- | ------------------------------------------------------------------ |
| always          | `plugin.json`, `dist/index.js`, `dist/index.js.map`                |
| `ui: true`      | `dist/ui.js`, and `dist/ui.css` if present                         |
| `storage: true` | `prisma.config.ts`, `prisma/schema.prisma`, `prisma/migrations/**` |

Source code, `node_modules`, `package.json`, hidden files and symlinks never go in. The same input produces the same bytes on every operating system: file times, permissions and order have no effect.

### Checksum

Next to the archive, `pack` writes `<id>-<version>.tgz.sha256` in `sha256sum` format and prints the digest:

```sh
sha256sum -c hello-plugin-0.1.0.tgz.sha256   # hello-plugin-0.1.0.tgz: OK
```

An instance verifies this checksum when it installs a release from the registry.

::: warning `pnpm pack` is not `abinest pack`
If your `package.json` defines a `pack` script that calls `abinest pack`, run it with `pnpm run pack`. Plain `pnpm pack` is pnpm's own command and builds an npm tarball.
:::

### Migrations

`pack` only carries the migration files. The plugin applies them itself when it starts, see [definePlugin](/plugins/server/define-plugin#storage).

## Next

[Releasing](/plugins/releasing) shows how to build and publish this archive from CI.
