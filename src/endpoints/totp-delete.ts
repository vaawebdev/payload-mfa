import { finishRemovingMethod } from '../methods/finish-removing-method.ts'
import { sendNotice } from '../methods/send-notice.ts'
import { updateAccount } from '../methods/update-account.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { createEndpoint } from './create-endpoint.ts'

export const totpDelete = createEndpoint({
  method: 'delete',
  path: '/mfa/totp',
  run: async ({ req, options }) => {
    const { payload } = req
    const { userId, email } = await requireConfirmation(req, options)
    const removed = await updateAccount(payload, {
      userId,
      data: { totpSecret: null, totpPendingSecret: null },
      onlyIf: { totpSecret: { exists: true } },
    })
    if (removed) {
      await sendNotice(payload, options, {
        email,
        title: 'Authenticator app removed',
        message: 'Codes from your authenticator app can no longer be used to sign in.',
      })
    }
    return finishRemovingMethod(req, userId)
  },
})
