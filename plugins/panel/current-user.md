# Current user

A panel plugin can read who is signed in and build avatar URLs without calling its own backend, for example to mark the member's own items, show their name and avatar, or show controls meant for platform admins.

These APIs need abinest `0.2.0` or newer.

```vue
<script setup lang="ts">
import { usePluginContext } from "@abinest/plugin-sdk-panel";
import { computed } from "vue";

const { me, avatarUrl } = usePluginContext();

const user = computed(() => me());
const avatar = computed(() => (user.value ? avatarUrl(user.value, "thumb") : null));
</script>

<template>
  <span v-if="user">
    <img v-if="avatar" :src="avatar" alt="" />
    {{ user.name ?? user.email }}
  </span>
</template>
```

## Reading the user

`me()` returns the signed-in user, or `null`. Components read it through `usePluginContext()`. A [composer action](/plugins/panel/composer-actions) reads it from the argument of `onActivate`, as `activation.me()`. The context passed to `setup` has no `me`.

| Field             | Type                  | Meaning                                              |
| ----------------- | --------------------- | ---------------------------------------------------- |
| `id`              | `string`              | The same id your routes get as `auth.user.userId`.   |
| `email`           | `string`              | The user's email address.                            |
| `name`            | `string \| null`      | The display name, if the user has one.               |
| `avatarUpdatedAt` | `string \| null`      | ISO 8601 time of the last avatar change. `null` when there is no avatar. |
| `role`            | `"USER" \| "ADMIN"`   | The platform role, not a role in a project.          |

### Staying up to date

Every call reads the current session. Call `me()` in a template, a `computed` or a watcher, and it runs again when the member changes their profile or another user signs in on the same tab. A value you store once, such as `const user = me()` in `setup`, does not change.

Each call returns a new object. Changing it affects neither the panel nor later calls.

Your plugin's own module state is not reset when another user signs in on the same tab. If you cache data per user, key it on `me()?.id`.

### When there is no user

`me()` returns `null` once the session has ended. This happens, for example, when a request answers `401`: your components stay mounted until the member's next navigation to the login screen, and calls through `api` fail with `401` in the meantime. Always handle `null`, and keep rendering.

## Avatar URLs

`avatarUrl(user, size)` returns the URL of a user's avatar, or `null` when they have none.

| Argument | Value                                                |
| -------- | ---------------------------------------------------- |
| `user`   | Any object with `id` and `avatarUpdatedAt`.          |
| `size`   | `"thumb"` or `"sm"`.                                 |

The URL is on the panel's own origin and loads with the member's session cookie, so you can use it directly as the `src` of an image. It changes when the user replaces their avatar.

The user does not have to be the signed-in one. A user your server got from [`app.users`](/plugins/server/host-reads#users) works too:

```ts
// `author` came from one of your routes, which read it with `app.users.get`.
const src = avatarUrl(author, "sm");
```

Host reads include email addresses, so return only the fields the caller may see.

## Roles are for display

Use `role` to decide what to show:

```vue
<button v-if="me()?.role === 'ADMIN'" @click="reset">Reset</button>
```

::: warning
`role` is not an authorization check. Anyone signed in can call your routes directly, so check [`auth.user.role`](/plugins/server/routes) on the server.
:::

A role changed during a session may not show until the member reloads the page or signs in again.
