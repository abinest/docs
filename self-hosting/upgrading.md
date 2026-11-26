# Upgrading

Upgrading means running newer API and panel images. The API applies database migrations itself when it starts, so there is no separate migration step.

## Knowing when a release is out

Admins see a banner at the top of the panel when a newer stable release is available. It names the new and the running version and links to the release notes. Each admin can dismiss it, and it stays hidden for that version until a newer one comes out. The banner only informs: upgrading is still the steps below.

The API checks GitHub at most once a day and only after an admin opens the panel. To turn the check off, for example on an air-gapped server, switch off **Check for updates** under [Settings > General](/self-hosting/system-settings#updates).

## Upgrading to 0.2

0.2 moves several settings from environment variables to the [System settings](/self-hosting/system-settings) page. **This is a breaking change.** The API no longer reads the old variables. It does not import their values and does not warn you about them: after the upgrade every moved setting has its default until an administrator saves it.

That means:

- **Mail stops** until you set it up again, and so does notification email.
- **A private plugin registry stops working** until you enter the repository and token again. The default is `abinest/plugin-registry` without a token.
- **The update check is on**, even if you had turned it off. On an air-gapped server or a fork, turn it off again.
- **Sessions** go back to a lifetime of 7 days and an idle timeout of 12 hours, if you had changed them.
- **Notifications are on**, even if you had `NOTIFICATION_ENABLED=false`. Notifications from before the upgrade are not created after the fact.

To upgrade:

1. Write down the current values of the [removed variables](#removed-variables) that you have set.
2. Download the new `docker-compose.yml` or `stack.yml` ([Docker Compose](/self-hosting/docker-compose#download-the-files), [Docker Swarm](/self-hosting/docker-swarm#download-the-files)) and carry over your own changes. The old file does not pass `SETTINGS_ENCRYPTION_KEY` to the API.
3. Add `SETTINGS_ENCRYPTION_KEY` to `.env` if you use an SMTP password or a registry token. See [The settings key](/self-hosting/system-settings#the-settings-key).
4. Upgrade as described below. The database migration creates the settings table.
5. Sign in as an administrator, open **Settings** and enter your values. Send a test email if you use mail.

Keep the old variables in `.env` until you are sure you will not [roll back](#rolling-back): an older image still needs them, together with the old Compose or stack file.

If `REDIS_URL` is set, notification delivery now goes through the Redis queue, also when you only set it for the realtime adapter.

### Removed variables

| Removed variable                    | Now set in                                              |
| ----------------------------------- | ------------------------------------------------------- |
| `SESSION_TTL_DAYS`                  | Settings > General                                      |
| `SESSION_IDLE_HOURS`                | Settings > General                                      |
| `STORAGE_PRESIGN_EXPIRES_SECONDS`   | Nowhere. abinest does not use presigned URLs.           |
| `MAIL_APP_NAME`                     | Settings > General, as the application name             |
| `MAIL_ENABLED`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | Settings > Email |
| `NOTIFICATION_EMAIL_ENABLED`        | Settings > Notifications                                |
| `NOTIFICATION_ENABLED`              | Nowhere. Notifications are always on.                   |
| `PLUGIN_REGISTRY_REPO`, `PLUGIN_REGISTRY_TOKEN`, `PLUGIN_REGISTRY_CACHE_TTL_SECONDS` | Settings > Plugins |
| `UPDATE_CHECK_ENABLED`              | Settings > General                                      |

`MAIL_PORT` used to default to `1025`. The setting defaults to `587`.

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
