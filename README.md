# @vaawebdev/payload-mfa &nbsp;[![Downloads](https://img.shields.io/npm/dt/@vaawebdev/payload-mfa.svg)](https://www.npmjs.com/package/@vaawebdev/payload-mfa) [![Version](https://img.shields.io/npm/v/@vaawebdev/payload-mfa.svg)](https://www.npmjs.com/package/@vaawebdev/payload-mfa)

Adds a second step to the [Payload](https://payloadcms.com) admin sign-in: passkeys, security keys, authenticator apps, emailed codes and recovery codes. It uses only Payload's database API, so it works with any adapter. This is a community plugin, not an official Payload one.

## Install

```bash
$ npm install @vaawebdev/payload-mfa
```

```ts
import { mfa } from '@vaawebdev/payload-mfa'
import { buildConfig } from 'payload'

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`)

export default buildConfig({
  serverURL: 'https://example.com',
  email: yourEmailAdapter,
  plugins: [
    mfa({
      name: 'My CMS',
      generateCodeEmail: async ({ code, minutes }) => ({
        subject: `${code} is your sign-in code`,
        html: `<p>Your code is ${code}. It works for ${minutes} minutes.</p>`,
      }),
      generateNoticeEmail: async ({ title, message }) => ({
        subject: title,
        html: `<p>${escapeHtml(message)}</p>`,
      }),
    }),
  ],
})
```

1. Set an `email` adapter that reaches every admin. The plugin does not start without one: people without another method sign in with an emailed code, and use one to add their first method.
2. Run `payload generate:importmap` and `payload generate:types`.
3. Create and run a migration for the four new `mfa-*` collections. MongoDB does not need one.

You need Node 22.12 or newer, Payload 3.90.2 or newer, any Next 15 or 16 and React 19 version that your Payload supports, and a database with transactions:

| Adapter                                    | What to set                                                                                                        |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `@payloadcms/db-postgres`, Vercel Postgres | Nothing, as long as `transactionOptions` is not `false`.                                                           |
| `@payloadcms/db-sqlite`                    | `transactionOptions: {}`. Writes at the same moment can fail, so use it for small sites.                           |
| `@payloadcms/db-mongodb`                   | A replica set, named in the URL with `replicaSet`. Your hooks for a sign-in can run again when two requests clash. |

On SQLite, also set `auth.forgotPassword.minRequestInterval: 0` on the users collection. With transactions on, Payload cannot send reset emails there without it.

Cloudflare D1 is not tested.

## Roll it out to an existing site

1. Release with `required: false`. Everyone signs in as before.
2. Ask your admins to open their account page and add a passkey or an authenticator app. From then on, they need it to sign in.
3. Set `required: true`. Anyone who has not added a method gets an emailed code at their next sign-in, so nobody is locked out.

People who are signed in stay signed in, so each step applies from their next sign-in.

## Options

| Option                | What it does                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`                | Your site's name, shown in authenticator apps and passkey prompts.                                                                                                                                                                                                                                                                                                                         |
| `generateCodeEmail`   | Returns the `subject` and `html` of the email with a code.                                                                                                                                                                                                                                                                                                                                 |
| `generateNoticeEmail` | Returns the `subject` and `html` of a security notice. `message` is plain text that can contain a name the user typed: escape it.                                                                                                                                                                                                                                                          |
| `serverURL`           | The exact address people open, for each environment. Defaults to the `serverURL` of the Payload config. Passkeys work only on the hostname they were made on. After it changes, people without an authenticator app get an emailed code until they add a new passkey. So give each environment its own database: with a shared one, a second hostname would let people skip their passkey. |
| `required`            | `true` by default. With `false`, people without a method sign in with only their password. Those who added one still need it.                                                                                                                                                                                                                                                              |
| `canResetUser`        | `({ req }) => boolean`: who can remove another user's sign-in methods from that user's page. Nobody by default. Whoever can also edit users could then take over an account.                                                                                                                                                                                                               |
| `confirmCollections`  | Collections that need a confirmation before a change, such as `['payload-mcp-api-keys']`. Add the users collection to confirm every change to a user, such as a new role.                                                                                                                                                                                                                  |
| `disabled`            | Keeps the tables and turns the second step off. People who sign in meanwhile stay signed in when you turn it back on.                                                                                                                                                                                                                                                                      |

## How it works

- It protects the collection you set as `admin.user` in the Payload config, whatever its name. Without that setting, it is the first collection with `auth`, as in Payload. Other collections with `auth` sign in as before. A passkey alone signs in. After a password, people use their own method, or an emailed code when they have none.
- These need a passkey or code from the last 10 minutes: adding or removing a method, getting new recovery codes, changing a user's email, password or API key, resetting another user, and creating or deleting users. Signing in with a second step counts too, so people can set up their methods right after it. The 10 minutes do not get longer with use, and count only in the browser and session that confirmed. Only the latest one counts, so signing in or confirming in another browser ends it. A method whose setup started in time can be finished within the next 10 minutes. A sign-in with only a password does not count.
- When an email or password changes, sign-ins in progress end and older password reset links stop working. When an email changes, the old address also gets a notice.
- Ten wrong codes lock codes for an hour and send a notice. Passkeys keep working.
- Creating the first user and resetting a password end on the sign-in page.
- Your own server code is not asked to confirm unless it passes a signed-in user, as `user` or in `req`.

## Limits

- The users collection needs email sign-in, `useSessions` and `maxLoginAttempts`. It and the `confirmCollections` cannot use `trash`, `versions`, `folders` or `auth.useAPIKey.reveal`, and bulk edit, bulk upload and "Copy to locale" are off for them. The `confirmCollections` cannot use `orderable` either.
- `payload.login()` and the built-in login endpoint never return a session. Sign in through the admin page.
- API keys and your own `auth.strategies`, such as SSO, skip the second step. People signed in that way cannot create or delete users, change how they sign in, or change the `confirmCollections`.
- Uploading files or dragging rows of a protected collection from another page, through an upload or `join` field, cannot open the confirmation. It works for 10 minutes after a confirmation elsewhere.
- Put your own sign-in rules in `beforeLogin`, which runs for every sign-in. `beforeOperation` does not run for a passkey sign-in, and `afterOperation` does not run for any.
- A custom Save button in a protected collection needs the ID `action-save`. Without it, saving fails when a confirmation is needed.
- The plugin replaces the login view. Your `beforeLogin` and `afterLogin` components still show.
- Payload upgrades password hashes made by its older versions during sign-in. With this plugin they upgrade only when the password changes, and until then each sign-in hashes the password twice.
- Renaming the users collection makes everyone's methods disappear. Change the start of `userKey` in the `mfa-*` tables to the new name in the same release. Passkeys and authenticator apps then keep working, but people need new recovery codes.
- Changing `PAYLOAD_SECRET` breaks authenticator apps and recovery codes. Passkeys keep working.
- The notice about a changed email address goes out just before the change is saved. If saving then fails, the old address still gets it.
- The texts are in English only.

## In production

- Put a rate limiter in front of the `/mfa/*` endpoints under your API route.
- Give the database pool a connection timeout and rate limit Payload's `forgot-password` route: a few of these requests at once can use up the whole pool.

## Someone is locked out

An admin allowed by `canResetUser` can reset them from their user page. From a script:

```ts
import { resetUser } from '@vaawebdev/payload-mfa'

await resetUser(payload, userId)
```

It removes their methods and signs them out. They then sign in with their password, and an emailed code unless `required` is `false`.

## Uninstall

Remove the plugin, run `payload generate:importmap`, and create a migration that drops the four `mfa-*` collections. Passwords alone sign in again.

## Development

```bash
$ pnpm install
$ pnpm test:e2e
$ pnpm build
```

The tests run the plugin in a small Payload CMS with a temporary SQLite database. CI also runs them on Postgres and MongoDB, and with the oldest and newest supported Payload and Next. With those two it also signs in with a real browser, on Postgres.

```bash
$ pnpm --filter oldest test:e2e
$ export "$(tests/start-database.sh postgres)"
$ pnpm build && pnpm --filter oldest build
$ TEST_APP=oldest pnpm test:browser
```

```bash
$ env "$(tests/start-database.sh mongodb)" pnpm test:e2e
```

## License

[MIT](./LICENSE)
