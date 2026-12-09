# Concepts

This page covers the building blocks of abinest and how they relate: what people see and what the rules are. For operating an instance, see [Self-hosting](/self-hosting/requirements).

Administrators can give an instance its own [application name](/self-hosting/system-settings#general), which the panel shows in place of "abinest". They can also [limit who can sign up, create projects and how long join links work](/self-hosting/system-settings#access), turn new [voice calls](#voice-calls) off, set [upload limits](/self-hosting/system-settings#files) and choose how much detail the [server logs](/self-hosting/system-settings#server-logs) hold, all without a restart.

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
| `USER`  | Use abinest: join projects, chat and, unless it is limited to admins, create projects. |
| `ADMIN` | Everything a user can, plus manage users and installed plugins on the instance.      |

An administrator can list users, rename them and change their role. The last remaining administrator cannot be demoted. The first administrator comes from configuration, see [First admin](/self-hosting/first-admin).

The platform role is separate from a person's role inside a project. A platform administrator is not a member of every project. They see and change only projects they have joined, like anyone else.

Sessions use an HttpOnly cookie, so scripts in the browser never see credentials, and a session can be revoked immediately. Plugin accounts cannot sign in.

A user can edit their own name, avatar and password, and set their availability: available, away, busy, do not disturb, or invisible. Other people see an invisible user as offline.

## Projects and members

A **project** is the unit of access. Its content is visible to its members and to nobody else.

- By default every user can create projects. An administrator can [limit this to administrators](/self-hosting/system-settings#project-creation). Existing projects and memberships stay as they are.
- Whoever creates a project becomes its first **project administrator**. The project gets a URL name (slug) generated from its name.
- Members have one of two roles inside the project: `ADMIN` or `MEMBER`.
- A project administrator renames or deletes the project, changes member roles, removes members and manages join links.
- A project always keeps at least one administrator: the last one cannot be demoted, and an administrator has to be demoted to `MEMBER` before they can be removed.
- Removing a member takes the project out of that person's list immediately. It does not delete anything else in the project.

### Joining

People do not get added directly. A project administrator creates a **join link** with a lifetime of 1 hour, 1 day, 7 days, 30 days, or no expiry. Several links can be active at once, and each can be revoked.

A signed-in user who opens an active link joins as a `MEMBER`. Opening the link only shows it; accepting it joins. Every administrator of the project gets a notification when someone joins.

#### Link duration limit

An administrator can set the [longest duration a join link may have](/self-hosting/system-settings#join-links). Project administrators are then offered only the durations within that limit.

The limit also applies to links that already exist. A link stops working at its own expiry, or at its creation time plus the limit, whichever comes first, and the panel shows that date. For example, under a limit of 7 days, a link without an expiry that was created 10 days ago has expired. If the limit is later relaxed, a link that expired only because of the limit works again. A revoked link, or one past its own expiry, stays inactive.

#### Signing up through a link

Someone without an account can open a join link, sign up from that screen and return to it. Signing up does not add them to the project: they still accept the link to join, and the link stays usable. An administrator can [require a join link to sign up, or close sign-up](/self-hosting/system-settings#sign-up). With sign-up closed, the join screen offers only sign-in.

## Workspaces and rooms

A project's conversations are organised in **workspaces**, and each workspace holds **rooms**. A new project has none: an administrator creates workspaces, then rooms in them.

- Every project member sees every room of the project.
- Administrators can reorder workspaces and rooms, and **archive** a room. Archiving keeps the room's messages but nobody can post in it. A room can be restored later.
- Members are notified when an administrator edits the directory.

There are three kinds of room inside a project:

| Kind           | Used for                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------- |
| `ANNOUNCEMENT` | Posts with a title and a body. People reply underneath, so each post is a thread.                 |
| `CHAT`         | A running conversation of short messages. A message can quote an earlier one.                     |
| `PLUGIN`       | A screen provided by a plugin, such as a board. It has no messages, mentions or calls.            |

A plugin room can be created while its plugin is running. It follows the plugin: it is hidden while the plugin is disabled or uninstalled. See [Plugin rooms](/self-hosting/features/plugins#plugin-rooms).

Two more kinds exist **outside projects**, between people:

| Kind      | Used for                                                                                       |
| --------- | ---------------------------------------------------------------------------------------------- |
| `PRIVATE` | A conversation between exactly two people. Opening it again returns the same room.             |
| `GROUP`   | A conversation between three or more people. See [Group chats](#group-chats).                    |

Private and group rooms are listed together under **Direct**, with the most recently active first. Anyone can mute a room they can see.

### Group chats

Anyone can start a group from the add button of **Direct**: choose **New group** and pick at least two other people. There is no upper limit.

- **Name.** The name is optional. A group without one is shown with the names of the other participants. Any participant can rename it or clear the name.
- **Participants are equal.** A group has no owner. Any participant can add people, remove people, or leave.
- **History.** A person who is added can read the earlier messages.
- **Events.** Creating the group, adding, removing, leaving and renaming appear in the conversation as short event lines. They count as unread messages, but they do not create notifications.

#### Leaving a group

Whether a person leaves or is removed, the group stays in their list as read-only history up to that moment.

- They can still read earlier messages, open their attachments and find them in search.
- They get no later messages, unread counts or mention notifications, and they do not see people added later or a later name. Posting, editing and managing the group are no longer possible.
- Cards from plugins in that history still load, but their actions are refused. A card shows the plugin's **current** data, which can include things that happened after the person left, such as later votes and the names of the people who cast them.
- An earlier message that is edited later shows its new text.
- They can **archive** the group. Archived groups appear, and can be restored, while **Show archived** is on. A group cannot be removed from the list, and only a group you have left can be archived.

Adding the person again restores full access, including the messages posted while they were away.

A group is never deleted by leaving. Its messages and files are kept even when no participant remains, and because only a participant can add people, such a group stays read-only.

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

By default a file of any type can be attached, up to 10 MiB, and a message has no limit on the number of files. An administrator can change all three under [Settings > Files](/self-hosting/system-settings#files): the maximum size, a list of allowed file extensions, and the number of files per message. The panel checks a file when you add it and again before sending, and says which limit it breaks.

Everyone who can see the room can open an attachment. A person who has left a group can still open the attachments of the messages in their history. Changing a limit never removes or hides files that are already there.

An attachment's type comes from its file extension, not from what the uploading browser reports. It decides how the file is opened:

- **JPEG, PNG, GIF and WebP** images are previewed in the message stream and can be shown in the browser.
- **Everything else** is downloaded, including SVG, HTML and PDF files. HTML and JavaScript files are also sent as plain text, so a browser does not run them.

Profile photos have their own fixed rules, whatever the upload limits are: a JPEG, PNG, GIF or WebP image of up to 5 MiB.

## Voice calls

When voice calls are [set up](/self-hosting/features/calls) and not [switched off](/self-hosting/features/calls#turning-calls-off), two people can talk from their **private room**, and the participants of a **group** can talk together, with the call button in the room header. Calls start with audio. Camera video and screen sharing can be added during a call. Switching them off blocks new calls only: a call that is already ringing or in progress can finish.

The points below describe a call between two people. [Group calls](#group-calls) lists what differs in a group.

- **Ringing.** Every open tab and device of the person called rings. The caller sees "Calling…" until the call is answered or declined, or for 30 seconds. That is the same whether the other person is offline, invisible, busy or set to do not disturb, so a call reveals nothing about their availability. A declined call is shown as declined.
- **Answering.** The incoming call appears in a corner of the screen without blocking the page. The first tab or device that answers takes the call, and the others stop ringing. With do not disturb, it appears without sound. Muting a room does not affect calls.
- **During a call.** The call stays visible while you move around the panel, with buttons to mute your microphone and hang up. Audio and video belong to the one tab that answered or started the call.
- **Noise suppression.** Background noise is removed from your microphone by default. The audio settings button next to the microphone and speaker menu on the call screen turns that off, and turns on a noise gate that silences your microphone between words. The gate's sensitivity is automatic, or set by hand on a bar that shows your voice level. Your browser remembers these choices. See [noise suppression](/self-hosting/features/calls#noise-suppression).
- **Camera.** Once the call is answered, either person can turn their camera on and off from the call screen. It is off when a call starts. Video takes the place of the person's picture and is shown whole, without cropping; your own preview is mirrored. While a screen is shared, the small tiles show the video too. The camera stays on when you leave the call screen, and the call then has a button there to turn it off.
- **Screen sharing.** Once the call is answered, either person can share their screen from the call screen, and both can share at the same time. The other person sees the whole screen, and can show it full screen where the browser supports that. The person sharing sees a status, not a preview. Elsewhere in the panel, the call shows who is sharing. A shared browser tab can include its sound, and muting affects only your microphone. See [browser support](/self-hosting/features/calls#browser-support).
- **A second call.** If someone calls while you are talking, you can decline it or end the current call and answer. If the call rings on another of your devices, that device offers the same.
- **Leaving the page.** Reloading or closing the tab that holds a call ends the call. Most browsers ask you to confirm first; some mobile browsers do not.
- **History.** Each call leaves an entry in the room with its outcome and, if it was answered, its length. A call nobody answered, or that the caller cancelled, also sends a notification to the person called. A call makes a hidden private room visible again.

Browsers may block the ringtone until you have clicked somewhere in the panel; the call still appears.

### Group calls

Any participant of a [group](#group-chats) can start a call there. What differs from a call between two people:

- **Ringing.** Everyone else in the group is rung, and several people can answer. Someone who has not answered keeps ringing until the 30 seconds are over, even while others are already talking. If nobody answers, the call ends after those 30 seconds, and if everyone declines it ends at once.
- **Joining.** While a call is live, anyone in the group can join it with **Join** in the group's header: after missing or declining the ring, after leaving, or after being added to the group during the call. People added during the call are not rung. The group is marked in the sidebar while the call lasts. You can be in one call at a time, so Join is not available while you are in another.
- **Leaving.** Hanging up, reloading or closing the tab takes only you out of the call. After you leave, the call screen offers **Rejoin** while the call goes on. The call ends when the last person leaves.
- **Leaving the group.** Leaving or being removed from the group also takes you out of its call and disconnects your audio, camera and shared screen.
- **During the call.** The call is shown under the group's name, with a tile for each person in it. A page holds up to 16 tiles, fewer on a small screen, with previous and next controls. You come first, then people with their camera on, and someone who speaks from a later page is brought to the first. When the people still ringing do not fit on one page with the others, they are shown as a count. While a screen is shared, the tiles are one row below it, with the same controls.
- **Screen sharing.** One person shares at a time. Starting a share while someone else is sharing asks you to confirm and names them. Their share stops once yours starts, and their call screen says why.
- **History and notifications.** The call leaves one entry in the group, which reads the same for everyone: who started it, and its length or outcome. Everyone whose ring went unanswered gets a missed call notification that names the group, even if others answered. Declining creates none.

## Notifications

Each user has an in-app inbox. In the panel, a rail at the left edge of the sidebar switches between **Directory**, **Mentions** and **Notifications**, and shows an unread count on the last two. The panel remembers the view you chose on that device.

- **Notifications** separates unread from read.
- **Mentions** lists the messages that mention you, read and unread together. Selecting one opens the message and keeps the list in place.

Both update without a reload.

Notifications are created when:

- someone joins a project you administer,
- you are mentioned,
- an administrator edits a project's directory,
- you miss a [voice call](#voice-calls).

In-app notifications are always on. Email delivery is an option an administrator turns on in [System settings](/self-hosting/system-settings#email-notifications), and it needs mail enabled.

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

Plugins add behaviour to an instance: HTTP routes, slash commands, messages sent by a plugin's own account, interface elements in the panel, and kinds of room of their own. They are installed from a registry by an administrator and run in isolated worker threads. See [Plugins](/self-hosting/features/plugins).
