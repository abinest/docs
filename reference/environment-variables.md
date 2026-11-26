# Environment variables

The API reads its configuration from environment variables and validates all of them when it starts. If any value is invalid or a required one is missing, it stops and lists every problem.

Empty values count as unset. Boolean flags accept only `true` or `false`.

Mail, session lifetimes, the plugin registry and the update check are not environment variables. Administrators set them in the panel: see [System settings](/self-hosting/system-settings). The API ignores the variables that [used to configure them](/self-hosting/upgrading#removed-variables).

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
| `SETTINGS_ENCRYPTION_KEY` | unset | At least 32 characters. Encrypts the secret [system settings](/self-hosting/system-settings#the-settings-key). Without it they cannot be saved. |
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

## Redis and notifications

Notifications are always on. Redis only changes [how they are delivered](/self-hosting/requirements#notification-delivery). Email notifications are a [system setting](/self-hosting/system-settings#email-notifications).

| Variable                   | Default         | Description                                                                              |
| -------------------------- | --------------- | ---------------------------------------------------------------------------------------- |
| `REDIS_URL`                | unset           | Redis connection string. When set, notification deliveries go through a queue with retries. Required by `REALTIME_REDIS_ENABLED`. |
| `NOTIFICATION_QUEUE_NAME`  | `notifications` | Accepted but has no effect: the queue is always named `notifications`.                   |
| `NOTIFICATION_SMS_ENABLED` | `false`         | Adds an SMS delivery to every notification. SMS is not implemented yet: the delivery is only logged and recorded as sent, and no message goes out. |
| `REALTIME_REDIS_ENABLED`   | `false`         | Socket.IO Redis adapter, needed before running more than one API replica. Requires `REDIS_URL`. |

## Plugins

| Variable                            | Default                       | Description                                                                                       |
| ----------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------- |
| `PLUGINS_DIR`                       | `/app/data/plugins` in the image | Directory holding installed plugins. Must be writable. Boot fails if it is not.                |
| `PLUGINS_WATCH`                     | on in development, off otherwise | Reload a plugin when its build output changes. Meant for plugin development.                  |
| `PLUGIN_START_TIMEOUT_MS`           | `30000`                       | Time a plugin gets to start.                                                                      |
| `PLUGIN_STOP_TIMEOUT_MS`            | `5000`                        | Time a plugin gets to stop.                                                                       |
| `PLUGIN_INVOKE_TIMEOUT_MS`          | `10000`                       | Time a plugin route has to answer before the request fails with `504`.                            |
| `PLUGIN_PING_INTERVAL_MS`           | `5000`                        | How often each plugin worker is pinged.                                                           |
| `PLUGIN_PING_MAX_MISSES`            | `3`                           | Unanswered pings before the worker is terminated.                                                 |
| `PLUGIN_WORKER_MAX_OLD_GEN_MB`      | `256`                         | Heap limit per plugin worker, in megabytes.                                                       |

## Container

These are read by the container entrypoints, not by the API's validation.

| Variable                           | Image | Default                 | Description                                                                          |
| ---------------------------------- | ----- | ----------------------- | ------------------------------------------------------------------------------------ |
| `skip_migration` / `SKIP_MIGRATION` | api   | `false`                 | `true` skips the database migrations that normally run before the API starts.        |
| `API_BASE_URL`                     | panel | `/api/v1`               | API base URL the browser uses. Keep the default to stay on the same origin.          |
| `API_PROXY_TARGET`                 | panel | `http://api:3000`       | Where nginx forwards `/api` and `/socket.io`.                                        |
| `APP_ENV`                          | panel | `production`            | Environment name exposed to the browser.                                             |
