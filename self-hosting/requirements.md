# Requirements

abinest runs as two containers, an API and a panel, next to a PostgreSQL database. Everything else is optional and switched on per feature.

## What you run

| Component  | Required | Notes                                                                        |
| ---------- | -------- | ---------------------------------------------------------------------------- |
| PostgreSQL | Yes      | Version 16. The API applies its own migrations on start.                     |
| `api`      | Yes      | The NestJS API and plugin host. Listens on port `3000` inside the container. |
| `panel`    | Yes      | The web app, served by nginx on port `8080`.                                 |
| Redis      | No       | Notifications and the multi-replica realtime adapter.                        |
| S3 storage | No       | File attachments. MinIO, RustFS or AWS S3.                                   |
| SMTP       | No       | Mail, and the email notification channel.                                    |

The browser only talks to the panel. nginx in the panel container proxies `/api` and `/socket.io` to the API, so the API does not need its own public address.

## Features and what they need

Storage, mail and notifications are off by default. Each one is a flag, and the API refuses to start when a flag is on and a variable it depends on is missing.

| Feature                  | Flag                                         | Also needs                                                  |
| ------------------------ | -------------------------------------------- | ----------------------------------------------------------- |
| File attachments         | `STORAGE_ENABLED=true`                       | An S3-compatible endpoint, bucket and credentials           |
| Mail                     | `MAIL_ENABLED=true`                          | `MAIL_HOST`                                                 |
| Notifications            | `NOTIFICATION_ENABLED=true`                  | `REDIS_URL`                                                 |
| Email notifications      | `NOTIFICATION_EMAIL_ENABLED=true`            | `NOTIFICATION_ENABLED=true` and `MAIL_ENABLED=true`         |
| Realtime across replicas | `REALTIME_REDIS_ENABLED=true`                | `REDIS_URL`                                                 |

See [Environment variables](/reference/environment-variables) for every setting.

## Host

- Docker Engine with Compose v2 for a [single host](/self-hosting/docker-compose), or a Docker Swarm for the [Swarm stack](/self-hosting/docker-swarm).
- Enough memory for the limits the Swarm stack ships with: 512 MB for the API and 128 MB for the panel. Treat them as a starting point, since every installed plugin runs in its own worker thread inside the API process.
- A way to terminate TLS in front of the panel, such as a reverse proxy or your platform's ingress.

## One API replica

Run a single `api` replica. Plugins installed from the registry are written to the container's own disk and launched by that process, so a second replica would not see them. Scaling the API needs a shared plugin store, which abinest does not provide yet.
