import { MFA_CREDENTIALS } from '../constants.ts'
import { changeMethods } from '../methods/change-methods.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { createEndpoint } from './create-endpoint.ts'

export const credentialDelete = createEndpoint({
  method: 'delete',
  path: '/mfa/credentials/:id',
  run: async ({ req, options }) =>
    changeMethods(req, options, async (userKey) => {
      await requireConfirmation(req, options)
      const credentials = await getCredentials(req, userKey)
      const credential = credentials.find(({ id }) => String(id) === req.routeParams?.id)
      if (!credential) return null

      await req.payload.db.deleteOne({
        collection: MFA_CREDENTIALS,
        where: { id: { equals: credential.id } },
        req,
      })
      return {
        notice: {
          title: credential.kind === 'passkey' ? 'Passkey removed' : 'Security key removed',
          message: `"${credential.name}" can no longer be used to sign in to your account.`,
        },
      }
    }),
})
