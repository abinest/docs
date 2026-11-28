# Docker Compose

The Compose setup runs PostgreSQL, the API and the panel on one machine. It is the quickest way to get a working instance.

## Download the files

- [docker-compose.yml](/self-hosting/docker-compose.yml)
- [compose.example.env](/self-hosting/compose.example.env)
- [livekit.yaml](/self-hosting/compose/livekit.yaml), only for [voice calls](/self-hosting/features/calls)

Put them in one directory and create your `.env`:

```sh
cp compose.example.env .env
```

## Configure

Open `.env` and set at least these values.

| Variable            | What to set                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------ |
| `API_IMAGE`         | The API image you were given access to.                                                    |
| `PANEL_IMAGE`       | The panel image you were given access to.                                                  |
| `POSTGRES_PASSWORD` | A password with URL-safe characters only. `openssl rand -hex 24` works.                    |
| `JWT_ACCESS_SECRET` | At least 32 characters. `openssl rand -base64 48` works.                                   |
| `ADMIN_EMAIL`       | The address of the first administrator. See [First admin](/self-hosting/first-admin).      |
| `ADMIN_PASSWORD`    | Its password, 8 to 128 characters.                                                         |
| `CORS_ORIGINS`      | The URL people open the panel at, for example `https://abinest.example.com`.               |
| `SETTINGS_ENCRYPTION_KEY` | Optional, at least 32 characters. Needed to save an SMTP password or a plugin registry token in [System settings](/self-hosting/system-settings#the-settings-key). |

The Postgres password is placed inside the `DATABASE_URL` the stack builds for the API. A character such as `@` or `/` would break that URL, which is why the password must be URL-safe.

## Start

```sh
docker compose up -d
```

Compose waits for Postgres to report healthy, then starts the API. The API applies database migrations and creates the first administrator before it accepts traffic. The panel is published on port `8080`, or on `PANEL_PORT` when you set it.

Check that everything is running:

```sh
docker compose ps
docker compose logs -f api
```

Then open `http://localhost:8080` and [sign in](/self-hosting/first-admin).

## Optional services

Redis, MinIO, Mailpit and LiveKit are behind Compose profiles, so they only start when you ask for them. Starting a service does not make abinest use it: configure it as well.

| Profile | Starts                                   | Then configure                                                                                  |
| ------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `redis` | Redis                                    | In `.env`: `REDIS_URL=redis://redis:6379`                                                       |
| `minio` | MinIO and a one-shot bucket creation job | In `.env`: `STORAGE_DRIVER=s3`, `STORAGE_ENDPOINT=http://minio:9000`, `STORAGE_BUCKET`, access key pair |
| `mail`  | Mailpit, a catch-all SMTP server         | In the panel, [Settings > Email](/self-hosting/system-settings#email): host `mailpit`, port `1025` |
| `calls` | LiveKit, the media server for voice calls | In `.env`: the four [`LIVEKIT_*` variables](/self-hosting/features/calls#variables). Also needs `livekit.yaml` and open ports TCP `7881` and UDP `7882`. |

```sh
docker compose --profile redis --profile minio --profile mail up -d
```

Mailpit is meant for trying things out: it accepts every message and shows it in a web page on port `8025`, and sends nothing. Point the mail settings at a real SMTP server for production.

The `calls` profile is the only one that publishes ports besides the panel and Mailpit: LiveKit's media ports must be reachable by your users, because call audio does not pass through the panel. Read [Voice calls](/self-hosting/features/calls) before you turn it on.

## Data

Four named volumes hold state:

| Volume          | Holds                                          |
| --------------- | ---------------------------------------------- |
| `postgres-data` | The database.                                  |
| `api-data`      | Plugins installed from the registry, and uploaded files with the `fs` storage driver. |
| `redis-data`    | Redis data, with the `redis` profile.          |
| `minio-data`    | MinIO data: uploaded files with the `s3` driver. |

`docker compose down` keeps the volumes. `docker compose down -v` deletes them.

Uploaded files are not in the database. Back up `postgres-data` (for example with `pg_dump`) together with the volume that holds the files: `api-data` with the `fs` driver, or `minio-data` or your own bucket with `s3`. With `fs`, also watch the free disk space: uploads fail when the disk is full.

## The file

<<< @/public/self-hosting/docker-compose.yml{yaml}
