import { finishRemovingMethod } from '../methods/finish-removing-method.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { sendNotice } from '../methods/send-notice.ts'
import { MFA_CREDENTIALS } from '../constants.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { createEndpoint } from './create-endpoint.ts'

export const credentialDelete = createEndpoint({
  method: 'delete',
  path: '/mfa/credentials/:id',
  run: async ({ req, options }) => {
    const { payload } = req
    const { userId, email } = await requireConfirmation(req, options)
    const credentials = await getCredentials(payload, userId)
    const credential = credentials.find(({ id }) => String(id) === req.routeParams?.id)
    if (credential) {
      await payload.db.deleteOne({
        collection: MFA_CREDENTIALS,
        where: { id: { equals: credential.id } },
      })
      await sendNotice(payload, options, {
        email,
        title: credential.kind === 'passkey' ? 'Passkey removed' : 'Security key removed',
        message: `"${credential.name}" can no longer be used to sign in to your account.`,
      })
    }
    return finishRemovingMethod(req, userId)
  },
})
