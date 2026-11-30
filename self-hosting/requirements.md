# Requirements

abinest runs as one container, the `api` service, which also serves the panel, next to a PostgreSQL database. Uploaded files are kept on its disk unless you choose a bucket. Everything else is optional and switched on per feature.

## What you run

| Component  | Required | Notes                                                                        |
| ---------- | -------- | ---------------------------------------------------------------------------- |
| PostgreSQL | Yes      | Version 16. The API applies its own migrations on start.                     |
| `api`      | Yes      | The application: API, panel and plugin host. Listens on port `3000`.         |
| Redis      | No       | A queue with retries for notification delivery, and the multi-replica realtime adapter. |
| S3 storage | No       | A bucket for uploaded files, instead of the local filesystem. MinIO, RustFS or AWS S3. |
| SMTP       | No       | Mail, and the email notification channel.                                    |
| LiveKit    | No       | The media server for voice calls. Needs HTTPS and open media ports.          |

The browser talks only to this service, with one exception. With [voice calls](/self-hosting/features/calls), call setup goes through the application under `/livekit/`, but call audio goes straight from the browser to LiveKit on TCP `7881` or UDP `7882`.

## Features and what they need

In-app notifications are always on and need nothing besides PostgreSQL. File storage is always on too, on the local filesystem by default. The S3 driver and the realtime adapter are chosen in the environment, and the API refuses to start when a variable they depend on is missing. Mail is switched on in the panel.

| Feature                  | Switched on by                                                   | Also needs                                         |
| ------------------------ | ---------------------------------------------------------------- | -------------------------------------------------- |
| Files in a bucket        | `STORAGE_DRIVER=s3`                                              | An S3-compatible endpoint, bucket and credentials  |
| Mail                     | [Settings > Email](/self-hosting/system-settings#email)          | An SMTP server                                     |
| Email notifications      | [Settings > Notifications](/self-hosting/system-settings#email-notifications) | Mail enabled |
| Notification queue       | `REDIS_URL`                                                      | Redis                                              |
| Realtime across replicas | `REALTIME_REDIS_ENABLED=true`                                    | `REDIS_URL`                                        |
| [Voice calls](/self-hosting/features/calls) | All three `LIVEKIT_*` variables                    | A LiveKit server, HTTPS, TCP `7881` and UDP `7882` |

See [Environment variables](/reference/environment-variables) and [System settings](/self-hosting/system-settings) for every setting.

## Notification delivery

Every notification appears in the recipient's inbox. With [email notifications](/self-hosting/system-settings#email-notifications) on, it is also emailed. `REDIS_URL` decides who does the delivering:

|                                  | With `REDIS_URL`                            | Without                                        |
| -------------------------------- | ------------------------------------------- | ---------------------------------------------- |
| A delivery fails                 | Tried three times in total, with a growing delay. | Tried once.                              |
| The API restarts before sending  | The job waits in Redis, as long as Redis keeps its data. | The email is not sent. The notification stays in the inbox. |
| A notification goes to many people | Each API process sends one delivery at a time. | Emails are sent at the same time, without a limit. |

Use Redis in production if you rely on notification email. Without it, mentioning everyone in a large room can open more SMTP connections at once than your mail server accepts.

## Host

- Docker Engine with Compose v2 for a [single host](/self-hosting/docker-compose), or a Docker Swarm for the [Swarm stack](/self-hosting/docker-swarm).
- Enough memory for the limit the Swarm stack ships with: 512 MB for the `api` service. Treat it as a starting point, since every installed plugin runs in its own worker thread inside that process.
- A way to terminate TLS in front of abinest, such as a reverse proxy or your platform's ingress. It must forward WebSocket upgrades to port `3000`. Voice calls require TLS: browsers allow the microphone only over HTTPS or on `localhost`.
- For voice calls, TCP `7881` and UDP `7882` open to your users.

## One API replica

Run a single `api` replica. Plugins installed from the registry are written to the container's own disk and launched by that process, so a second replica would not see them. Scaling the API needs a shared plugin store, which abinest does not provide yet. Uploaded files have the same limit with the `fs` driver: more than one replica needs [`STORAGE_DRIVER=s3`](/reference/environment-variables#storage) or a volume that every replica shares.
