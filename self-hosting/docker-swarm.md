# Docker Swarm

The Swarm stack deploys abinest as the `api` service, which serves both the API and the panel. It does not include PostgreSQL, Redis or MinIO: you run those yourself, on a network the stack can join.

## Before you start

- A Swarm with at least one manager node.
- An overlay network that the stack and your database both attach to. Create one if you do not have it:

  ```sh
  docker network create --driver overlay --attachable abinest-infra
  ```

- A PostgreSQL 16 database reachable on that network, with a database and a user for abinest.
- The abinest image, available to every node that may run it.

## Download the files

- [stack.yml](/self-hosting/stack.yml)
- [swarm.example.env](/self-hosting/swarm.example.env)
- [livekit.yaml](/self-hosting/swarm/livekit.yaml), next to `stack.yml`

```sh
cp swarm.example.env .env
```

## Configure

Set these in `.env`.

| Variable            | What to set                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `ABINEST_IMAGE`     | The abinest image. The default is `ghcr.io/abinest/abinest:latest`; pin a version tag in production. |
| `EXTERNAL_NETWORK`  | Name of the overlay network above. The default is `abinest-infra`.                                 |
| `DATABASE_URL`      | Connection string using the database's hostname on that network.                                 |
| `APP_SECRET`        | At least 32 random characters. `openssl rand -base64 48` works. See [Changing APP_SECRET](/reference/environment-variables#changing-app-secret). |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first administrator. See [First admin](/self-hosting/first-admin).               |
| `CORS_ORIGINS`      | The public URL people open abinest at, comma-separated when there are several.                            |

Uploaded files go to the local filesystem unless you set `STORAGE_DRIVER=s3` and the [S3 variables](/reference/environment-variables#storage). Optional services use the same variables as everywhere else: see [Environment variables](/reference/environment-variables). Mail and other instance settings are set in the panel after the first start: see [System settings](/self-hosting/system-settings).

## Deploy

```sh
set -a; . ./.env; set +a
docker stack deploy -c stack.yml abinest
```

`docker stack deploy` does not read `.env` files itself, so the first line loads the file into your shell. Because the shell reads it, put quotes around any value that contains spaces or shell characters such as `&`, `;` or `|`. The deploy stops early if `DATABASE_URL` or `APP_SECRET` is missing.

::: warning The earlier command no longer works
Older instructions piped `docker compose config` into `docker stack deploy -c -`. With recent Docker versions that fails with `cpus: must be a string`.
:::

Watch the rollout:

```sh
docker stack services abinest
docker service logs -f abinest_api
```

abinest is published on port `3000`. LiveKit, when it runs, publishes TCP `7881` and UDP `7882` on its node.

::: tip Behind a reverse proxy
Point your proxy or domain at port `3000` of the `api` service, have it forward WebSocket upgrades and let it [accept request bodies as large as your uploads](/self-hosting/requirements#upload-size-and-your-reverse-proxy). If the proxy reaches the service over the overlay network, remove the `ports` block from the service, or firewall the port, so that it is not also exposed directly.
:::

::: warning The IP limits need a reverse proxy
abinest limits failed sign-ins and sign-ups per IP address. The stack publishes port `3000` through Swarm's ingress network, so without a reverse proxy everyone has the same address, and the limits count for the whole instance: with the defaults, 5 sign-ups and 50 failed sign-ins an hour. A client can also forge its address then. Two proxies in front, such as a CDN and a reverse proxy, make many people share an address too. See [Sign-in protection](/self-hosting/features/sign-in-protection#client-addresses).
:::

## What the stack does

- A `livekit` service for [voice calls](/self-hosting/features/calls). It is always part of the stack, because `docker stack` does not support Compose profiles. **If you do not use calls**, delete the `livekit` service and the `configs` block from `stack.yml`. If you leave them in without keys, LiveKit exits at start, Swarm retries a few times and then leaves it down. The `api` service is not affected.
- One replica of each service. The API installs and launches plugins on its own disk, so it must not be scaled. See [Requirements](/self-hosting/requirements#one-api-replica).
- Plugins and uploaded files survive redeploys. The `api-data` volume is mounted at `/app/data`, where installed plugins and, with the `fs` storage driver, uploaded files live.
- The `api-data` volume is local to one node. If Swarm moves the API to another node, it starts with an empty volume there, and files saved with `fs` are not found. On a Swarm with more than one node, pin the `api` service to a node with a [placement constraint](https://docs.docker.com/engine/swarm/services/#placement-constraints), or use `STORAGE_DRIVER=s3` or a shared volume.
- Backups are yours to run. With `fs`, back up the `api-data` volume together with the database, and watch its free disk space.
- Migrations run on start. The image applies pending database migrations before it starts. The stack sets `skip_migration` to `false`. If you ever scale the API, set it to `true` and run migrations separately.
- Safe updates. A new task starts and becomes healthy before the old one stops, and a failed update rolls back. `livekit` is the exception: its old task stops first, to free the ports it publishes on the node. Calls in progress are interrupted while it restarts. Updating or restarting `api` can interrupt calls too, because call setup goes through it.
- Resource limits. The `api` service gets 1 CPU and 512 MB. See [Large uploads](#large-uploads).

## Large uploads

The API holds each upload in memory until it has stored it. Within the 512 MB limit, a few large uploads at once, or one of a few hundred MB, can be enough for the container to be stopped for running out of memory. The panel, the API and everything else it serves are unavailable until the new task is up. If you raise the [maximum file size](/self-hosting/system-settings#large-files), raise `deploy.resources.limits.memory` of the `api` service in `stack.yml` too, and deploy again.

## The file

<<< @/public/self-hosting/stack.yml{yaml}
