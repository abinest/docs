# Upgrading

Upgrading means running a newer abinest image. The API applies database migrations itself when it starts, so there is no separate migration step.

## Knowing when a release is out

Admins see a banner at the top of the panel when a newer stable release is available. It names the new and the running version and links to the release notes. Each admin can dismiss it, and it stays hidden for that version until a newer one comes out. The banner only informs: upgrading is still the steps below.

The API checks GitHub at most once a day and only after an admin opens the panel. To turn the check off, for example on an air-gapped server, switch off **Check for updates** under [Settings > General](/self-hosting/system-settings#updates).

## Upgrading to 0.3

### Plugins

0.3 changes how a plugin's version range is checked. Only the lowest version in the range counts, and the upper bound is ignored. A plugin made for 0.2, for example one that declares `^0.2.0`, keeps running.

**This is a breaking change** for a plugin whose `engines.core` allows a version older than `0.2.0`, such as `*`, `<1.0.0` or `>=0.1.0`. It is no longer started. Install a newer release of the plugin, or see [how to find stopped plugins](/self-hosting/features/plugins#finding-stopped-plugins-after-an-upgrade).

Plugins can now declare `engines.abinest` in place of `engines.core` and `engines.sdk`. The API logs a warning for each plugin that still uses the [old keys](/self-hosting/features/plugins#plugins-with-the-old-keys). You do not need to act on it. `engines.sdk` is no longer checked, so it cannot stop a plugin.

A plugin release that declares `engines.abinest` does not run on 0.2. Keep that in mind if you may [roll back](#rolling-back).

## Upgrading to 0.2

0.2 changes [how abinest is deployed](#one-image-and-one-port): one image replaces two. By default [every file type can be uploaded](#file-uploads). It also moves several settings from environment variables to the [System settings](/self-hosting/system-settings) page, and [renames the server secret](#the-server-secret). **All four are breaking changes.** The API no longer reads the old variables. It does not import their values and does not warn you about them: after the upgrade every moved setting has its default until an administrator saves it.

That means:

- **Mail stops** until you set it up again, and so does notification email.
- **A private plugin registry stops working** until you enter the repository and token again. The default is `abinest/plugin-registry` without a token.
- **The update check is on**, even if you had turned it off. On an air-gapped server or a fork, turn it off again.
- **Sessions** go back to a lifetime of 7 days and an idle timeout of 12 hours, if you had changed them.
- **Notifications are on**, even if you had `NOTIFICATION_ENABLED=false`. Notifications from before the upgrade are not created after the fact.
- **File storage is always on and uses the local filesystem**, even if you used a bucket. To keep the bucket, set `STORAGE_DRIVER=s3`. See [File storage](#file-storage).

To upgrade:

1. Write down the current values of the [removed variables](#removed-variables) that you have set.
2. Download the new `docker-compose.yml` or `stack.yml` ([Docker Compose](/self-hosting/docker-compose#download-the-files), [Docker Swarm](/self-hosting/docker-swarm#download-the-files)) and the matching new env example, and carry over your own changes. Follow [One image and one port](#one-image-and-one-port) for the image, port and proxy changes. The old file does not pass `APP_SECRET` or `STORAGE_DRIVER` to the API.
3. Add `APP_SECRET` to `.env`. See [The server secret](#the-server-secret).
4. If you used a bucket (`STORAGE_ENABLED=true`), add `STORAGE_DRIVER=s3` to `.env` before you upgrade.
5. Upgrade as described below, and remove the old `panel` service when you do. The database migration creates the settings table.
6. Sign in as an administrator, open **Settings** and enter your values. Send a test email if you use mail.

Keep the old variables in `.env` until you are sure you will not [roll back](#rolling-back): an older image still needs them, together with the old Compose or stack file.

If `REDIS_URL` is set, notification delivery now goes through the Redis queue, also when you only set it for the realtime adapter.

### The server secret

0.2 renames `JWT_ACCESS_SECRET` to `APP_SECRET`. **This is a breaking change:** the old name is not read, and the API does not start without `APP_SECRET`.

- You can copy the old value. If it is still the placeholder from the example file, or shorter than 32 characters, generate a new one with `openssl rand -base64 48`.
- The same secret now also encrypts the SMTP password and the plugin registry token. See [Changing APP_SECRET](/reference/environment-variables#changing-app-secret).
- Reload panel tabs that were open during the upgrade. Users stay signed in.
- If you ran a pre-release build with `SETTINGS_ENCRYPTION_KEY`, remove it and enter the SMTP password and the registry token again.

### One image and one port

In 0.1 abinest ran as two services: the API, and a panel served by nginx. In 0.2 the API serves the panel itself. **This is a breaking change.**

| 0.1 | 0.2 |
| --- | --- |
| Two images, `api` and `panel` | One image, `abinest` |
| `API_IMAGE` and `PANEL_IMAGE` | `ABINEST_IMAGE` |
| Services `api` and `panel` | One service, `api` |
| People open port `8080` | People open port `3000` |

`PANEL_PORT`, `PANEL_API_BASE_URL`, `PANEL_API_PROXY_TARGET`, `API_BASE_URL`, `API_PROXY_TARGET` and `APP_ENV` are no longer used. The panel can no longer be hosted apart from the API: it always calls the address that served it.

Besides the steps above:

1. Set `ABINEST_IMAGE` and remove the variables listed above.
2. Point your reverse proxy or domain at port `3000` of the `api` service. It must forward WebSocket upgrades. Without a reverse proxy, people open port `3000`. Change `CORS_ORIGINS` if it names the old address.
3. Remove the old `panel` service when you redeploy: `docker compose up -d --remove-orphans`, with the `--env-file` and `-f` options you normally use, or `docker stack deploy --prune -c stack.yml abinest`.

Updating or restarting abinest can now interrupt [voice calls](/self-hosting/features/calls) in progress. A panel tab left open across a later upgrade loads the new version when it can no longer load a part of the old one. Tabs opened before this upgrade need a manual reload.

### File storage

0.2 replaces the `STORAGE_ENABLED` switch with a choice of [storage driver](/reference/environment-variables#storage). Uploads, attachments and avatars now work on every instance.

| Your setup before the upgrade | What to do |
| ----------------------------- | ---------- |
| A bucket, with `STORAGE_ENABLED=true` | Set `STORAGE_DRIVER=s3` and keep the other S3 variables. Files already in the bucket keep working. |
| Storage off | Nothing. Files are saved in the `api-data` volume. [Back it up](#before-you-upgrade) from now on. On a Swarm with several nodes, also read [what the stack does](/self-hosting/docker-swarm#what-the-stack-does). |

If you used a bucket and leave out `STORAGE_DRIVER=s3`, the API still starts. It saves new files to the local filesystem, files in the bucket are reported as not found, and the log has a warning that names the unused S3 variables. Files uploaded in that state stay on the filesystem when you switch to `s3`, so [copy them to the bucket](/reference/environment-variables#changing-the-driver).

abinest does not need a public bucket. If you allowed anonymous reads for `STORAGE_PUBLIC_URL`, remove that bucket policy.

### File uploads

0.1 accepted only JPEG, PNG, GIF and WebP images, PDF, plain text, `.docx` and `.xlsx` files, up to 10 MiB. **This is a breaking change:** after the upgrade **every file type is accepted**, including programs. The maximum size stays 10 MiB, and a message has no limit on the number of files.

If people you do not fully trust can sign in, open [Settings > Files](/self-hosting/system-settings#files) right after the upgrade and list the extensions you allow. The same tab changes the maximum size and limits the files per message.

Also:

- Only JPEG, PNG, GIF and WebP files are shown in the browser. Everything else, including PDF, is downloaded.
- The type of a new attachment comes from its file extension. Files uploaded before the upgrade keep their stored type.
- Check that your reverse proxy [accepts uploads of this size](/self-hosting/requirements#upload-size-and-your-reverse-proxy).
- An upload that is too large is now answered with `422` and `FILE_TOO_LARGE`, not `413`. A type that is not allowed is `FILE_TYPE_NOT_ALLOWED`, and too many files on a message is `TOO_MANY_ATTACHMENTS`. API clients that expect other responses need updating.

The database does not change for this.

### Voice calls

0.2 adds [voice calls](/self-hosting/features/calls). They stay **off** until you set the three `LIVEKIT_*` variables, so nothing changes if you skip them. The database migration creates the call tables and adds one column to messages; existing data is not changed.

- **Docker Compose:** the new `docker-compose.yml` adds a `livekit` service that starts only with `--profile calls`. To use calls, also download [livekit.yaml](/self-hosting/compose/livekit.yaml).
- **Docker Swarm:** the new `stack.yml` **always** contains a `livekit` service and reads [livekit.yaml](/self-hosting/swarm/livekit.yaml) from the same directory. Either download it and [set up calls](/self-hosting/features/calls#docker-swarm), or delete the `livekit` service and the `configs` block before you deploy. The deploy command has [changed](#docker-swarm) too.
- **Your own reverse proxy:** it must forward WebSocket upgrades on `/livekit/` too. abinest forwards that path to LiveKit itself.

### Access settings

0.2 adds [access settings](/self-hosting/system-settings#access) for sign-up, email domains, project creation and join link duration. **Their defaults keep the 0.1 behaviour:** anyone can sign up with any email address, every user can create projects and join links can last without limit. You do not need to do anything, and there is no database migration or new environment variable for them.

If you restrict them and later roll back to 0.1, **the restrictions no longer apply**. Join links that only the duration limit had expired work again.

### Passwords and email addresses

0.2 adds a [password policy](/self-hosting/features/password-policy), [email verification and password reset](/self-hosting/features/email-verification). The database migrations run on start.

- **Passwords expire after 90 days by default.** Each password counts as changed at the moment of the upgrade, so everyone who has not changed theirs by then must do so on the same day. Set the expiry to **Never** under **Settings** > **Security** after the upgrade if you do not want that.
- **Every existing user becomes verified.** Nobody is asked for a code, also if you turn email verification on afterwards. Email verification is off by default.
- **Password reset** is offered on the sign-in page as soon as mail is enabled.
- **This is a breaking change for API clients:** `POST /api/v1/auth/change-password` is now `POST /api/v1/auth/password/change`.

### Sign-in limits

0.2 limits [failed sign-ins, sign-ups and password changes](/self-hosting/features/sign-in-protection). **The limits are on right after the upgrade**, with their defaults. Requests over a limit get `429` with `RATE_LIMITED`, so scripts that sign in or register in bulk need to wait as long as `Retry-After` says.

The IP limits need abinest to see each person's address. Before you upgrade, check your [setup](/self-hosting/features/sign-in-protection#client-addresses): without a reverse proxy the address can be forged, and behind two proxies or Swarm's ingress network many people share it.

### Removed variables

| Removed variable                    | Now set in                                              |
| ----------------------------------- | ------------------------------------------------------- |
| `JWT_ACCESS_SECRET`                 | Renamed to `APP_SECRET`                                 |
| `SETTINGS_ENCRYPTION_KEY`           | Nowhere. Only pre-release builds had it; `APP_SECRET` replaces it. |
| `SESSION_TTL_DAYS`                  | Settings > Security                                            |
| `SESSION_IDLE_HOURS`                | Settings > Security                                            |
| `STORAGE_PRESIGN_EXPIRES_SECONDS`   | Nowhere. abinest does not use presigned URLs.           |
| `STORAGE_ENABLED`                   | Nowhere. Storage is always on; `STORAGE_DRIVER` chooses the backend. |
| `STORAGE_PUBLIC_URL`                | Nowhere. abinest does not create public file links.     |
| `MAIL_APP_NAME`                     | Settings > General, as the app name                     |
| `MAIL_ENABLED`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | Settings > Email |
| `NOTIFICATION_EMAIL_ENABLED`        | Settings > Notifications                                |
| `NOTIFICATION_ENABLED`              | Nowhere. Notifications are always on.                   |
| `PLUGIN_REGISTRY_REPO`, `PLUGIN_REGISTRY_TOKEN`, `PLUGIN_REGISTRY_CACHE_TTL_SECONDS` | Settings > Plugins |
| `UPDATE_CHECK_ENABLED`              | Settings > General                                      |

`MAIL_PORT` used to default to `1025`. The setting defaults to `587`.

## Before you upgrade

1. Back up the database. Migrations run automatically and a rollback to an older image does not undo them. Back up uploaded files at the same time: the `api-data` volume with the `fs` driver, or the bucket with `s3`.
2. Read the release notes for every version between yours and the target.
3. Check your plugins. A plugin stops after the upgrade only when the target release no longer supports the version it declares. The release notes say when that is the case. Look for a newer release of the plugin first. See [Compatibility](/self-hosting/features/plugins#compatibility).
4. Decide about password expiry when you upgrade to 0.2. Passwords expire 90 days after the upgrade by default, so everyone who has not changed theirs by then must do so on the same day. See [Passwords and email addresses](#passwords-and-email-addresses).
5. Know that the upgrade to 0.2 marks every existing user as verified, so nobody is asked for a code, even if you turn [email verification](/self-hosting/features/email-verification) on afterwards.
6. Check that your reverse proxy passes on the client's address. See [Sign-in limits](#sign-in-limits).

## Docker Compose

Set the new `ABINEST_IMAGE` in `.env`, then pull and recreate:

```sh
docker compose pull
docker compose up -d
```

Compose recreates `api` and leaves the database and volumes alone. When you upgrade from 0.1, add `--remove-orphans` to `docker compose up -d` to remove the old `panel` service. Follow the API log until it reports that it started:

```sh
docker compose logs -f api
```

## Docker Swarm

Set the new `ABINEST_IMAGE` in `.env`, then [deploy](/self-hosting/docker-swarm#deploy) again. When you upgrade from 0.1, add `--prune` to `docker stack deploy` to remove the old `panel` service:

```sh
set -a; . ./.env; set +a
docker stack deploy -c stack.yml abinest
```

Swarm starts the new task before it stops the old one, and rolls back by itself if the update fails.

## What happens on start

1. The API container runs pending migrations with `prisma migrate deploy`, then starts the API.
2. If a migration fails, the container exits and does not start the API.
3. Plugins are discovered and started. Ones that are not [compatible](/self-hosting/features/plugins#compatibility) with the new version are skipped with an error in the log, and their install record is kept.

To skip migrations, set `skip_migration=true`. Only do this when you run them some other way, for example if you scale the API.

## Rolling back

Pointing the image references back at the old version restores the application. It does not restore the database. If the newer version applied migrations, restore the backup from before the upgrade as well.

To return to 0.1, also restore the old Compose or stack file, both 0.1 images and their variables, and point your proxy back at the panel's port.

0.1 reads files only from a bucket, with `STORAGE_ENABLED=true`. Files that 0.2 saved to the local filesystem are not available after a rollback to 0.1.

::: danger Files uploaded after the upgrade
0.2 accepts file types that 0.1 refused. 0.1 shows every file with an image type in the browser instead of downloading it, including SVG, which can contain script that runs with the access of whoever opens it. If people you do not trust could upload while you ran 0.2, delete the rooms that hold such files before you roll back, or stay on 0.2.
:::

A pre-release build from before the [sign-in limits](#sign-in-limits) cannot read Security settings saved after them. It uses the defaults for the whole tab, so email verification is off and the session and password settings are the default ones, until you save them again.

A plugin that the newer version skipped needs no action when you roll back: it starts again when the older version accepts its range.

A plugin that declares `engines.abinest` does not run after a rollback to 0.2, which cannot read that key. This includes a plugin that you updated to such a release while you ran 0.3. It runs again when you return to 0.3.
