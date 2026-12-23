# Packages

abinest publishes its shared packages under the `@abinest` scope on the GitHub Packages npm registry, `https://npm.pkg.github.com`.

## Packages

| Package                      | Use it to                                                                        |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `@abinest/plugin-sdk-server` | Write a plugin's server entry. See [definePlugin](/plugins/server/define-plugin). |
| `@abinest/plugin-sdk-panel`  | Write a plugin's panel entry. Only needed when the manifest has `ui: true`.      |
| `@abinest/cli`               | Create, build and pack plugins. See the [CLI reference](/reference/cli).         |
| `@abinest/contracts`         | Shared schemas and types: the manifest schema, error codes, pagination.          |
| `@abinest/logger`            | The logger the API uses.                                                         |
| `@abinest/api-baseline`      | Compare a package's public types with its last release. The SDKs use it.         |
| `@abinest/eslint-config`     | The shared ESLint configuration.                                                 |
| `@abinest/tsconfig`          | The shared TypeScript configuration.                                             |

All of them are released together, so they share one version. A plugin normally needs the first three.

## Configure the registry

GitHub Packages asks for a token to install, even for public packages.

1. Create a personal access token (classic) with the `read:packages` scope, and put it in an environment variable such as `GITHUB_TOKEN`.
2. Add this to the `.npmrc` of your project:

   ```
   @abinest:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
   ```

3. Install:

   ```sh
   pnpm add @abinest/plugin-sdk-server
   pnpm add @abinest/plugin-sdk-panel   # only for plugins with a panel entry
   pnpm add -D @abinest/cli
   ```

To run `pnpm dlx @abinest/cli create <id>` before you have a project, put the same two lines in your user `~/.npmrc` instead. There is no project `.npmrc` yet, and without the scope line the package is looked up on npmjs and not found.

The scope line is required. The dependencies of `@abinest/cli`, such as `@abinest/logger`, are resolved from the same registry.

The account that owns the token needs access to the packages. While the packages are private, that means being a member of the `abinest` organization.

## In CI

In GitHub Actions, use the workflow's own token. Give the job `packages: read`, use `setup-node` with the registry and scope, and pass `NODE_AUTH_TOKEN`:

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: "22"
    registry-url: https://npm.pkg.github.com
    scope: "@abinest"
- run: pnpm install --frozen-lockfile
  env:
    NODE_AUTH_TOKEN: ${{ github.token }}
```

The repository also has to be allowed to read each package. See [Releasing](/plugins/releasing#one-time-setup).
