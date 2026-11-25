# Environment variables

The API reads its configuration from environment variables and validates all of them when it starts. If any value is invalid or a required one is missing, it stops and lists every problem.

Empty values count as unset. Boolean flags accept only `true` or `false`.

## Core

| Variable    | Default                                | Description                                                                 |
| ----------- | -------------------------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`  | `development`                          | `development`, `test` or `production`. The images set `production`.         |
| `PORT`      | `3000`                                 | Port the API listens on.                                                    |
| `LOG_LEVEL` | `info` in production, `debug` otherwise | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`.             |

## Database

| Variable       | Default | Description                                                                              |
| -------------- | ------- | ---------------------------------------------------------------------------------------- |
| `DATABASE_URL` | none    | **Required.** PostgreSQL connection string, for example `postgresql://user:pass@host:5432/abinest?schema=public`. |

## Authentication

| Variable             | Default | Description                                                                                         |
| -------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| `JWT_ACCESS_SECRET`  | none    | **Required.** At least 32 characters. Secret used to sign CSRF cookies.                             |
| `SESSION_TTL_DAYS`   | `7`     | Maximum lifetime of a session, in days.                                                             |
| `SESSION_IDLE_HOURS` | `12`    | A session ends after this many hours without activity.                                             |
| `ADMIN_EMAIL`        | unset   | Address of the first administrator. Required with `ADMIN_PASSWORD` when the database has no users.  |
| `ADMIN_PASSWORD`     | unset   | Password of the first administrator, 8 to 128 characters. See [First admin](/self-hosting/first-admin). |
| `CORS_ORIGINS`       | empty   | Comma-separated browser origins. **Must list at least one origin when `NODE_ENV=production`.**      |

## Storage

Off by default. When `STORAGE_ENABLED=true`, the endpoint, key pair and bucket are required.

| Variable                          | Default     | Description                                                                         |
| --------------------------------- | ----------- | ----------------------------------------------------------------------------------- |
| `STORAGE_ENABLED`                 | `false`     | Turns on file storage.                                                              |
| `STORAGE_ENDPOINT`                | unset       | S3 endpoint URL, for example `http://minio:9000`. Required when enabled.            |
| `STORAGE_REGION`                  | `us-east-1` | Region name.                                                                        |
| `STORAGE_ACCESS_KEY_ID`           | unset       | Required when enabled.                                                              |
| `STORAGE_SECRET_ACCESS_KEY`       | unset       | Required when enabled.                                                              |
| `STORAGE_BUCKET`                  | unset       | Required when enabled.                                                              |
| `STORAGE_FORCE_PATH_STYLE`        | `true`      | MinIO and RustFS need path-style addressing. Set `false` only for AWS S3.           |
| `STORAGE_PUBLIC_URL`              | unset       | Public or CDN base URL for direct object links. Leave unset if the bucket is private. |
| `STORAGE_PRESIGN_EXPIRES_SECONDS` | `900`       | Lifetime of presigned upload and download URLs.                                     |

## Mail

Off by default. When `MAIL_ENABLED=true`, `MAIL_HOST` is required.

| Variable        | Default                        | Description                                                        |
| --------------- | ------------------------------ | ------------------------------------------------------------------ |
| `MAIL_ENABLED`  | `false`                        | Turns on the SMTP transport.                                       |
| `MAIL_HOST`     | unset                          | SMTP host. Required when enabled.                                  |
| `MAIL_PORT`     | `1025`                         | SMTP port. Use `587` or `465` for most real servers.               |
| `MAIL_SECURE`   | `false`                        | Use TLS from the first byte of the connection.                     |
| `MAIL_USER`     | empty                          | Leave empty for relays that do not authenticate.                   |
| `MAIL_PASSWORD` | empty                          | SMTP password.                                                     |
| `MAIL_FROM`     | `abinest <noreply@localhost>`  | Sender, optionally as `Display Name <address>`.                    |
| `MAIL_APP_NAME` | `abinest`                      | Product name used in mail templates.                               |

## Redis and notifications

| Variable                     | Default         | Description                                                                              |
| ---------------------------- | --------------- | ---------------------------------------------------------------------------------------- |
| `REDIS_URL`                  | unset           | Redis connection string. Required by the two features below.                             |
| `NOTIFICATION_ENABLED`       | `false`         | Turns on the notification queue and worker. Requires `REDIS_URL`.                        |
| `NOTIFICATION_QUEUE_NAME`    | `notifications` | Name of the queue.                                                                       |
| `NOTIFICATION_EMAIL_ENABLED` | `false`         | Sends notifications by email. Requires `NOTIFICATION_ENABLED` and `MAIL_ENABLED`.        |
| `NOTIFICATION_SMS_ENABLED`   | `false`         | SMS channel flag. Requires `NOTIFICATION_ENABLED`.                                       |
| `REALTIME_REDIS_ENABLED`     | `false`         | Socket.IO Redis adapter, needed before running more than one API replica. Requires `REDIS_URL`. |

## Plugins

| Variable                            | Default                       | Description                                                                                       |
| ----------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------- |
| `PLUGINS_DIR`                       | `/app/data/plugins` in the image | Directory holding installed plugins. Must be writable. Boot fails if it is not.                |
| `PLUGIN_REGISTRY_REPO`              | `abinest/plugin-registry`     | GitHub repository, as `<owner>/<name>`, whose default branch holds `index.json`.                  |
| `PLUGIN_REGISTRY_TOKEN`             | unset                         | GitHub token with read access to the registry and plugin repositories. Only sent to `api.github.com`. |
| `PLUGIN_REGISTRY_CACHE_TTL_SECONDS` | `300`                         | How long the registry index is cached. `0` disables the cache.                                    |
| `PLUGINS_WATCH`                     | on in development, off otherwise | Reload a plugin when its build output changes. Meant for plugin development.                  |
| `PLUGIN_START_TIMEOUT_MS`           | `30000`                       | Time a plugin gets to start.                                                                      |
| `PLUGIN_STOP_TIMEOUT_MS`            | `5000`                        | Time a plugin gets to stop.                                                                       |
| `PLUGIN_INVOKE_TIMEOUT_MS`          | `10000`                       | Time a plugin route has to answer before the request fails with `504`.                            |
| `PLUGIN_PING_INTERVAL_MS`           | `5000`                        | How often each plugin worker is pinged.                                                           |
| `PLUGIN_PING_MAX_MISSES`            | `3`                           | Unanswered pings before the worker is terminated.                                                 |
| `PLUGIN_WORKER_MAX_OLD_GEN_MB`      | `256`                         | Heap limit per plugin worker, in megabytes.                                                       |

## Update check

| Variable               | Default | Description                                                                                                  |
| ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| `UPDATE_CHECK_ENABLED` | `true`  | Show admins a panel banner when a newer stable abinest release exists. Set `false` for air-gapped installs or forks. |

With the check on, the API asks `api.github.com` for the latest release of `abinest/abinest`. It only does this when an admin opens the panel, at most once a day per API replica, and waits 15 minutes before retrying after a failure. The request carries no token and no instance or usage data. The API never checks when `NODE_ENV=development` or when it runs a snapshot or prerelease build.

## Container

These are read by the container entrypoints, not by the API's validation.

| Variable                           | Image | Default                 | Description                                                                          |
| ---------------------------------- | ----- | ----------------------- | ------------------------------------------------------------------------------------ |
| `skip_migration` / `SKIP_MIGRATION` | api   | `false`                 | `true` skips the database migrations that normally run before the API starts.        |
| `API_BASE_URL`                     | panel | `/api/v1`               | API base URL the browser uses. Keep the default to stay on the same origin.          |
| `API_PROXY_TARGET`                 | panel | `http://api:3000`       | Where nginx forwards `/api` and `/socket.io`.                                        |
| `APP_ENV`                          | panel | `production`            | Environment name exposed to the browser.                                             |
