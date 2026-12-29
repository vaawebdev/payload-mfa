import { changeMethods } from '../methods/change-methods.ts'
import { updateAccount } from '../methods/update-account.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { createEndpoint } from './create-endpoint.ts'

export const totpDelete = createEndpoint({
  method: 'delete',
  path: '/mfa/totp',
  run: async ({ req, options }) =>
    changeMethods(req, options, async (userKey) => {
      await requireConfirmation(req, options)
      const removed = await updateAccount(req.payload, {
        req,
        userKey,
        data: { totpSecret: null },
        onlyIf: { totpSecret: { exists: true } },
      })
      if (!removed) return null

      return {
        notice: {
          title: 'Authenticator app removed',
          message: 'Codes from your authenticator app can no longer be used to sign in.',
        },
      }
    }),
})
