import { removeMethod } from '../methods/remove-method.ts'
import { updateAccount } from '../methods/update-account.ts'
import { createEndpoint } from './create-endpoint.ts'

export const totpDelete = createEndpoint({
  method: 'delete',
  path: '/mfa/totp',
  run: async ({ req, options }) =>
    removeMethod(req, options, async (userKey) => {
      const removed = await updateAccount(req.payload, {
        req,
        userKey,
        data: { totpSecret: null, totpPendingSecret: null },
        onlyIf: { totpSecret: { exists: true } },
      })
      if (!removed) return null

      return {
        title: 'Authenticator app removed',
        message: 'Codes from your authenticator app can no longer be used to sign in.',
      }
    }),
})
