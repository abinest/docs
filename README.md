# abinest docs

Source of the abinest documentation site, built with [VitePress](https://vitepress.dev) and published with GitHub Pages under `/docs/`.

## Develop

```sh
pnpm install
pnpm dev       # http://localhost:5173/
pnpm build     # outputs .vitepress/dist
pnpm preview
```

`pnpm dev` and `pnpm build` cover only the branch you are on. Set `DOCS_BASE` to serve the site under a sub-path.

## Versions

The docs are versioned per abinest minor release line. Readers switch between versions with the dropdown in the nav bar.

| Branch        | Served at                 | Contents                    |
| ------------- | ------------------------- | --------------------------- |
| `main`        | `/docs/`                  | Latest version              |
| `next`        | `/docs/next/`             | Unreleased changes          |
| `release/X.Y` | `/docs/X.Y/`              | Older, still-supported line |

[versions.json](versions.json) on `main` lists the lines that are published. `latest` is the version `main` documents, `versions` holds every released line shown in the dropdown, and `next: true` publishes the `next` branch as "next (unreleased)" at the top of the dropdown:

```json
{
  "latest": "0.2",
  "versions": ["0.2", "0.1"],
  "next": true
}
```

Only the copy on `main` counts. Each version is a separate build, and every build reads `/docs/versions.json` at runtime, so older versions also list lines released after them. Pages for older versions show an "outdated version" banner, `next` pages show an "unreleased version" banner, and both are marked `noindex`. "Edit this page" links point at the branch the page was built from.

### Releasing a new minor version

When abinest X.Y ships and `main` moves on to document it:

1. Cut `release/<previous>` from `main` **before** merging the X.Y docs changes, so the previous line keeps its docs.
2. On `main`, set `latest` to `X.Y` and add `X.Y` to `versions`.

To drop a line, remove it from `versions`. Its branch can stay.

### Documenting unreleased changes

Open the pull request against `next` for docs that describe behaviour not in a release yet. When the release ships, merge `next` into `main` as part of the steps above. Set `next` to `false` to stop publishing it.

### Fixing docs for an older line

Open the pull request against `release/X.Y`. If the fix also applies to the latest version, land it on `main` too, either by cherry-picking or with a second pull request.

### Building all versions locally

```sh
DOCS_SITE_ROOT=/docs/ scripts/build-versions.sh   # outputs .vitepress/dist-site
```

The script needs every `release/X.Y` branch named in `versions.json`, and `next` when it is enabled, available locally or under `origin/`.

## Deploy

[deploy.yml](.github/workflows/deploy.yml) builds every version with `scripts/build-versions.sh` and deploys them together to GitHub Pages:

- A push to `main` rebuilds and deploys the whole site.
- A push to `next` or `release/**` starts the same run on `main`, because the site is one Pages artifact built from `main`'s `versions.json`.
- Pull requests only build their own branch, which also catches dead links.

## License

[Apache-2.0](LICENSE)
