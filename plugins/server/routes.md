# Routes

A plugin serves HTTP routes through `app.routes.register` during `start`.

```ts
app.routes.register({
  method: "GET",
  path: "/calls",
  auth: "session",
  handle: async (req) => {
    return { data: [] };
  },
});
```

## Where routes are served

Every route is served under the plugin's own prefix:

```
/api/v1/ext/<pluginId><path>
```

A plugin with id `hello-plugin` that registers `GET /ping` answers `GET /api/v1/ext/hello-plugin/ping`. A plugin cannot mount anything outside its prefix, and two plugins can register the same relative path without clashing.

The usual API rules apply to plugin routes: the `/api` prefix, version `1`, CSRF protection for state-changing requests, and the standard error format.

## Route options

| Field    | Type                                         | Default     | Meaning                                       |
| -------- | -------------------------------------------- | ----------- | --------------------------------------------- |
| `method` | `GET`, `POST`, `PUT`, `PATCH`, `DELETE`      | none        | The HTTP method.                              |
| `path`   | `string`                                     | none        | Path relative to the plugin prefix.           |
| `auth`   | `"session"` or `"public"`                    | `"session"` | Who may call the route.                       |
| `scope`  | `"room"` or `"embed"`                        | none        | Ask the host to check room access first. See [Scoped routes](#scoped-routes). |
| `roomKinds` | list of room kinds                        | any         | Room kinds a scoped route accepts: `ANNOUNCEMENT`, `CHAT`, `PRIVATE`, `GROUP` and `PLUGIN`. Needs `scope`. |
| `handle` | `(req) => unknown`                           | none        | Runs when the route is called. May be async.  |

### Path rules

A path:

- starts with `/` and is not just `/`,
- does not end with `/`,
- contains no `..`,
- has no `:param` segments, so it is a fixed path,
- does not start with a segment named `api`, `v1`, `ext` or the plugin id.

Use the query string or the body for variable input. Registering the same method and path twice fails `start`.

### Authentication

| `auth`      | Behaviour                                                                                           |
| ----------- | --------------------------------------------------------------------------------------------------- |
| `"session"` | The caller must be signed in. Without a session the response is `401` and `handle` never runs.      |
| `"public"`  | No sign-in needed. Only allowed for `GET`. Registering a public route with any other method fails `start`. |

## The request

`handle` receives one object:

| Property    | Meaning                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------- |
| `auth.user` | The signed-in user as `{ userId, email, role }`. `null` on a public route.                     |
| `query`     | The parsed query string, typed `unknown`.                                                      |
| `body`      | The parsed request body, typed `unknown`.                                                      |
| `room`      | `{ id, kind, archived, projectId, plugin }` for a scoped route, otherwise `null`. `projectId` is `null` for a room that belongs to no project, such as a group. `plugin` is `{ id, type }` for a [plugin room](#plugin-rooms), otherwise `null`. |
| `embed`     | `{ id, kind, ref }` for an `embed` route, otherwise `null`.                                    |

`query` and `body` are not validated for you. Parse them yourself, for example with Zod:

```ts
import { z } from "zod";

const callsQuery = z.object({ roomId: z.string().optional() });

handle: async (req) => {
  const { roomId } = callsQuery.parse(req.query);
  // ...
};
```

A parse error that you let escape becomes a `500`. Catch it and return your own result if you want a different response.

## The response

| What `handle` does                      | What the caller gets                                                                   |
| --------------------------------------- | -------------------------------------------------------------------------------------- |
| Returns a value                         | `200` with the value as JSON.                                                          |
| Returns `null` or `undefined`           | `200` with `{}`.                                                                       |
| Throws a `PluginHttpError`              | The status you chose and `PLUGIN_REJECTED` with your own `pluginCode`. See [Rejecting a request](#rejecting-a-request). |
| Throws any other error, or rejects      | `500` as `application/problem+json`. The message of your error is not sent to the caller. |
| Does not finish within `PLUGIN_INVOKE_TIMEOUT_MS` (10 seconds by default) | `504` with the code `PLUGIN_TIMEOUT`. The plugin keeps running and a late result is dropped. |
| Returns something that cannot be cloned | `500`. The plugin keeps running.                                                       |

`Date` values arrive as dates and are written as ISO-8601 strings. A route handler has no way to set headers, and the only way to choose a status code is a `PluginHttpError`.

Log what you need to know with `app.log`, since the caller never sees your error message.

## Scoped routes

A plugin cannot be trusted to decide who may see a room, so the host does it. Set `scope` and the host checks the caller before `handle` runs. The plugin is never asked.

```ts
app.routes.register({
  method: "POST",
  path: "/polls",
  scope: "room",
  roomKinds: ["CHAT", "GROUP"],
  handle: async (req) => {
    const { id } = await app.embeds.create({ roomId: req.room!.id, kind: "poll", ref: "p_81" });
    return { embedId: id };
  },
});
```

| `scope`   | The host reads                                                                   | Then it checks                                                                    |
| --------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `"room"`  | `roomId` from the query (`GET`, `DELETE`) or the JSON body (other methods).      | The caller can see the room.                                                      |
| `"embed"` | `embedId` from the same place. It must be one of this plugin's own embeds.        | The caller can see the room the embed belongs to.                                 |

A scoped route needs `auth: "session"`. The host answers before `handle` runs when:

| Case                                                      | Response                              |
| --------------------------------------------------------- | ------------------------------------- |
| `roomId` or `embedId` is missing                          | `422` `VALIDATION_FAILED`             |
| The caller cannot see the room                            | `404` `ROOM_NOT_FOUND`                |
| The embed is unknown, or belongs to another plugin        | `404` `EMBED_NOT_FOUND`               |
| The room kind is not in `roomKinds`                       | `409` `ROOM_KIND_INVALID`             |
| The room is archived and the method is not `GET`          | `409` `ROOM_ARCHIVED`                 |

`req.room` and `req.embed` then hold what the host resolved, so use them instead of the raw ids from the request.

### Plugin rooms

A room of kind `PLUGIN` belongs to a [room type](/plugins/server/define-plugin#room-types). The host checks that the caller can see it, but it does not limit your route to your own rooms: a route that accepts `PLUGIN` also receives other plugins' rooms. Check `req.room.plugin` when it matters.

```ts
app.routes.register({
  method: "GET",
  path: "/board",
  scope: "room",
  roomKinds: ["PLUGIN"],
  handle: async (req) => {
    const { id, plugin } = req.room!;
    if (plugin?.id !== app.pluginId || plugin.type !== "board") {
      throw new PluginHttpError(404, "NOT_A_BOARD");
    }
    return loadBoard(id);
  },
});
```

A room of a disabled or uninstalled plugin counts as one the caller cannot see.

::: warning
A `room` route without `roomKinds` also receives plugin rooms, which have no messages. If your route sends a message or creates an embed, set `roomKinds`, for example to `["CHAT", "GROUP"]`.
:::

### Former group members

A person who left a [group chat](/guide/concepts#leaving-a-group), or was removed, keeps its earlier messages as read-only history. Scoped routes treat them as follows.

| Request                                                              | Response               |
| -------------------------------------------------------------------- | ---------------------- |
| A `room` route for that group                                        | `404` `ROOM_NOT_FOUND` |
| A `GET` `embed` route for a card in their history                     | `handle` runs          |
| Any other method on an `embed` route for a card in their history     | `409` `ROOM_LEFT`      |
| Any `embed` route for a card that is not in their history            | `404` `ROOM_NOT_FOUND` |

A card is in their history when a message they can still read shows it. For these requests `req.room` and `req.embed` look the same as for a participant, and the request does not say that the caller has left.

::: warning
A `GET` handler on an `embed` route must not change anything. The host relies on this for former members and for archived rooms.

The host does not filter what your handler returns. A former member sees your plugin's current data, so a response can reveal activity after they left, including names of people added later.
:::

## Rejecting a request

Throw a `PluginHttpError` to refuse a request with a status and a code of your own:

```ts
import { PluginHttpError } from "@abinest/plugin-sdk-server";

throw new PluginHttpError(409, "POLL_CLOSED", "This poll is closed.");
```

| Part      | Rule                                                                                         |
| --------- | -------------------------------------------------------------------------------------------- |
| `status`  | `400`, `403`, `404`, `409` or `422`. Anything else throws a `RangeError` when you build it.   |
| `code`    | Upper case letters, digits and `_`, starting with a letter, 1 to 64 characters.              |
| `message` | Optional. It is logged by the host and never sent to the caller.                             |

The caller gets the status you chose, the host code `PLUGIN_REJECTED` and your code as `pluginCode`:

```json
{ "status": 409, "code": "PLUGIN_REJECTED", "pluginCode": "POLL_CLOSED" }
```

In the panel, `api.post` rejects with a `PluginApiError` whose `code` is `PLUGIN_REJECTED` and whose `pluginCode` is yours.

## Calling a route from the panel

A panel entry reaches its own backend through the `api` object of the plugin context, which is rooted at `/api/v1/ext/<pluginId>`. `api.get("/calls", { roomId })` calls `GET /api/v1/ext/<pluginId>/calls?roomId=...`. See the panel SDK package for `definePanelPlugin` and the available slots.
