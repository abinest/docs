# Compatibility

A plugin keeps running when abinest is upgraded, until a release removes plugin API that the plugin may still use. Every removal is announced in an earlier release. This page explains how the instance decides, and how to notice a removal before it reaches your users.

## When a plugin runs

Your manifest declares the oldest abinest version the plugin works with:

```json
"engines": { "abinest": ">=0.3.0" }
```

The instance reads only the lower bound of that range, here `0.3.0`. It starts the plugin when the lower bound is:

- at least the **minimum supported version**, which is `0.2.0`, and
- at most the version the instance runs.

An upper bound is ignored. You do not need a new release of your plugin for each release of abinest.

| Lower bound | On abinest 0.3.0                                         |
| ----------- | -------------------------------------------------------- |
| `0.1.0`     | Not started. It is below the minimum supported version.  |
| `0.2.0`     | Started.                                                 |
| `0.3.0`     | Started.                                                 |
| `0.4.0`     | Not started. The plugin needs a newer abinest.           |

See [`engines`](/plugins/manifest#engines) for the syntax and the deprecated `engines.core` and `engines.sdk`.

### Choosing the lower bound

Declare the oldest abinest version that has everything your plugin uses. When you start using an API that a later version added, raise the lower bound to that version. No command checks this for you.

While you develop against SDK changes that are not released yet, keep the lower bound at the latest released version. An instance built from the main branch still reports that version, so it does not start a plugin that asks for the next one. Raise the lower bound when the release is out.

## When a plugin stops working

The minimum supported version rises only in a release that removes plugin API. It then rises at least to the version in the [deprecation note](#the-deprecated-note) of each removed item.

From that release on, a plugin whose lower bound is below the new minimum is not started, **whether it uses the removed API or not**. The instance cannot tell which API a plugin was built against, only which version it declares.

This example uses made-up functions:

| Release | Change                                 | Minimum supported version |
| ------- | -------------------------------------- | ------------------------- |
| 0.4.0   | `foo()` deprecated, `fooTo()` added    | `0.2.0`                   |
| 0.5.0   | `bar()` deprecated, `barFor()` added   | `0.2.0`                   |
| 0.6.0   | `foo()` removed                        | `0.4.0`                   |
| 0.7.0   | No removal                             | `0.4.0`                   |
| 0.8.0   | `bar()` removed                        | `0.5.0`                   |

A plugin that declares `>=0.3.0` runs on every release up to 0.5 and stops on 0.6.0. To keep it running, replace `foo()` with `fooTo()`, set the range to `>=0.4.0` and publish a release. That release runs on 0.4.0 and newer, so you can publish it before 0.6.0 is out.

## Deprecation policy

- An item of the plugin SDKs is deprecated in one release and removed in a later one, never both in the same release.
- There is no minimum time between the two.
- A deprecated item keeps working until it is removed.

The policy covers the types of `@abinest/plugin-sdk-server` and `@abinest/plugin-sdk-panel`: exports, fields, methods, panel slots and the values of exported unions. Realtime event names, HTTP behavior, page sizes and permission rules are not part of the types. Changes to those are announced in the release notes only.

### The `@deprecated` note

A deprecated item carries a note with a version and what to do instead:

```ts
/** @deprecated 0.4.0 Use `find`. */
search: (query: string) => Promise<User[]>;
```

The version is the release that introduced the replacement, or the release that deprecated the item when there is no replacement. The item can be removed only in a release that raises the minimum supported version to at least this version. Once your plugin no longer uses the item, `>=0.4.0` is a lower bound that survives its removal.

### How signatures change

- **A new optional field** in an object that you pass to abinest is not a breaking change. It is added without a deprecation.
- **A function whose positional parameters have to change** gets a new name, and the old name is deprecated. The old function keeps its parameters until it is removed.

## Finding deprecated usage

Read the [release notes](https://github.com/abinest/abinest/releases) before you upgrade the SDKs. They are the only complete list. The warnings in your editor and at run time each show a part of it.

| Where                 | What it shows                                                                       |
| --------------------- | ----------------------------------------------------------------------------------- |
| Release notes         | Every deprecation.                                                                  |
| Your editor           | Deprecated functions, fields and methods in your source.                            |
| API log               | Deprecated functions of the plugin context that your server entry calls.            |
| Browser console       | Deprecated functions of the plugin context that your panel entry calls.             |

**In the editor**, a deprecated value of a union, such as an HTTP method of a route, shows no warning. You find it in the release notes only.

**At run time**, the warning names the plugin, the function and what to use in its place. No function is deprecated in 0.3.0, so this example is made up:

```
plugin hello-plugin calls the deprecated users.search: 0.4.0 Use `users.find`.
```

- It appears once per plugin and function, until the API restarts or the page is loaded again. Reloading a plugin during development does not repeat it.
- Only a function that the plugin actually calls is reported. A log without warnings does not prove that the plugin is free of deprecated API.
- Deprecated fields are not reported, and neither are functions that are bundled into your plugin from an SDK, such as `escapeMessageText`.

`abinest build`, `watch` and `pack` do not look for deprecated API in your code. They only warn about the deprecated [`engines` keys](/plugins/manifest#deprecated-keys).
