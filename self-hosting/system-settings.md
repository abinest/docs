# System settings

Administrators change mail, sessions, the plugin registry and a few other instance-wide settings in the panel. Open the account menu and choose **Settings** under **Admin**, or go to `/settings`. Only administrators can open the page.

Settings are stored in the database and take effect without a restart. They have no environment variables: until you save a setting, its default applies. What stays in the environment, such as the database, storage and Redis, is listed in [Environment variables](/reference/environment-variables).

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

Without the key you can change every other setting, but you cannot save a secret. You can still remove one.

::: warning Keep the key
Store the key with your other deployment secrets. If you lose or change it, the stored secrets cannot be read, and you have to enter them again.
:::

The page has five tabs: **General** (instance name, sign-in sessions and updates), **Email**, **Notifications**, **Plugins** and **About**. Each group of settings has its own **Save**. On the Email tab, one Save covers both of its sections.

## General

| Setting          | Default   | Description                                              |
| ---------------- | --------- | -------------------------------------------------------- |
| Application name | `abinest` | Product name used in mail templates. 1 to 60 characters. |

## Authentication

These are on the **General** tab, under **Sign-in sessions**.

| Setting               | Default | Description                                                                                |
| --------------------- | ------- | ------------------------------------------------------------------------------------------ |
| Maximum length        | `7`     | Maximum lifetime of a session, in days, from `1` to `365`. Applies to new sign-ins.        |
| Idle timeout          | `12`    | A session ends after this many hours without activity, from `1` to `720`. Applies from each session's next request. It cannot be longer than the session lifetime. |

## Email

Mail is off until you enable it here.

| Setting                | Default                       | Description                                                              |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| Send email             | off                           | Turns on sending mail. Needs a host.                                     |
| SMTP host              | empty                         | SMTP server.                                                             |
| Port                   | `587`                         | SMTP port.                                                               |
| Use TLS from the start | off                           | Use TLS from the first byte of the connection, usually with port `465`.  |
| User                   | empty                         | Leave empty for relays that do not authenticate.                         |
| Password               | not set                       | Password for the user. Needs the [settings key](#the-settings-key).      |
| Sender                 | `abinest <noreply@localhost>` | Sender address, optionally as `Display Name <address>`.                  |

After saving, use **Send test email**. It sends one message to your own address and shows an error if the SMTP server does not accept it. It is available when mail is enabled and the tab has no unsaved changes.

## Email notifications

The **Notifications** tab has the **Email notifications** switch, off by default. It can only be changed while mail sending is enabled and saved on the [Email](#email) tab. With it on, every notification is also sent to the recipient's email address. In-app notifications are always delivered, whatever you set here. See [Notification delivery](/self-hosting/requirements#notification-delivery).

Turning mail off also stops notification email, including messages still waiting to be sent.

## Plugins

| Setting                 | Default                   | Description                                                                                |
| ----------------------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| Repository              | `abinest/plugin-registry` | GitHub repository, as `<owner>/<name>`, whose default branch holds `index.json`.           |
| Cache lifetime          | `300`                     | How long the registry index is cached, in seconds. `0` disables the cache.                 |
| Access token            | not set                   | GitHub token with read access to the registry and every plugin repository. Only sent to `api.github.com`. Needs the [settings key](#the-settings-key). |

See [Plugins](/self-hosting/features/plugins#the-registry) for when you need a token.

## Updates

This is on the **General** tab, under **Updates**.

| Setting           | Default | Description                                                                                |
| ----------------- | ------- | ------------------------------------------------------------------------------------------ |
| Check for updates | on      | Show administrators a panel banner when a newer stable abinest release exists. Turn it off for air-gapped installs or forks. |

With the check on, the API asks `api.github.com` for the latest release of `abinest/abinest`. It only does this when an administrator opens the panel, at most once a day, and waits 15 minutes before retrying after a failure. The request carries no token and no instance or usage data. The API never checks when `NODE_ENV=development` or when it runs a snapshot or prerelease build.

## About

A read-only view of the running instance: the version, the update status, `NODE_ENV`, the storage driver (local filesystem or S3-compatible bucket), whether the realtime Redis adapter is enabled, and how notifications are delivered. To change any of the last four, change the environment and restart the API.

## One API replica

The API reads settings when it starts and updates them when you save through it. Other replicas would not see the change until they restart, which is one more reason to run [a single API replica](/self-hosting/requirements#one-api-replica).

## Using the API

Signed in as an administrator, you can do the same through the API.

| Action                        | Request                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| Read all settings             | `GET /api/v1/system/settings`                                              |
| Change one group              | `PATCH /api/v1/system/settings/<group>` with only the fields you change    |
| Send a test email to yourself | `POST /api/v1/system/settings/mail/test`                                   |

The groups are `general`, `auth`, `mail`, `notifications`, `plugins` and `updates`. To remove a stored secret, send `null` for it.
