# Requirements

abinest runs as one container, the `api` service, which also serves the panel, next to a PostgreSQL database. Uploaded files are kept on its disk unless you choose a bucket. Everything else is optional and switched on per feature.

## What you run

| Component  | Required | Notes                                                                        |
| ---------- | -------- | ---------------------------------------------------------------------------- |
| PostgreSQL | Yes      | Version 16. The API applies its own migrations on start.                     |
| `api`      | Yes      | The application: API, panel and plugin host. Listens on port `3000`.         |
| Redis      | No       | A queue with retries for notification delivery, [sign-in limit](/self-hosting/features/sign-in-protection) counters that survive a restart, and the multi-replica realtime adapter. |
| S3 storage | No       | A bucket for uploaded files, instead of the local filesystem. MinIO, RustFS or AWS S3. |
| SMTP       | No       | Mail, and the email notification channel.                                    |
| LiveKit    | No       | The media server for voice calls. Needs HTTPS and open media ports.          |

The browser talks only to this service, with one exception. With [voice calls](/self-hosting/features/calls), call setup goes through the application under `/livekit/`, but call audio, video and shared screens go straight from the browser to LiveKit on TCP `7881` or UDP `7882`.

## Features and what they need

In-app notifications are always on and need nothing besides PostgreSQL. File storage is always on too, on the local filesystem by default. The S3 driver and the realtime adapter are chosen in the environment, and the API refuses to start when a variable they depend on is missing. Mail is switched on in the panel.

| Feature                  | Switched on by                                                   | Also needs                                         |
| ------------------------ | ---------------------------------------------------------------- | -------------------------------------------------- |
| Files in a bucket        | `STORAGE_DRIVER=s3`                                              | An S3-compatible endpoint, bucket and credentials  |
| Mail                     | [Settings > Email](/self-hosting/system-settings#email)          | An SMTP server                                     |
| Email notifications      | [Settings > Notifications](/self-hosting/system-settings#email-notifications) | Mail enabled |
| [Email verification](/self-hosting/features/email-verification) | [Settings > Security](/self-hosting/system-settings#security) | Mail enabled |
| [Password reset](/self-hosting/features/email-verification#password-reset) | Mail, nothing else to switch | Mail enabled |
| Notification queue       | `REDIS_URL`                                                      | Redis                                              |
| Realtime across replicas | `REALTIME_REDIS_ENABLED=true`                                    | `REDIS_URL`                                        |
| [Voice calls](/self-hosting/features/calls) | All three `LIVEKIT_*` variables                    | A LiveKit server, HTTPS, TCP `7881` and UDP `7882` |

See [Environment variables](/reference/environment-variables) and [System settings](/self-hosting/system-settings) for every setting, and [Email verification and password reset](/self-hosting/features/email-verification) for the two features that send a code.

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
- Enough memory for the limit the Swarm stack ships with: 512 MB for the `api` service. Treat it as a starting point, since every installed plugin runs in its own worker thread inside that process, and the API holds each [file upload](/self-hosting/system-settings#large-files) in memory until it has stored it.
- A way to terminate TLS in front of abinest, such as a reverse proxy or your platform's ingress. It must forward WebSocket upgrades to port `3000`. Voice calls require TLS: browsers allow the microphone and camera only over HTTPS or on `localhost`.
- For voice calls, TCP `7881` and UDP `7882` open to your users.

## Upload size and your reverse proxy

A reverse proxy or ingress in front of abinest has to accept request bodies a little larger than the [maximum file size](/self-hosting/system-settings#files), which is 10 MiB unless you change it and at most 2047 MiB. The extra room is for the multipart wrapping around the file. Many proxies have a lower limit of their own: nginx accepts only 1 MB by default. For the default file size:

```nginx
client_max_body_size 11m;
```

When the proxy is the one that refuses a file, the request never reaches abinest, and the panel shows a general error instead of naming the size limit. Also check the proxy's timeouts if you allow large files.

## One API replica

Run a single `api` replica. Plugins installed from the registry are written to the container's own disk and launched by that process, so a second replica would not see them. Scaling the API needs a shared plugin store, which abinest does not provide yet. Uploaded files have the same limit with the `fs` driver: more than one replica needs [`STORAGE_DRIVER=s3`](/reference/environment-variables#storage) or a volume that every replica shares.
