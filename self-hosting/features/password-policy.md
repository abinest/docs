# Password policy

Administrators decide how strong passwords must be, whether people can go back to an old one, and how long a password lasts. Open [Settings](/self-hosting/system-settings) and choose the **Authentication** tab, where the sections **Password rules**, **Reusing passwords** and **Password expiry** hold them. Changes apply right away, with no restart.

## Settings

| Setting                         | Default | Range                      | Meaning                                                                    |
| ------------------------------- | ------- | -------------------------- | -------------------------------------------------------------------------- |
| Minimum length                  | 8       | 8 to 128                   | Shortest password a person can choose.                                     |
| Uppercase, lowercase, number, symbol | off | on or off each             | Which kinds of character a new password must contain.                      |
| Remembered passwords            | 5       | 0 to 24                    | A new password cannot match any of the person's last N passwords. 0 allows reuse. |
| Password expiry                 | 90 days | 1 to 3650 days, or never   | How long after the last change a password stops being accepted for normal use. |

The panel shows each rule next to the password field and ticks it as the person types. The API makes the final decision. When a password breaks a rule, sign-up and password change fail with `422` and the code `PASSWORD_POLICY_VIOLATION`, and the response names every failed rule: `minLength`, `uppercase`, `lowercase`, `digit`, `symbol` or `history`.

## What the rules apply to

- The rules apply to sign-up and to changing a password. They apply only to passwords chosen from now on.
- Stricter rules never force a change. Everyone keeps the password they have until it expires.
- The first administrator, created from `ADMIN_PASSWORD`, only has to meet the fixed limit of 8 to 128 characters. See [First admin](/self-hosting/first-admin).
- Password history is recorded for every password someone chooses, also while the setting is 0. Turning it on later works at once. A password chosen before the policy existed is not compared until its owner changes it.

## Expiry

A password expires the set number of days after it was last changed. The count is worked out on every request from the last change, so changing the setting takes effect immediately:

- Lowering the number expires every password older than the new limit at once.
- Choosing **Never** lifts the restriction for everyone, including people whose password already expired.

A person with an expired password can still sign in. Until they choose a new password they can only read their own account, change the password and sign out. Every other API request answers `403` with `AUTH_PASSWORD_EXPIRED`, and real-time connections are refused or closed within a minute. The panel takes them to a screen that asks for the current password and a new one. A successful change starts a new period and signs the person out of their other sessions, as any password change does.

During the last 7 days before a password expires the panel shows a warning with the time left.

## After an upgrade

::: warning Everyone expires on the same day
When you upgrade to 0.2, each password counts as changed at the moment of the upgrade. With the default of 90 days, every person who has not changed their password by then must do so on the same day, 90 days later.

To avoid that, set the expiry to **Never** under **Settings** > **Authentication** right after the upgrade, or pick a limit that suits you. See [Upgrading](/self-hosting/upgrading#passwords-and-email-addresses).
:::

## Forgotten passwords

When mail is on, the sign-in page offers **Forgot password?**. A person gets a code by email and chooses a new password with it. The policy above applies, a successful reset ends an expired password, and every session of that person is signed out. See [Email verification and password reset](/self-hosting/features/email-verification#password-reset).

## For API clients

| Where                           | What changed                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------- |
| `GET /api/v1/system/public`     | `passwordPolicy` holds the five complexity rules. History and expiry stay private.    |
| `GET /api/v1/auth/me`           | `passwordExpiresAt` is the expiry date, or `null` when passwords never expire. Only the signed-in person gets it. |
| `POST /api/v1/auth/password/change` | Changes the signed-in person's password. Allowed while the password is expired. |
| `PATCH /api/v1/system/settings/passwordPolicy` | Admins change the settings. The fields are `minLength`, `requireUppercase`, `requireLowercase`, `requireDigit`, `requireSymbol`, `historyCount` and `expiryDays`. |
