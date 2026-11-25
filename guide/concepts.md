# Concepts

This page covers the building blocks of abinest and how they relate: what people see and what the rules are. For operating an instance, see [Self-hosting](/self-hosting/requirements).

```
Project
├── members
├── Workspace
│   └── Room  (announcement or chat)
│       └── Messages
└── join links

Private and group rooms sit outside any project.
```

## Users and roles

Everyone who signs in is a **user**. Every user has a **platform role**:

| Role    | Can                                                                                  |
| ------- | ------------------------------------------------------------------------------------ |
| `USER`  | Use abinest: create projects, join projects, chat.                                   |
| `ADMIN` | Everything a user can, plus manage users and installed plugins on the instance.      |

An administrator can list users, rename them and change their role. The last remaining administrator cannot be demoted. The first administrator comes from configuration, see [First admin](/self-hosting/first-admin).

The platform role is separate from a person's role inside a project. A platform administrator is not a member of every project. They see and change only projects they have joined, like anyone else.

Sessions use an HttpOnly cookie, so scripts in the browser never see credentials, and a session can be revoked immediately. Plugin accounts cannot sign in.

A user can edit their own name, avatar and password, and set their availability: available, away, busy, do not disturb, or invisible. Other people see an invisible user as offline.

## Projects and members

A **project** is the unit of access. Its content is visible to its members and to nobody else.

- Whoever creates a project becomes its first **project administrator**. The project gets a URL name (slug) generated from its name.
- Members have one of two roles inside the project: `ADMIN` or `MEMBER`.
- A project administrator renames or deletes the project, changes member roles, removes members and manages join links.
- A project always keeps at least one administrator: the last one cannot be demoted, and an administrator has to be demoted to `MEMBER` before they can be removed.
- Removing a member takes the project out of that person's list immediately. It does not delete anything else in the project.

### Joining

People do not get added directly. A project administrator creates a **join link** with a lifetime of 1 hour, 1 day, 7 days, 30 days, or no expiry. Several links can be active at once, and each can be revoked.

A signed-in user who opens an active link joins as a `MEMBER`. Opening the link only shows it; accepting it joins. Every administrator of the project gets a notification when someone joins.

## Workspaces and rooms

A project's conversations are organised in **workspaces**, and each workspace holds **rooms**. A new project has none: an administrator creates workspaces, then rooms in them.

- Every project member sees every room of the project.
- Administrators can reorder workspaces and rooms, and **archive** a room. Archiving keeps the room's messages but nobody can post in it. A room can be restored later.
- Members are notified when an administrator edits the directory.

There are two kinds of room inside a project:

| Kind           | Used for                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------- |
| `ANNOUNCEMENT` | Posts with a title and a body. People reply underneath, so each post is a thread.                 |
| `CHAT`         | A running conversation of short messages. A message can quote an earlier one.                     |

Two more kinds exist **outside projects**, between people:

| Kind      | Used for                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------- |
| `PRIVATE` | A conversation between exactly two people. Opening it again returns the same room.             |
| `GROUP`   | A named conversation between a creator and at least two other people. The creator owns it and can add or remove participants. |

In private and group rooms, a person can hide a room from their list. Anyone can mute a room they can see.

## Messages

Messages are written in a limited subset of markdown, and the same renderer shows them everywhere. Raw HTML and structure outside the subset are not rendered.

| Feature          | How it works                                                                                                         |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| Length           | Up to 4000 characters.                                                                                               |
| Editing          | Authors can edit their own messages at any time. Editing keeps the message's place and identity.                     |
| Quotes           | A chat message can quote one earlier message. The quote shows the current text of the original.                      |
| Mentions         | `@` opens a list of people in the room, plus `@everyone`. Only people picked from the list are mentioned; typed `@everyone` is plain text. Mentioned people are notified. Editing a message notifies only people added by the edit. |
| Attachments      | Files can be attached to chat, private, group and reply messages. A message can be only files.                       |
| Slash commands   | Typing `/` at the start of an empty message in a chat or group room lists the commands plugins registered. A message that starts with a picked command is passed to that plugin after it is saved. Typed `/name` is plain text. |

### Attachments

Attachments need storage to be enabled. A file can be up to 10 MiB and must be an image (JPEG, PNG, GIF, WebP), a PDF, plain text, or a Word or Excel document (`.docx`, `.xlsx`). Everyone who can see the room can open the attachment, and images are previewed in the message stream.

## Notifications

Each user has an in-app inbox, shown as a bell in the panel. It separates unread from read and updates live. A separate control collects mentions and links to the message.

Notifications are created when:

- someone joins a project you administer,
- you are mentioned,
- an administrator edits a project's directory.

Notifications are an optional feature. When they are not enabled on the instance, the inbox is empty. Email delivery is a further option, and needs both mail and notifications enabled. See [Requirements](/self-hosting/requirements#features-and-what-they-need).

## Live updates and presence

An open panel keeps a live connection to the API. It delivers new and edited messages in the room you are looking at, unread counts and read state, mute changes, and other people's availability. After a dropped connection the panel reconciles with the server, so it does not miss messages.

A person shows as offline 15 seconds after their last connection closes, or immediately when they are invisible.

## Search

The search box searches four things at once and shows each group separately:

- people you share something with,
- messages you are allowed to read,
- rooms you can see,
- files you can open.

Results never include anything you could not open yourself.

## Plugins

Plugins add behaviour to an instance: HTTP routes, slash commands, messages sent by a plugin's own account, and interface elements in the panel. They are installed from a registry by an administrator and run in isolated worker threads. See [Plugins](/self-hosting/features/plugins).
