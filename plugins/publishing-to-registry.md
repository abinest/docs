# Publishing to the registry

The registry is how instances find plugins. It is a GitHub repository, `abinest/plugin-registry`, holding one file, `index.json`, that lists every published plugin release. An administrator installs a plugin from what the index lists.

The registry only indexes. It does not decide whether a plugin is compatible with an instance or whether a manifest is valid for it: it copies the manifest as published, and each instance decides for itself.

## Get your plugin indexed

A plugin repository is indexed when all three hold:

1. It has the `abinest-plugin` topic.
2. The registry's GitHub App is installed on it, or on all repositories of the organization.
3. It releases with the [shared release workflow](/plugins/releasing), which uploads `plugin.json` next to the archive and checksum.

Nothing else is needed. You do not open a pull request against the registry.

A new release appears in the index after the next nightly run, which is at 03:00 UTC. GitHub may delay scheduled runs. A maintainer can also run the workflow by hand to index it right away.

## What gets checked

Each new release is checked before it is added:

- `plugin.json` is a JSON object with a string `id` and `version`.
- The `version` equals the release tag.
- The release has `<id>-<version>.tgz` and `<id>-<version>.tgz.sha256`.

A release that fails a check is skipped and reported as a warning. It does not stop other releases from being indexed.

## Ids belong to one repository

An `id` belongs to the repository whose release of it was indexed first. A different repository that releases the same `id` later is not indexed, and a warning is reported. When two repositories claim a new id at the same time, the one whose first release of it is oldest wins. Pick a distinctive `id` before you publish.

## Append-only

The nightly run only adds releases. It never removes or changes an entry already in the index, even if you delete the release, archive the repository or remove the topic. An instance can therefore meet an entry whose files no longer download, and treats it as "release unavailable".

To remove a release for good, make it stop qualifying on GitHub (delete the release, remove the topic or archive the repository), then ask a maintainer to run the workflow with **full-rebuild**. Editing `index.json` by hand does not last: the next run adds the release back if it still qualifies.

## The index format

For reference, this is what an instance reads.

```json
{
  "formatVersion": 1,
  "plugins": {
    "hello-plugin": {
      "repository": "abinest/hello-plugin",
      "listing": {
        "version": "0.2.0",
        "icon": "listing/hello-plugin/icon.png",
        "screenshots": [
          "listing/hello-plugin/screenshots/1.png",
          "listing/hello-plugin/screenshots/2.webp"
        ],
        "changelog": "listing/hello-plugin/CHANGELOG.md"
      },
      "releases": [
        {
          "version": "0.2.0",
          "prerelease": false,
          "publishedAt": "2026-11-20T09:15:00Z",
          "manifest": {
            "id": "hello-plugin",
            "version": "0.2.0",
            "engines": { "core": "^0.1.0", "sdk": "^0.1.0" },
            "persona": { "name": "Hello" },
            "storage": true,
            "ui": true
          },
          "assets": {
            "archive": { "name": "hello-plugin-0.2.0.tgz", "url": "https://api.github.com/repos/abinest/hello-plugin/releases/assets/123" },
            "checksum": { "name": "hello-plugin-0.2.0.tgz.sha256", "url": "https://api.github.com/repos/abinest/hello-plugin/releases/assets/124" },
            "manifest": { "name": "plugin.json", "url": "https://api.github.com/repos/abinest/hello-plugin/releases/assets/125" }
          }
        }
      ]
    }
  }
}
```

- `plugins` is keyed by manifest `id` and sorted by id.
- `releases` is sorted by `publishedAt`, newest first. It is not sorted by version, so sort by `version` yourself if you need that.
- `manifest` is the release's `plugin.json`, unchanged, including fields an instance may not know yet.
- `prerelease` is the GitHub release flag at the time the release was indexed.
- `listing` is optional. See [Listing files](#listing-files).

### Listing files

An instance shows a plugin's icon, screenshots and changelog from copies stored in the registry repository itself, next to `index.json`. The indexer takes them from the plugin's newest stable release (`icon.png`, `screenshots/` and `CHANGELOG.md`, see [Packaging](/plugins/packaging#listing-items)) and replaces the previous release's copies.

| Field         | Meaning                                                                          |
| ------------- | -------------------------------------------------------------------------------- |
| `version`     | The release the files belong to. Instances use it to refresh a cached copy.      |
| `icon`        | Path of a PNG, up to 256 KiB.                                                    |
| `screenshots` | Up to eight paths of PNG or WebP images, up to 2 MiB each, in display order.     |
| `changelog`   | Path of a Markdown file, up to 256 KiB.                                          |

- Every path is relative to the root of the registry repository and must start with `listing/<id>/`, where `<id>` is the plugin's id. An instance ignores any other path.
- Every field except `version` is optional. A plugin without a `listing`, or with a malformed one, is still listed and installable; it shows without these files.
- Instances check the type and size of each file when they serve it, so a file that does not meet these limits is not shown.
- The files come from the plugin repository at the release tag. Moving the tag later does not change the stored copies until a full rebuild.

### Downloading an asset

The `url` values are GitHub REST API URLs. For a private repository, download one with a token that can read it and `Accept: application/octet-stream`. GitHub answers with a redirect to the file:

```sh
curl -fsSL \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/octet-stream" \
  -o hello-plugin-0.2.0.tgz \
  https://api.github.com/repos/abinest/hello-plugin/releases/assets/123
```

Verify the archive against the `checksum` asset before using it.

## Installing from the registry

On an instance, an administrator installs a release through the API, and the instance does the download, the checksum check and the validation. See [Plugins](/self-hosting/features/plugins#installing-and-managing).

## For maintainers of the registry

Running the registry needs a GitHub App with read-only **Contents** and **Metadata** permissions, installed on the plugin repositories, and two settings in the registry repository: the App id as the Actions variable `REGISTRY_APP_ID` and a private key as the Actions secret `REGISTRY_APP_PRIVATE_KEY`. The workflow pushes `index.json` straight to the default branch as `github-actions[bot]`, so branch protection must allow that actor to bypass the rules.
