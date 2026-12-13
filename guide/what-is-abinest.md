# Overview

abinest is a self-hosted workspace for teams. Work happens inside **projects**: a person opens a project, invites others with a link, and the project's members talk in its rooms and get notified. Only members can see what is in a project.

You run it on your own infrastructure, with your own database, file storage and mail server. Nothing leaves your servers unless you configure it to.

## What you get

- Projects with members. The person who creates a project is its first administrator. Others join through a link, which can expire and can be revoked.
- Access control. By default anyone who can reach your instance can sign up. An administrator can [close sign-up, allow only certain email domains or require an invitation](/self-hosting/system-settings#access), in which case a join link is the only way to get a new account.
- Rooms. Announcement rooms for posts with threaded replies, chat rooms for conversation, and private and group rooms between people.
- Messages. Limited markdown, `@mentions`, quoted replies and file attachments.
- Voice calls. 1:1 audio calls from a private room and group calls, with camera video and screen sharing, on your own media server. Off by default.
- Notifications. An in-app inbox, with optional email.
- Live updates. New messages, read state and who is online arrive without reloading.
- Search. One search box across people, messages, rooms and files.
- Plugins. Extend the server and the panel without changing abinest itself.

See [Concepts](/guide/concepts) for what each of these means in practice.

## How it is put together

abinest ships as one container image, which runs next to a PostgreSQL database.

| Part      | What it does                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Panel    | The web app people use. A single-page app that the API serves from its own address.                  |
| API      | Holds all the data and rules, serves the panel, pushes live updates and hosts plugins.               |
| Postgres | The only required dependency. The API creates and migrates its own tables.                          |

Redis, S3-compatible storage, an SMTP server and a LiveKit server for voice calls are optional. Uploaded files are kept on the API's disk unless you choose a bucket. Mail is off until you turn it on. Redis adds retries to notification delivery and lets realtime updates span replicas. See [Requirements](/self-hosting/requirements).

Plugins run inside the API process, each in its own worker thread, so a misbehaving plugin cannot take the API down. See [Architecture](/guide/architecture).

## Where to go next

- To run it, start with [Requirements](/self-hosting/requirements), then [Docker Compose](/self-hosting/docker-compose).
- To understand it, read [Concepts](/guide/concepts).
