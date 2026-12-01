# System settings

Administrators change the app name, mail, sign-in sessions, voice calls, upload limits, the plugin registry, server logging and a few other instance-wide settings in the panel. Open the account menu and choose **Settings** under **Admin**, or go to `/settings`. Only administrators can open the page.

Settings are stored in the database and take effect without a restart. Until you save a setting, its default applies. They replace environment variables, except for the [level of detail in the server logs](#server-logs), which overrides `LOG_LEVEL`, and [voice calls](#voice-calls), which also need the `LIVEKIT_*` variables. What stays in the environment, such as the database, storage and Redis, is listed in [Environment variables](/reference/environment-variables).

## The settings key

Two settings are secrets: the SMTP password and the plugin registry token. To save either one, set `SETTINGS_ENCRYPTION_KEY` on the API to at least 32 characters and restart it:

```sh
openssl rand -base64 48
```

The API encrypts secrets with this key before storing them, and never sends them back to the browser or through the API. The page only shows the state of each secret:

| State          | Meaning                                                                      |
| -------------- | ---------------------------------------------------------------------------- |
| Not set        | No value is stored.                                                          |
| Set            | A value is stored and the API can read it. Type a new one to replace it.     |
| Needs re-entry | A value is stored, but the current key cannot decrypt it. Enter it again.    |

Leave a secret's field empty to keep the stored value. To delete it, choose **Remove** and then save.

Without the key you can change every other setting, but you cannot save a secret. You can still remove one. The page then says that the server cannot store passwords or tokens yet: this means `SETTINGS_ENCRYPTION_KEY` is not set.

::: warning Keep the key
Store the key with your other deployment secrets. If you lose or change it, the stored secrets cannot be read, and you have to enter them again.
:::

The page has six tabs: **General** (app name, staying signed in, voice calls, updates and server logs), **Email**, **Notifications**, **Files**, **Plugins** and **About**. Each group of settings has its own **Save**. On the Email and Files tabs, one Save covers both of their sections.

## General

| Setting          | Default   | Description                                              |
| ---------------- | --------- | -------------------------------------------------------- |
| Name    | `abinest` | The name of your instance, in the **App name** section. 1 to 60 characters. |

The panel shows the app name on the sign-in, registration and join pages, at the top of the sidebar and as the browser tab title, and it is used in mail templates. Text about the software itself, such as the update notice, still says "abinest".

Because the signed-out pages show it, anyone who can reach your instance can read the name. See [Public settings](#public-settings).

## Authentication

These are on the **General** tab, under **Staying signed in**.

| Setting                          | Default | Description                                                                                |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------ |
| Ask to sign in again after (days) | `7`    | Maximum lifetime of a session, in days, from `1` to `365`. Applies from each person's next sign-in. |
| Sign out after inactivity (hours) | `12`   | A session ends after this many hours without activity, from `1` to `720`. Applies from each session's next request. It cannot be longer than the session lifetime. |

## Voice calls

This is on the **General** tab, under **Voice calls**.

| Setting           | Default | Description                                                                  |
| ----------------- | ------- | ---------------------------------------------------------------------------- |
| Allow voice calls | on      | Lets people start [voice calls](/self-hosting/features/calls) in private rooms. |

Calls work only when LiveKit is configured **and** this switch is on. Without the [`LIVEKIT_*` variables](/self-hosting/features/calls#variables), the switch is disabled and the page says that voice calls are not set up on this server.

Turning it off blocks **new** calls only. A call that is already ringing can still be answered or declined, and a call in progress keeps working until someone hangs up, even if its connection has to reconnect. Leave LiveKit running until those calls have ended.

An open panel picks up the change when you return to its window. Until then it may still show the call button; using it shows a message that voice calls are turned off.

## Email

Mail is off until you enable it here.

| Setting                | Default                       | Description                                                              |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| Send email             | off                           | Turns on sending mail. Needs a host.                                     |
| Server address         | empty                         | SMTP server.                                                             |
| Port                   | `587`                         | SMTP port.                                                               |
| Use SSL/TLS from the start | off                       | Use TLS from the first byte of the connection, usually with port `465`.  |
| Username               | empty                         | Leave empty for relays that do not authenticate.                         |
| Password               | not set                       | Password for the user. Needs the [settings key](#the-settings-key).      |
| Send as                | `abinest <noreply@localhost>` | Sender address, optionally as `Display Name <address>`.                  |

After saving, use **Send test email**. It sends one message to your own address and shows an error if the SMTP server does not accept it. It is available when mail is enabled and the tab has no unsaved changes.

## Email notifications

The **Notifications** tab has the **Email notifications** switch, off by default. It can only be changed while mail sending is enabled and saved on the [Email](#email) tab. With it on, every notification is also sent to the recipient's email address. In-app notifications are always delivered, whatever you set here. See [Notification delivery](/self-hosting/requirements#notification-delivery).

Turning mail off also stops notification email, including messages still waiting to be sent.

## Files

The **Files** tab sets the limits for message attachments and every other upload through `POST /api/v1/files`. [Profile photos](/guide/concepts#attachments) are not affected: they have fixed rules.

| Setting                 | Default        | Description                                                                                   |
| ----------------------- | -------------- | --------------------------------------------------------------------------------------------- |
| Maximum file size (MB)  | `10`           | The largest file that can be uploaded, from `1` to `2047`. One MB here is 1,048,576 bytes. A file of exactly this size is accepted. |
| Files per message       | No limit       | With **Set a limit**, the number of files one message can have, `1` or more.                  |
| Allowed file types      | All file types | With **Only these extensions**, only files whose extension is on your list. The list holds 1 to 200 entries. |

A new limit applies to the next upload or message, without a restart. It never removes or hides files and messages that are already there.

Extensions are written without a dot, with up to 32 lowercase letters, digits, `_`, `+` or `-`. The panel lowercases what you type and removes a leading dot. Only the part after the last dot of a file name counts, without regard to case: for `backup.tar.gz`, allow `gz`. With a list, a file without an extension is refused.

::: warning The list is not malware protection
Only file names are checked. File contents are never inspected, so anyone can rename a file to an allowed extension. While **All file types** is selected, people can upload any file, including programs. Scan files with your own tools if you need that.
:::

### Large files

2047 MB is the largest size abinest can record, not a size every server can handle. Before you raise the limit, check these:

- **Memory.** The API holds each upload in memory until it has stored it. Allow at least the size of the file for every upload that runs at the same time, on top of what the API otherwise uses. Anyone who is signed in can upload, so a large limit on a small server lets uploads exhaust the memory and crash the API. The [Swarm stack](/self-hosting/docker-swarm#large-uploads) limits the API to 512 MB.
- **Reverse proxy.** It has to accept a request body [a little over the limit](/self-hosting/requirements#upload-size-and-your-reverse-proxy).
- **Upload time.** The API ends a request that takes longer than 5 minutes to arrive, the Node.js default, and abinest has no setting for it. On a slow connection a large upload fails even though it is within the limit: 1 GB needs about 29 Mbit/s to arrive in time.
- **Disk space.** Watch the free space of the `api-data` volume, or of your bucket.

## Plugins

| Setting                 | Default                   | Description                                                                                |
| ----------------------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| GitHub repository       | `abinest/plugin-registry` | GitHub repository, as `<owner>/<name>`, whose default branch holds `index.json`.           |
| Keep the plugin list for (seconds) | `300`          | How long the registry index is cached, in seconds. `0` disables the cache.                 |
| GitHub access token     | not set                   | GitHub token with read access to the registry and every plugin repository. Only sent to `api.github.com`. Needs the [settings key](#the-settings-key). |

See [Plugins](/self-hosting/features/plugins#the-registry) for when you need a token.

## Updates

This is on the **General** tab, under **Updates**.

| Setting           | Default | Description                                                                                |
| ----------------- | ------- | ------------------------------------------------------------------------------------------ |
| Check for updates | on      | Show administrators a panel banner when a newer stable abinest release exists. Turn it off for air-gapped installs or forks. |

With the check on, the API asks `api.github.com` for the latest release of `abinest/abinest`. It only does this when an administrator opens the panel, at most once a day, and waits 15 minutes before retrying after a failure. The request carries no token and no instance or usage data. The API never checks when `NODE_ENV=development` or when it runs a snapshot or prerelease build.

## Server logs

This is on the **General** tab, under **Server logs**.

| Setting         | Default | Description                                  |
| --------------- | ------- | -------------------------------------------- |
| Level of detail | Default | How much the API writes to its logs.          |

| Option                       | Log level |
| ---------------------------- | --------- |
| Critical failures only       | `fatal`   |
| Errors only                  | `error`   |
| Errors and warnings          | `warn`    |
| Standard                     | `info`    |
| Detailed                     | `debug`   |
| Everything (very large logs) | `trace`   |

With **Default**, [`LOG_LEVEL`](/reference/environment-variables#core) applies. Any other choice replaces it while the API runs, without a restart. Select **Default** again to go back. Lines written while the API starts, before it has read the settings, always use `LOG_LEVEL`.

You cannot turn logging off here. To do that, set `LOG_LEVEL=silent` and keep **Default**.

**Detailed** and **Everything** write much more, so switch back when you have what you need.

## About

A read-only view of the running instance: the version, the update status, and how the server is set up. To change anything under **Server setup**, change the environment and restart the API.

| Shown as                            | Comes from                                                                    |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Server mode                         | `NODE_ENV`                                                                    |
| File storage                        | `STORAGE_DRIVER`: **On this server** (`fs`) or **Separate storage service** (`s3`) |
| Live updates across several servers | `REALTIME_REDIS_ENABLED`, the realtime Redis adapter                          |
| Notification delivery               | `REDIS_URL`: queued with retries when set, otherwise sent directly by the API |

## One API replica

The API reads settings when it starts and updates them when you save through it. Other replicas would not see the change until they restart, which is one more reason to run [a single API replica](/self-hosting/requirements#one-api-replica).

## Using the API

Signed in as an administrator, you can do the same through the API.

| Action                        | Request                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| Read all settings             | `GET /api/v1/system/settings`                                              |
| Change one group              | `PATCH /api/v1/system/settings/<group>` with only the fields you change    |
| Send a test email to yourself | `POST /api/v1/system/settings/mail/test`                                   |
| Read the public settings      | `GET /api/v1/system/public`, no sign-in needed                             |

The groups are `general`, `auth`, `mail`, `notifications`, `plugins`, `updates`, `calls`, `diagnostics` and `files`. To remove a stored secret, send `null` for it. In `files`, `maxByteSize` is in bytes, from `1048576` to `2146435072`, and `null` for `allowedExtensions` or `maxAttachments` lifts that limit. To go back to the server's log level, send `{ "logLevel": null }` to `diagnostics`.

The `runtime` part of the settings response includes `callsConfigured`, which is `true` when all `LIVEKIT_*` variables are set.

### Public settings

`GET /api/v1/system/public` is the only one of these requests that needs no sign-in. The panel uses it, including on the sign-in and join pages. It returns these values and nothing else:

| Field          | Description                                                             |
| -------------- | ----------------------------------------------------------------------- |
| `appName`      | The application name.                                                   |
| `callsEnabled` | `true` when LiveKit is configured and **Allow voice calls** is on.      |
| `uploadLimits` | The [Files](#files) settings: `maxByteSize`, `allowedExtensions` and `maxAttachments`. `null` means no restriction. |

Anyone who can reach your instance can read them.
