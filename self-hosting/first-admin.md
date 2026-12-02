# First admin

A new instance has no users. The API creates the first administrator for you on start, from two environment variables.

## How it works

On every start the API checks whether any user exists. When none does, it creates one platform administrator from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, before it accepts traffic.

```sh
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-password
```

The [access settings](/self-hosting/system-settings#access) do not apply to this account. It is created even when sign-up is closed or its email domain is not on the allowed list, and its sign-in is not affected.

Then open abinest in your browser, on port `3000` with the shipped files or at your own domain, and sign in with that email and password.

| Rule                                     | Detail                                                                             |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| Both variables, or neither               | Setting only one makes the API fail on start.                                      |
| Email                                    | Must be a valid address. It is stored in lowercase.                                |
| Password                                 | 8 to 128 characters. The [password policy](/self-hosting/features/password-policy) does not apply to it. It is stored as an argon2 hash and never written to the logs. |
| Empty database and no credentials        | The API refuses to start and creates no user.                                      |
| Email verification                       | The first administrator is created as verified, so [email verification](/self-hosting/features/email-verification) never asks them for a code. |
| Database already has users               | Nothing is created and existing users are not touched.                             |

## After the first sign-in

The variables only matter while the database has no users. Once the administrator exists you can remove `ADMIN_PASSWORD` from your configuration. Changing it later does not change the administrator's password.

If you leave them in place they must stay valid: a malformed address or a short password stops the API from starting, even when users exist.

## Troubleshooting

**The API stops at start with an `Invalid environment variables` error.** The message lists the failing variables. For the admin variables the usual causes are an address without a proper domain, such as `admin@localhost`, a password shorter than 8 characters, or only one of the two variables being set.

**The API stops with `ADMIN_EMAIL and ADMIN_PASSWORD are required when the user table is empty.`** The database has no users and one of the two variables is missing. Set both and start again.

**Sign-in fails with the right password.** The administrator is only created when the database has no users. If the database already had users, the variables were ignored and no administrator was created. Sign in with an existing account instead.
