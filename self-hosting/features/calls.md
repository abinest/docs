# Voice calls

People can call each other from a private room, or talk together in a group. Voice calls are **off by default**. To turn them on you run [LiveKit](https://livekit.io), an open-source media server, next to abinest and give the API three variables. After that, an administrator can [turn calls off and on](#turning-calls-off) in the panel.

## What people get

- 1:1 audio calls from a [private room](/guide/concepts#voice-calls) and [group calls](/guide/concepts#group-calls) from a group, with [camera video](#camera), [screen sharing](#screen-sharing) and [noise suppression](#noise-suppression). There is no recording.
- Nothing is recorded or stored from the audio, the video or a shared screen. The room keeps a record of each call: who called, how it ended and how long it lasted.

How calls behave for people is described in [Concepts](/guide/concepts#voice-calls).

## How it works

```
browser ── https/wss ──▶ api                          ringing, accept, join, hang up
browser ── wss /livekit/ ──▶ api ──▶ livekit:7880     call setup
browser ── UDP 7882 or TCP 7881 ──▶ livekit           audio, video and shared screens
livekit ── webhook ──▶ api                            who left the call
```

Audio, video and shared screens go **straight from the browser to LiveKit**. They pass through neither abinest nor your reverse proxy, so LiveKit's media ports must be reachable from your users.

## Before you start

- **HTTPS.** Browsers allow the microphone, the camera and screen capture only on `https://`, or on `http://localhost`. An instance opened over plain HTTP on any other address cannot make calls.
- **Open ports** on the host that runs LiveKit: TCP `7881` and UDP `7882`.
- **A reachable address.** LiveKit tells browsers where to send audio. By default it uses the host's public IP.
- **`livekit.yaml`**, downloaded next to your Compose or stack file.

## Variables

Set all three, or none. With none, calls are off and the panel shows no call button. With only some of them, the API does not start and names the missing ones.

| Variable             | Value                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `LIVEKIT_URL`        | How the **API** reaches LiveKit. With the shipped files: `http://livekit:7880`. Browsers need no LiveKit address. |
| `LIVEKIT_API_KEY`    | A name you choose, for example `abinest`.                                                         |
| `LIVEKIT_API_SECRET` | A secret you choose. Use at least 32 characters: `openssl rand -hex 32`. LiveKit only logs an error for a shorter one, so check it yourself. |

The same key and secret configure both the API and the LiveKit server: the shipped files pass them to LiveKit for you.

## Turn it on

### Docker Compose

1. Download [livekit.yaml](/self-hosting/compose/livekit.yaml) and put it next to `docker-compose.yml`.
2. Set the three variables in `.env`.
3. Open TCP `7881` and UDP `7882` on the host firewall and in your cloud provider's firewall.
4. Start with the `calls` profile, together with any other profile you use:

   ```sh
   docker compose --profile calls up -d
   ```

Setting the variables without the profile leaves the call button visible, but calls cannot connect because LiveKit is not running.

### Docker Swarm

1. Download [livekit.yaml](/self-hosting/swarm/livekit.yaml) and put it next to `stack.yml`.
2. Set the three variables in `.env`.
3. Open TCP `7881` and UDP `7882` on the node that runs LiveKit. The ports are published directly on that node, not through the routing mesh.
4. On a Swarm with more than one node, set `LIVEKIT_NODE_CONSTRAINT` so LiveKit stays on the node you opened, for example `"node.hostname == media-1"`. The default is any manager node.
5. [Deploy](/self-hosting/docker-swarm#deploy) the stack.

Swarm cannot edit a config in place. After you change `livekit.yaml`, set `LIVEKIT_CONFIG_NAME` to a new name, such as `livekit-config-v2`, and deploy again.

If you do not use calls, see [what the stack does](/self-hosting/docker-swarm#what-the-stack-does) about the `livekit` service.

## Turning calls off

To stop new calls without changing the deployment, an administrator switches off **Allow voice calls** under [Settings > General](/self-hosting/system-settings#voice-calls). The switch is on by default, and it takes effect without a restart.

Nobody can start a new call while it is off. Calls that are already ringing or in progress are not ended: they can be answered, declined, reconnected and hung up as usual, and a group call in progress can still be joined. Keep LiveKit running and the variables set until they have ended.

Removing the variables also turns calls off, but it needs a restart and cuts the API off from calls in progress.

## Noise suppression

Background noise such as fans, hum and keyboard sounds is removed from each person's microphone, in that person's own browser. It is on by default and there is nothing to configure: it needs no extra service, port or variable, and your servers do no audio processing. The browser downloads the model, about 150 KB, from abinest when a call uses it.

Each person changes it for themselves with the audio settings button on the call screen:

- **Noise suppression** replaces the browser's own noise suppression and voice isolation. Echo cancellation and automatic gain control stay on.
- **Noise gate** silences the microphone between words. It is off by default and works only while noise suppression is on.
- **Gate sensitivity** is Auto by default. In Manual, the person sets the threshold on a bar that shows their voice level.

The choices are stored in the browser, not in abinest, so they do not follow the account to another device. If a browser cannot run the processing, the call continues with the browser's own filters, and the audio settings say that noise suppression is not supported.

## Camera

Anyone in a call can turn their camera on and off once it is answered. It is off when every call starts, and the browser asks for permission the first time it is turned on. There is nothing to configure and no separate switch: video uses the same LiveKit server and the same [media ports](#before-you-start) as the audio.

A call that is already running while you upgrade abinest cannot turn the camera on. The next call can.

### Camera bandwidth

Camera video needs far more bandwidth than voice. For each person with the camera on:

| Direction | At most |
| --- | --- |
| From that person to LiveKit | About 2.3 Mbit/s: three qualities of the same picture |
| From LiveKit to each viewer | About 1.7 Mbit/s |

These figures are for one camera. A viewer is someone who has that person's tile on their call screen: LiveKit does not send the video to people looking at another page of a large call, or elsewhere in abinest. Traffic grows with both the number of cameras and the number of viewers. In a 1:1 call with both cameras on and both call screens open, it doubles. A [shared screen](#bandwidth) comes on top. Check the network capacity of the host that runs LiveKit, and what your provider charges for traffic.

## Screen sharing

Anyone in a call can share their screen once it is answered. In a 1:1 call both people can share at the same time; in a [group call](/guide/concepts#group-calls) one person shares at a time. There is nothing to configure and no separate switch: a shared screen uses the same LiveKit server and the same [media ports](#before-you-start) as the audio.

### Bandwidth

A shared screen needs far more bandwidth than voice. The video is limited to 15 frames per second, and for each person sharing:

| Direction | At most |
| --- | --- |
| From the person sharing to LiveKit | About 3.1 Mbit/s: two qualities of the same picture |
| From LiveKit to each viewer | About 2.5 Mbit/s |

These are upper limits, and a screen that barely changes uses much less. In a group call LiveKit sends the screen to every other person, so outgoing traffic grows with the number of viewers. When both people of a 1:1 call share, the traffic doubles. Check the network capacity of the host that runs LiveKit, and what your provider charges for traffic.

### Browser support

- **Sharing** needs a browser that can capture the screen. Phone browsers cannot: they show no share button, and can still watch.
- **Sound** is included only when a browser tab is shared, in browsers that support it, such as Chrome and Edge. Sharing a window or the whole screen is silent, because system audio is never included. This keeps other people's voices from echoing back.
- **The abinest tab** is left out of the picker in browsers that support leaving it out.
- **Full screen** for the viewer is offered where the browser supports it.

## Call setup through abinest

Before audio flows, the browser and LiveKit set the call up over HTTP and a WebSocket (signaling). The browser sends this to `/livekit/` on the address it opened abinest at, and the API forwards it to `LIVEKIT_URL`. LiveKit needs no public address, domain or certificate for it, and port `7880` stays unpublished.

- Only signaling paths under `/livekit/rtc` are forwarded. LiveKit's server API is not reachable this way.
- The API passes no cookies in either direction. LiveKit authorizes each connection with the short-lived join token.
- Without the `LIVEKIT_*` variables, every `/livekit/` request is answered with `404`. Turning calls off in the panel does not change this: signaling is still forwarded, so calls in progress can reconnect. When LiveKit cannot be reached, or does not answer within 10 seconds, the answer is `502`.
- Updating or restarting abinest can interrupt calls in progress, because their signaling goes through it.

### A LiveKit server elsewhere

`LIVEKIT_URL` can point to a LiveKit server on another host. With `https` or `wss`, the API connects over TLS and verifies the certificate, so a self-signed certificate is refused. Signaling then travels from the API's location to that server. Audio still goes directly from the browser to LiveKit, and that server must be able to send its webhook to the API.

## Your reverse proxy

TLS ends at your reverse proxy or ingress. In front of abinest, it must forward WebSocket upgrades on `/livekit/` as well as `/socket.io/`, to the same port `3000`. If a load balancer closes idle connections, give WebSockets an idle timeout long enough for your calls.

::: warning Keep call tokens out of your logs
LiveKit receives a short-lived join token in the query string of `/livekit/` requests. abinest does not write that query string to its logs. Turn off access logging for `/livekit/` on your own proxy, or strip the query string. A token is valid for 10 minutes and only for one call.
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

Remember HTTPS: from another machine, abinest must be opened over `https://` for the microphone to work.

## Limits

- **TURN is not enabled.** Browsers must reach UDP `7882` or TCP `7881` directly. People on networks that only allow port `443` can open abinest but cannot connect audio. TURN needs its own domain and TLS certificate; see the [LiveKit deployment guide](https://docs.livekit.io/transport/self-hosting/deployment/).
- **No participant limit.** abinest does not cap how many people join a group call. Each person adds traffic on the LiveKit host; see [camera](#camera-bandwidth) and [screen sharing](#bandwidth) bandwidth.
- **One LiveKit server.** The shipped files run a single instance.
- **One API replica**, as for the rest of abinest. See [Requirements](/self-hosting/requirements#one-api-replica).

## Troubleshooting

| What you see | What to check |
| --- | --- |
| No call button in a private room or group | The three variables are not set on the `api` service, the API was not restarted after setting them, or **Allow voice calls** is off under [Settings > General](/self-hosting/system-settings#voice-calls). The button also appears only in private rooms and in groups you have not left. |
| The API does not start and names `LIVEKIT_*` variables | Only some of the three are set. Set them all, or remove them all. |
| "Allow microphone access" error | The browser denied the microphone, or the panel is not on HTTPS or `localhost`. |
| "Your camera couldn't be turned on" error | The browser denied the camera, there is no camera or another app is using it, the panel is not on HTTPS or `localhost`, or the call started before abinest was upgraded. |
| No camera button on the call screen | The call is not answered yet. |
| "Noise suppression isn't supported in this browser" in the audio settings | The browser could not start or run the processing. The call continues with the browser's own filters, and the next call tries again. |
| The start or end of words is cut off | The noise gate may be the cause. Turn it off, or choose Manual and move the handle to the left. |
| No share button on the call screen | The call is not answered yet, or the browser cannot capture the screen. See [browser support](#browser-support). |
| On macOS, sharing does not start and no error appears | Allow the browser under **System Settings > Privacy & Security > Screen & System Audio Recording**, then restart the browser. |
| The call connects but nobody hears anything, or the audio fails to connect | UDP `7882` and TCP `7881` are blocked, or LiveKit advertises an address browsers cannot reach. See [Testing on one machine or a LAN](#testing-on-one-machine-or-a-lan). |
| Joining a call fails and `/livekit/` requests answer `502` | The API cannot reach `LIVEKIT_URL`. Its log has `LiveKit signaling failed` with an error code. Check that LiveKit runs and the address is right. |
| A call stays open after someone's browser closed | LiveKit cannot reach the API's webhook at `http://api:3000/api/v1/calls/livekit/webhook`. The API still ends an active call within about two minutes once its media room is gone. |

The API logs `Rejected a LiveKit webhook` when a webhook's signature does not match. That means LiveKit and the API were given different keys.
