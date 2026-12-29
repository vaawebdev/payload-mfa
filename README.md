# @vaawebdev/payload-mfa &nbsp;[![Downloads](https://img.shields.io/npm/dt/@vaawebdev/payload-mfa.svg)](https://www.npmjs.com/package/@vaawebdev/payload-mfa) [![Version](https://img.shields.io/npm/v/@vaawebdev/payload-mfa.svg)](https://www.npmjs.com/package/@vaawebdev/payload-mfa)

Adds a second step to the [Payload](https://payloadcms.com) admin sign-in: passkeys, security keys, authenticator apps, emailed codes and recovery codes. It uses only Payload's database API, so it works with any adapter. This is a community plugin, not an official Payload one.

## Install

```bash
$ npm install @vaawebdev/payload-mfa
```

```ts
import { mfa } from '@vaawebdev/payload-mfa'
import { buildConfig } from 'payload'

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

1. Make sure every admin can receive email. Without another method, that is how they sign in.
2. Run `payload generate:importmap` and `payload generate:types`.
3. Create and run a migration for the four new `mfa-*` collections.
4. Once the new version is live, delete all sessions, so everyone signs in again: empty the `<users>_sessions` table, or unset `sessions` on every user in MongoDB.

You need Payload 3.90.2 or newer, any Next 15 or 16 and React 19 version that your Payload supports, and a database with transactions. SQLite needs `transactionOptions: {}`, and MongoDB a replica set named in the URL with `replicaSet`.

## Options

| Option                | What it does                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                | Your site's name, shown in authenticator apps and passkey prompts.                                                                                                           |
| `generateCodeEmail`   | Returns the `subject` and `html` of the email with a code.                                                                                                                   |
| `generateNoticeEmail` | Returns the `subject` and `html` of a security notice. `message` is plain text that can contain a name the user typed: escape it.                                            |
| `serverURL`           | The exact address people open, for each environment. Defaults to the `serverURL` of the Payload config. Changing its hostname breaks passkeys.                               |
| `required`            | `true` by default. With `false`, people without a method sign in with only their password. Those who added one still need it.                                                |
| `canResetUser`        | `({ req }) => boolean`: who can remove another user's sign-in methods from that user's page. Nobody by default. Whoever can also edit users could then take over an account. |
| `confirmCollections`  | Collections that need a confirmation before a change, such as `['payload-mcp-api-keys']`. Add the users collection to confirm every change to a user, such as a new role.    |
| `disabled`            | Keeps the tables and turns the second step off. Delete all sessions before turning it back on.                                                                               |

## How it works

- It protects the `admin.user` collection only. A passkey alone signs in. After a password, people use their own method, or an emailed code when they have none.
- These need a passkey or code from the last 10 minutes: adding or removing a method, getting new recovery codes, changing a user's email, password or API key, resetting another user, and creating or deleting users. Signing in with a second step counts too, so people can set up their methods right after it. The 10 minutes do not get longer with use, and count only in the browser and session that confirmed. Only the latest one counts, so signing in or confirming in another browser ends it. A method whose setup started in time can be finished within the next 10 minutes. A sign-in with only a password does not count.
- When an email or password changes, sign-ins in progress end and older password reset links stop working. When an email changes, the old address also gets a notice.
- Ten wrong codes lock codes for an hour and send a notice. Passkeys keep working.
- Creating the first user and resetting a password end on the sign-in page.
- Your own server code is not asked to confirm unless it passes a signed-in user, as `user` or in `req`.

## Limits

- The users collection needs email sign-in, `useSessions` and `maxLoginAttempts`. It and the `confirmCollections` cannot use `trash` or `versions`, and bulk edit is off for them.
- `payload.login()` and the built-in login endpoint never return a session. Sign in through the admin page.
- API keys skip the second step, and cannot create or delete users or change how they sign in.
- `afterOperation` hooks of the users collection do not run for sign-ins. Use `afterLogin`, which does.
- The plugin replaces the login view. Your `beforeLogin` and `afterLogin` components still show.
- Payload upgrades password hashes made by its older versions during sign-in. With this plugin they upgrade only when the password changes.
- Changing `PAYLOAD_SECRET` breaks authenticator apps and recovery codes. Passkeys keep working.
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

It removes their methods and signs them out. They then sign in with their password and an emailed code.

## Uninstall

Remove the plugin, run `payload generate:importmap`, and create a migration that drops the four `mfa-*` collections. Passwords alone sign in again.

## Development

```bash
$ pnpm install
$ pnpm test:e2e
$ pnpm build
```

The tests run the plugin in a small Payload CMS with a temporary SQLite database. CI also runs them, and a sign-in in a real browser, with the oldest and newest supported Payload and Next:

```bash
$ pnpm --filter oldest test:e2e
$ pnpm build && pnpm --filter oldest build
$ TEST_APP=oldest pnpm test:browser
```

## License

[MIT](./LICENSE)
