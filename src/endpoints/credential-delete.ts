import { MFA_CREDENTIALS } from '../constants.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { removeMethod } from '../methods/remove-method.ts'
import { createEndpoint } from './create-endpoint.ts'

export const credentialDelete = createEndpoint({
  method: 'delete',
  path: '/mfa/credentials/:id',
  run: async ({ req, options }) =>
    removeMethod(req, options, async (userKey) => {
      const credentials = await getCredentials(req.payload, userKey, req)
      const credential = credentials.find(({ id }) => String(id) === req.routeParams?.id)
      if (!credential) return null

      await req.payload.db.deleteOne({
        collection: MFA_CREDENTIALS,
        where: { id: { equals: credential.id } },
        req,
      })
      return {
        title: credential.kind === 'passkey' ? 'Passkey removed' : 'Security key removed',
        message: `"${credential.name}" can no longer be used to sign in to your account.`,
      }
    }),
})
