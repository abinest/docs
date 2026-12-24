# Quickstart

This walks through building the sample plugin, `hello-plugin`, and running it on a local abinest instance. It has a server entry, a panel button and a Postgres table.

`hello-plugin` answers `GET /api/v1/ext/hello-plugin/ping` with your user id, and registers a `hello` slash command that stores the call and replies in the room.

## Before you start

- Node `>= 22.19` and pnpm `>= 10`.
- A local abinest instance you administer, with its plugins directory on disk. See [Docker Compose](/self-hosting/docker-compose), or run the API from source.
- Access to the `@abinest/*` packages and a token with `read:packages`. See [Packages](/reference/packages).
- The source of `hello-plugin`.

## 1. Install dependencies

Make sure your token is available, then install:

```sh
export NODE_AUTH_TOKEN=<token>
pnpm install
```

The project's `.npmrc` already points the `@abinest` scope at the GitHub Packages registry. See [Packages](/reference/packages) if your setup differs.

## 2. Build

```sh
pnpm run db:generate   # generates the Prisma client; abinest never does this for you
pnpm build             # abinest build
```

This bundles the server entry to `dist/index.js` and, because the manifest sets `ui: true`, the panel entry to `dist/ui.js`.

## 3. Pack

```sh
pnpm run pack          # abinest pack
```

Use `pnpm run pack`, not `pnpm pack`: the latter is pnpm's own command and builds an npm tarball, not a plugin archive.

The archive is written to `out/` together with its checksum:

```
out/hello-plugin-0.1.0.tgz
out/hello-plugin-0.1.0.tgz.sha256
```

## 4. Put it on your instance

A plugin lives in a folder named after its `id` inside the instance's plugins directory. Unpack the archive there:

```sh
PLUGINS_DIR=/path/to/plugins        # /app/data/plugins inside the container
mkdir -p "$PLUGINS_DIR/hello-plugin"
tar -xzf out/hello-plugin-0.1.0.tgz -C "$PLUGINS_DIR/hello-plugin"
```

Then restart the API. On start it finds the folder, creates the plugin's account and its `p_hello_plugin` schema, applies the plugin's migrations and starts it.

::: tip Running in Docker
In the Compose setup the plugins directory is the `api-data` volume at `/app/data/plugins`. You can copy the folder in with `docker compose cp`, or install a released version from the registry instead. See [Plugins](/self-hosting/features/plugins).
:::

## 5. Try it

Sign in as an administrator and check that the plugin is running:

- `GET /api/v1/plugins` lists it with `install.running: true`.
- `GET /api/v1/ext/hello-plugin/ping` returns `{ "userId": "<your id>" }`.
- Open a chat room, type `/` in the empty message field, pick `hello` and send. Typing `/hello` by hand does not run the command. The plugin replies as **Hello**, and the room header shows the button that lists the calls.

If `running` is `false`, check the API log. The usual causes are an [`engines` range](/plugins/manifest#engines) that starts below `0.2.0` or above your instance's version, a folder name that is not the plugin `id`, and a missing `dist/index.js`.

## Develop with rebuilds

`pnpm dev` runs `abinest watch`, which rebuilds `dist/` whenever you change a source file. To have the instance reload the plugin after each rebuild, run the API with `PLUGINS_WATCH=true`. A reload does not run the plugin's migrations: restart the API, or disable and enable the plugin, to apply new ones.

## Start your own plugin

Once the sample runs, create a plugin of your own from the template instead of copying `hello-plugin`:

```sh
pnpm dlx @abinest/cli create my-plugin
```

The command asks for a persona name, whether you need storage and whether to set up OpenSpec, then renames the id, the Postgres schema and the identifiers for you and installs the dependencies. Your user `.npmrc` needs the `@abinest` scope line for this to work. See [`abinest create`](/reference/cli#abinest-create-id) and [Packages](/reference/packages#configure-the-registry).

## Next

Open `src/plugin.ts` and read it next to [definePlugin](/plugins/server/define-plugin) and [Routes](/plugins/server/routes). Then change `plugin.json`, using the [manifest reference](/plugins/manifest).
