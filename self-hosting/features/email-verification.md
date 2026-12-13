# Email verification and password reset

Both features send a 6-digit code by email. Email verification proves that a new person owns the address they signed up with. Password reset lets someone who forgot their password choose a new one. They share the same codes and the same limits, and both need mail to work.

## What you need first

Turn on email sending under [Settings > Email](/self-hosting/system-settings#email) and save. Without it no code can be delivered, so:

- The email verification switch cannot be turned on while mail is off.
- The **Forgot password** link does not appear on the sign-in page, and the reset screens say that reset is unavailable.

See [Requirements](/self-hosting/requirements#features-and-what-they-need).

## Email verification

Open **Settings** and choose the **Security** tab. In the **Email verification** section, turn on **Require email verification**. It is off by default, and changes apply right away, with no restart.

| Situation                           | What happens                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Verification is off                 | A new person is created as verified. Nothing is emailed.                                               |
| Verification is on                  | A new person is signed in and receives a code. Until they enter it, the panel shows only a screen with code entry, a button for a new code, and sign out. |
| Someone is signed in when you turn it on | Their next action is refused and the panel asks for a code.                                       |
| You turn it off, or turn mail off   | Everyone is let in again. People who never verified stay unverified, and are asked again if you turn it back on. |

While a person has not verified, every API request except reading their own account, entering the code, asking for a new code and signing out answers `403` with `EMAIL_NOT_VERIFIED`. Real-time connections are refused, and open ones end within a minute. If the person's password has also expired, they verify first and then change the password.

A person who signed up from a project join link returns to that link once they have verified.

### Codes

| Rule              | Detail                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------- |
| Format            | 6 digits.                                                                              |
| Lifetime          | 15 minutes. A new code replaces the previous one.                                      |
| Use               | Works once.                                                                            |
| Wrong guesses     | After 5 attempts a code stops working, even when the right digits come next. Ask for a new code. |
| Attempts per day  | 10 per person in 24 hours, across all codes, counted from the first attempt. Verification and password reset are counted separately. A new code does not give attempts back. After the 10th, every code is refused until the 24 hours end, even the right one. |
| New code          | At most one every 60 seconds. This holds across several API instances.                 |
| Storage           | Only a keyed hash is stored, tied to the person and to the purpose.                    |

The emails are in English and contain the code and its lifetime, with no link.

### Marking someone as verified

An administrator can mark a person as verified from **Users**: open the person and choose **Mark as verified**. This is the way out for someone who cannot receive mail. There is no action that marks someone as unverified.

### Allowed email domains

The [allowed email domains](/self-hosting/system-settings#email-domains) list for sign-up only proves anything about ownership once addresses are verified. Without verification it limits what people can type, not who they are.

### After an upgrade

::: tip Everyone is verified
The upgrade to 0.2 marks every existing user as verified, so nobody is asked for a code. The first administrator and the accounts of plugins are always verified. See [Upgrading](/self-hosting/upgrading#passwords-and-email-addresses).
:::

## Password reset

When mail is on, the sign-in page shows **Forgot password?**.

1. The person enters their email. The panel answers the same way whether or not the address has an account, so it never tells anyone who is registered. A code is emailed only when the account exists.
2. They enter the email, the code and a new password. The [password policy](/self-hosting/features/password-policy) applies, including the history rule. A password that breaks a rule does not use the code up, but it counts as one of the 5 attempts and one of the 10 a day.
3. On success the password changes, **every session of that person is signed out**, and their email counts as verified. They sign in again with the new password. A password that had expired is no longer expired.

Plugin accounts never receive codes.

The 10 attempts a day are counted per email address, also for an address without an account, so the answers do not tell who is registered. Anyone who knows an address can use them up and keep its owner from resetting the password for up to 24 hours. Signing in with the password still works.

## For API clients

| Request                                        | Meaning                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| `POST /api/v1/verification/email/confirm`      | Body `{ "code": "123456" }`. Returns the public user. For someone who has not verified. |
| `POST /api/v1/verification/email/resend`       | Emails a new code and answers `204`. For someone who has not verified.   |
| `POST /api/v1/auth/password/reset/request`     | Body `{ "email": "..." }`. Public. Answers `204` for every address.      |
| `POST /api/v1/auth/password/reset/confirm`     | Body `{ "email", "code", "newPassword" }`. Public. Answers `204`.        |
| `POST /api/v1/users/:id/verify-email`          | Administrators only. Marks a person as verified and returns them.        |
| `GET /api/v1/system/public`                    | `passwordResetEnabled` is `true` while mail is on.                       |
| `GET /api/v1/auth/me`                          | `emailVerificationPending` is `true` while the person must enter a code. Only the signed-in person gets it. |
| `PATCH /api/v1/system/settings/auth`           | `emailVerificationRequired`. Turning it on while mail is off answers `422`. |

| Error code                         | Status | When                                                                            |
| ---------------------------------- | ------ | ------------------------------------------------------------------------------- |
| `EMAIL_NOT_VERIFIED`               | 403    | A request from someone who must verify first.                                   |
| `EMAIL_CODE_INVALID`               | 422    | The code is wrong, expired, used or locked. Reset gives the same answer for an unknown address. |
| `EMAIL_VERIFICATION_NOT_REQUIRED`  | 409    | Someone who does not need to verify tried to.                                   |
| `RATE_LIMITED`                     | 429    | A new verification code was asked for less than 60 seconds after the last one, or the 10 code attempts of the last 24 hours are used up. The second case has a `Retry-After` header and also applies to an unknown address in a reset. |
| `MAIL_DISABLED`                    | 422    | Mail is off.                                                                    |
| `MAIL_SEND_FAILED`                 | 502    | The mail server refused the message.                                            |
