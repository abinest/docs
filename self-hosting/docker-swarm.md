# Docker Swarm

The Swarm stack deploys the API and the panel as services. It does not include PostgreSQL, Redis or MinIO: you run those yourself, on a network the stack can join.

## Before you start

- A Swarm with at least one manager node.
- An overlay network that the stack and your database both attach to. Create one if you do not have it:

  ```sh
  docker network create --driver overlay --attachable abinest-infra
  ```

- A PostgreSQL 16 database reachable on that network, with a database and a user for abinest.
- The API and panel images, available to every node that may run them.

## Download the files

- [stack.yml](/self-hosting/stack.yml)
- [swarm.example.env](/self-hosting/swarm.example.env)

```sh
cp swarm.example.env .env
```

## Configure

Set these in `.env`.

| Variable            | What to set                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `API_IMAGE`         | The API image.                                                                                   |
| `PANEL_IMAGE`       | The panel image.                                                                                 |
| `EXTERNAL_NETWORK`  | Name of the overlay network above. The default is `dokploy-network`.                             |
| `DATABASE_URL`      | Connection string using the database's hostname on that network.                                 |
| `JWT_ACCESS_SECRET` | At least 32 characters.                                                                          |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The first administrator. See [First admin](/self-hosting/first-admin).               |
| `CORS_ORIGINS`      | The public URL of the panel, comma-separated when there are several.                            |
| `SETTINGS_ENCRYPTION_KEY` | Optional, at least 32 characters. Needed to save an SMTP password or a plugin registry token in [System settings](/self-hosting/system-settings#the-settings-key). |

Uploaded files go to the local filesystem unless you set `STORAGE_DRIVER=s3` and the [S3 variables](/reference/environment-variables#storage). Optional services use the same variables as everywhere else: see [Environment variables](/reference/environment-variables). Mail and other instance settings are set in the panel after the first start: see [System settings](/self-hosting/system-settings).

## Deploy

```sh
docker compose --env-file .env -f stack.yml config | docker stack deploy -c - abinest
```

The `config` step fills in the variables before Swarm reads the file, because `docker stack deploy` does not read `.env` files itself. It also stops early if `DATABASE_URL` or `JWT_ACCESS_SECRET` is missing.

Watch the rollout:

```sh
docker stack services abinest
docker service logs -f abinest_api
```

The panel is published on port `8080` and the API on port `3000`.

::: tip Do you need to publish the API?
The panel proxies `/api` and `/socket.io` to the API over the overlay network, so browsers never need to reach port `3000`. Remove the `ports` block from the `api` service, or firewall the port, if you do not want the API exposed directly.
:::

## What the stack does

- One replica of each service. The API installs and launches plugins on its own disk, so it must not be scaled. See [Requirements](/self-hosting/requirements#one-api-replica).
- Plugins and uploaded files survive redeploys. The `api-data` volume is mounted at `/app/data`, where installed plugins and, with the `fs` storage driver, uploaded files live.
- The `api-data` volume is local to one node. If Swarm moves the API to another node, it starts with an empty volume there, and files saved with `fs` are not found. On a Swarm with more than one node, pin the `api` service to a node with a [placement constraint](https://docs.docker.com/engine/swarm/services/#placement-constraints), or use `STORAGE_DRIVER=s3` or a shared volume.
- Backups are yours to run. With `fs`, back up the `api-data` volume together with the database, and watch its free disk space.
- Migrations run on start. The API image applies pending database migrations before it starts. The stack sets `skip_migration` to `false`. If you ever scale the API, set it to `true` and run migrations separately.
- Safe updates. A new task starts and becomes healthy before the old one stops, and a failed update rolls back.
- Resource limits. The API gets 1 CPU and 512 MB, the panel 0.5 CPU and 128 MB.

## The file

<<< @/public/self-hosting/stack.yml{yaml}
