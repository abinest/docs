# Upgrading

Upgrading means running newer API and panel images. The API applies database migrations itself when it starts, so there is no separate migration step.

## Knowing when a release is out

Admins see a banner at the top of the panel when a newer stable release is available. It names the new and the running version and links to the release notes. Each admin can dismiss it, and it stays hidden for that version until a newer one comes out. The banner only informs: upgrading is still the steps below.

The API checks GitHub at most once a day and only after an admin opens the panel. To turn the check off, for example on an air-gapped server, set `UPDATE_CHECK_ENABLED=false`. See [Environment variables](/reference/environment-variables#update-check).

## Before you upgrade

1. Back up the database. Migrations run automatically and a rollback to an older image does not undo them.
2. Read the release notes for every version between yours and the target.
3. Check your plugins. Each plugin declares which API and SDK versions it supports. After the upgrade, a plugin whose range no longer matches is not started. Look for a newer release of it first.

## Docker Compose

Set the new image references in `.env`, then pull and recreate:

```sh
docker compose pull
docker compose up -d
```

Compose recreates `api` and `panel` and leaves the database and volumes alone. Follow the API log until it reports that it started:

```sh
docker compose logs -f api
```

## Docker Swarm

Set the new `API_IMAGE` and `PANEL_IMAGE` in `.env`, then deploy again with the same command as the first time:

```sh
docker compose --env-file .env -f stack.yml config | docker stack deploy -c - abinest
```

Swarm starts the new task before it stops the old one, and rolls back by itself if the update fails.

## What happens on start

1. The API container runs pending migrations with `prisma migrate deploy`, then starts the API.
2. If a migration fails, the container exits and does not start the API.
3. Plugins are discovered and started. Ones that no longer match the new versions are skipped with a warning, and their install record is kept.

To skip migrations, set `skip_migration=true`. Only do this when you run them some other way, for example if you scale the API.

## Rolling back

Pointing the image references back at the old version restores the application. It does not restore the database. If the newer version applied migrations, restore the backup from before the upgrade as well.

A skipped plugin needs no action when you roll back: it starts again once its range matches.
