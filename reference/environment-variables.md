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

Storage holds uploaded files, message attachments and avatars. It is always on. `STORAGE_DRIVER` chooses where the bytes go: `fs`, the default, is the local filesystem, and `s3` is an S3-compatible bucket such as MinIO, RustFS or AWS S3. The API never guesses the driver from the other variables.

| Variable         | Default                                 | Description                                                                 |
| ---------------- | --------------------------------------- | --------------------------------------------------------------------------- |
| `STORAGE_DRIVER` | `fs`                                    | `fs` or `s3`. Any other value stops the API at start.                        |
| `STORAGE_DIR`    | `/app/data/storage` in the image        | Used by `fs`. Directory that holds the files. The API creates it, and stops at start if it cannot write to it. A relative path is resolved against the working directory. |

In the images the API runs as user id `1001`, so a host directory mounted for `STORAGE_DIR` must be writable by that user. The Compose and Swarm files keep `/app/data` in the `api-data` volume: a `STORAGE_DIR` outside it needs its own volume, or the files are lost when the container is replaced.

These variables are used by `s3`:

| Variable                    | Default     | Description                                                               |
| --------------------------- | ----------- | ------------------------------------------------------------------------- |
| `STORAGE_ENDPOINT`          | unset       | **Required.** S3 endpoint URL, for example `http://minio:9000`.           |
| `STORAGE_BUCKET`            | unset       | **Required.** The bucket must already exist.                              |
| `STORAGE_ACCESS_KEY_ID`     | unset       | **Required.**                                                             |
| `STORAGE_SECRET_ACCESS_KEY` | unset       | **Required.**                                                             |
| `STORAGE_REGION`            | `us-east-1` | Region name.                                                              |
| `STORAGE_FORCE_PATH_STYLE`  | `true`      | MinIO and RustFS need path-style addressing. Set `false` only for AWS S3. |

Keep the bucket private. Files are always sent through the API, which checks who may read them, so abinest never needs public access to the bucket.

With `fs`, the API ignores the S3 variables. If an endpoint, bucket, access key id or secret is set anyway, it logs a warning at start that names them.

### Changing the driver

Changing `STORAGE_DRIVER` does not copy, move or delete files. Files saved with the previous driver are reported as not found until you copy them. Both drivers use the same names, so a file's path under `STORAGE_DIR` is its key in the bucket. Keep those paths when you copy, and leave out the `.tmp` directory, which holds unfinished uploads.

## Redis and notifications

Notifications are always on. Redis only changes [how they are delivered](/self-hosting/requirements#notification-delivery). Email notifications are a [system setting](/self-hosting/system-settings#email-notifications).

| Variable                   | Default         | Description                                                                              |
| -------------------------- | --------------- | ---------------------------------------------------------------------------------------- |
| `REDIS_URL`                | unset           | Redis connection string. When set, notification deliveries go through a queue with retries. Required by `REALTIME_REDIS_ENABLED`. |
| `NOTIFICATION_QUEUE_NAME`  | `notifications` | Accepted but has no effect: the queue is always named `notifications`.                   |
| `NOTIFICATION_SMS_ENABLED` | `false`         | Adds an SMS delivery to every notification. SMS is not implemented yet: the delivery is only logged and recorded as sent, and no message goes out. |
| `REALTIME_REDIS_ENABLED`   | `false`         | Socket.IO Redis adapter, needed before running more than one API replica. Requires `REDIS_URL`. |

## Voice calls

[Voice calls](/self-hosting/features/calls) are off unless all four variables are set. Setting only some of them stops the API at start, and the error names the missing ones.

| Variable             | Default | Description                                                                                                  |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| `LIVEKIT_URL`        | unset   | Address the API uses to reach LiveKit, for example `http://livekit:7880`. Must start with `http`, `https`, `ws` or `wss`. |
| `LIVEKIT_PUBLIC_URL` | unset   | Address browsers use, normally the panel's address plus `/livekit`, for example `wss://chat.example.com/livekit`. Same schemes. |
| `LIVEKIT_API_KEY`    | unset   | API key shared with the LiveKit server.                                                                      |
| `LIVEKIT_API_SECRET` | unset   | API secret shared with the LiveKit server. Use at least 32 characters.                                       |

The Compose and Swarm files also read these. The API does not.

| Variable                  | Default                          | Description                                                          |
| ------------------------- | -------------------------------- | -------------------------------------------------------------------- |
| `LIVEKIT_IMAGE`           | `livekit/livekit-server:v1.13.11` | LiveKit server image.                                              |
| `LIVEKIT_NODE_CONSTRAINT` | `node.role == manager`           | Swarm only. Placement constraint of the `livekit` service.          |
| `LIVEKIT_CONFIG_NAME`     | `livekit-config-v1`              | Swarm only. Change it after editing `livekit.yaml`.                 |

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

The panel's nginx also forwards `/livekit/` to `livekit:7880`. That target is fixed: the LiveKit service must be reachable as `livekit` on the panel's network. Without it, only `/livekit/` fails.
