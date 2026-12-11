# Sign-in protection

abinest limits how fast passwords can be guessed and accounts created. The limits are on from the start. Administrators change them under [Settings](/self-hosting/system-settings) > **Security**, in the **Sign-in protection** section. Changes apply right away, with no restart.

The IP limits depend on abinest seeing each person's address. Read [Client addresses](#client-addresses) before you put an instance online.

## Settings

| Setting                                  | Default | Range      | Meaning                                                                    |
| ---------------------------------------- | ------- | ---------- | -------------------------------------------------------------------------- |
| Failed sign-ins before a block           | 5       | 3 to 10    | Failed sign-ins for one account from one IP address.                       |
| Block duration (minutes)                 | 15      | 5 to 30    | How long that block lasts. The password change block lasts as long.        |
| Failed sign-ins per IP address per hour  | 50      | 20 to 1000 | Counted across all accounts.                                               |
| New accounts per IP address per hour     | 5       | 1 to 1000  | Sign-ups from one address.                                                 |
| Wrong current passwords before a block   | 5       | 3 to 10    | For signed-in people changing their password.                              |

Two more limits are fixed at **100 per hour** and cannot be changed:

- Failed sign-ins for one account, from all addresses together.
- Failed password changes by one person.

Emailed codes have their own fixed limit of **10 attempts in 24 hours** per person, across all codes, counted separately for [email verification and password reset](/self-hosting/features/email-verification#codes).

The ranges for failed sign-ins per account and for the block duration follow the [OWASP testing guide](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/04-Authentication_Testing/03-Testing_for_Weak_Lock_Out_Mechanism).

## How the limits count

- Failed attempts for one account from one address add up for the block duration, starting with the first. The attempt that reaches the limit is still checked. After it, sign-in is refused for the block duration, **also with the correct password**. A successful sign-in clears this count.
- The hourly counts start with the first attempt and end an hour later. A successful sign-in does not clear them.
- A sign-up counts once it has passed the [access settings](/self-hosting/system-settings#access), the check for an existing account and the [password rules](/self-hosting/features/password-policy). A refused form does not count.
- A password change with the correct current password clears the block count, also when the new password breaks a rule.
- An address without an account is counted like any other, so the response does not tell whether it exists.
- A request that is refused changes no count and does not lengthen a block.

## When someone is blocked

The panel says that there were too many requests. The person waits until the block or the hour ends. A [password reset](/self-hosting/features/email-verification#password-reset) does not lift it.

Anyone who knows an email address can use up that account's 100 failed sign-ins and keep its owner out for the rest of the hour. This takes at least 10 different addresses, and 20 with the default limits. Very low limits can lock out real people, including you as the administrator.

## Client addresses

abinest counts the address that **one** reverse proxy in front of it reports in the `X-Forwarded-For` header. IPv6 addresses are counted by their `/64` network.

| Setup                                          | What abinest counts                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| One reverse proxy, and abinest only behind it  | Each person's address. This is the setup to use.                                     |
| No reverse proxy                               | The address a client claims. Anyone can forge it and avoid the IP limits.            |
| Swarm's ingress network with no reverse proxy  | An internal address that everyone shares, unless a client forges one.                |
| Two proxies, such as a CDN and a reverse proxy | The outer proxy's address, which many people share.                                  |

When people share an address, the IP limits count for all of them together: with the defaults, 5 sign-ups and 50 failed sign-ins an hour. The limit per account and address also becomes a limit per account. Raise the limits, or change the setup.

Caddy and Traefik send the header by default. nginx does not:

```nginx
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
```

Do not leave port `3000` reachable next to the proxy, or a client can skip it and forge the header.

## Password hashing

Checking a password costs memory, so abinest checks or hashes at most 2 at a time. Up to 20 more wait, for at most 5 seconds. A request beyond that is refused and can be sent again a few seconds later. It does not count towards any limit if its password was not checked yet.

## Where the counts are kept

With [`REDIS_URL`](/reference/environment-variables#redis-and-notifications) set, the counts are in Redis and survive a restart of abinest. Without it they are in abinest's memory and start over when it restarts. If Redis cannot be reached, abinest keeps counting in memory and logs a warning.

Changing [`APP_SECRET`](/reference/environment-variables#changing-app-secret) resets the counts that belong to an account's email address.

## API responses

`POST /api/v1/auth/login`, `POST /api/v1/auth/register` and `POST /api/v1/auth/password/change` answer a refused request with `429`, the code `RATE_LIMITED` and a `Retry-After` header that holds the seconds to wait. `POST /api/v1/verification/email/confirm` and `POST /api/v1/auth/password/reset/confirm` answer the same way once the email code limit is reached. A password reset can get the same response from the hashing limit.
