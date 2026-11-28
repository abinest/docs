# Voice calls

People can call each other from a private room. Voice calls are **off by default**. To turn them on you run [LiveKit](https://livekit.io), an open-source media server, next to abinest and give the API four variables.

## What people get

- 1:1 audio calls from a [private room](/guide/concepts#voice-calls). There are no group calls, video, screen sharing or recording.
- Nothing is recorded or stored from the audio. The room keeps a record of each call: who called, how it ended and how long it lasted.

How calls behave for people is described in [Concepts](/guide/concepts#voice-calls).

## How it works

```
browser ── https/wss ──▶ panel (nginx) ──▶ api            ringing, accept, hang up
browser ── wss /livekit/ ──▶ panel (nginx) ──▶ livekit:7880   call setup
browser ── UDP 7882 or TCP 7881 ─────────────▶ livekit        audio
livekit ── webhook ──▶ api                                 who left the call
```

The audio goes **straight from the browser to LiveKit**. It passes through neither the panel nor your reverse proxy, so LiveKit's media ports must be reachable from your users.

## Before you start

- **HTTPS.** Browsers allow the microphone only on `https://`, or on `http://localhost`. An instance opened over plain HTTP on any other address cannot make calls.
- **Open ports** on the host that runs LiveKit: TCP `7881` and UDP `7882`.
- **A reachable address.** LiveKit tells browsers where to send audio. By default it uses the host's public IP.
- **`livekit.yaml`**, downloaded next to your Compose or stack file.

## Variables

Set all four, or none. With none, calls are off and the panel shows no call button. With only some of them, the API does not start and names the missing ones.

| Variable             | Value                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `LIVEKIT_URL`        | How the **API** reaches LiveKit. With the shipped files: `http://livekit:7880`.                   |
| `LIVEKIT_PUBLIC_URL` | How **browsers** reach LiveKit: the panel's address plus `/livekit`, for example `wss://chat.example.com/livekit`. Use `ws://` only on `localhost`. |
| `LIVEKIT_API_KEY`    | A name you choose, for example `abinest`.                                                         |
| `LIVEKIT_API_SECRET` | A secret you choose. Use at least 32 characters: `openssl rand -hex 32`. LiveKit only logs an error for a shorter one, so check it yourself. |

The same key and secret configure both the API and the LiveKit server: the shipped files pass them to LiveKit for you.

## Turn it on

### Docker Compose

1. Download [livekit.yaml](/self-hosting/compose/livekit.yaml) and put it next to `docker-compose.yml`.
2. Set the four variables in `.env`.
3. Open TCP `7881` and UDP `7882` on the host firewall and in your cloud provider's firewall.
4. Start with the `calls` profile, together with any other profile you use:

   ```sh
   docker compose --profile calls up -d
   ```

Setting the variables without the profile leaves the call button visible, but calls cannot connect because LiveKit is not running.

### Docker Swarm

1. Download [livekit.yaml](/self-hosting/swarm/livekit.yaml) and put it next to `stack.yml`.
2. Set the four variables in `.env`.
3. Open TCP `7881` and UDP `7882` on the node that runs LiveKit. The ports are published directly on that node, not through the routing mesh.
4. On a Swarm with more than one node, set `LIVEKIT_NODE_CONSTRAINT` so LiveKit stays on the node you opened, for example `"node.hostname == media-1"`. The default is any manager node.
5. [Deploy](/self-hosting/docker-swarm#deploy) the stack.

Swarm cannot edit a config in place. After you change `livekit.yaml`, set `LIVEKIT_CONFIG_NAME` to a new name, such as `livekit-config-v2`, and deploy again.

If you do not use calls, see [what the stack does](/self-hosting/docker-swarm#what-the-stack-does) about the `livekit` service.

## Your reverse proxy

A proxy in front of the panel needs nothing special beyond what the panel already needs: it must forward WebSocket upgrades, here on `/livekit/` as well as `/socket.io/`.

::: warning Keep call tokens out of your logs
LiveKit receives a short-lived join token in the query string of `/livekit/` requests. The panel's nginx does not write those requests to its access log, but its error log can include one when a request fails. Turn off access logging for `/livekit/` on your own proxy too, or strip the query string. A token is valid for 10 minutes and only for one call.
:::

The media ports cannot go through an HTTP proxy.

## Testing on one machine or a LAN

By default LiveKit advertises the host's public IP, which browsers on the same machine or network often cannot reach. In `livekit.yaml`, set:

```yaml
rtc:
  tcp_port: 7881
  udp_port: 7882
  use_external_ip: false
  node_ip: 192.168.1.10 # an address your browsers can reach
```

Remember HTTPS: from another machine, the panel must be opened over `https://` for the microphone to work.

## Limits

- **TURN is not enabled.** Browsers must reach UDP `7882` or TCP `7881` directly. People on networks that only allow port `443` can open the panel but cannot connect audio. TURN needs its own domain and TLS certificate; see the [LiveKit deployment guide](https://docs.livekit.io/transport/self-hosting/deployment/).
- **One LiveKit server.** The shipped files run a single instance.
- **One API replica**, as for the rest of abinest. See [Requirements](/self-hosting/requirements#one-api-replica).

## Troubleshooting

| What you see | What to check |
| --- | --- |
| No call button in a private room | The four variables are not set on the `api` service, or the API was not restarted after setting them. The button also appears only in private rooms. |
| The API does not start and names `LIVEKIT_*` variables | Only some of the four are set. Set them all, or remove them all. |
| "Allow microphone access" error | The browser denied the microphone, or the panel is not on HTTPS or `localhost`. |
| The call connects but nobody hears anything, or the audio fails to connect | UDP `7882` and TCP `7881` are blocked, or LiveKit advertises an address browsers cannot reach. See [Testing on one machine or a LAN](#testing-on-one-machine-or-a-lan). |
| A call stays open after someone's browser closed | LiveKit cannot reach the API's webhook at `http://api:3000/api/v1/calls/livekit/webhook`. The API still ends an active call within about two minutes once its media room is gone. |

The API logs `Rejected a LiveKit webhook` when a webhook's signature does not match. That means LiveKit and the API were given different keys.
