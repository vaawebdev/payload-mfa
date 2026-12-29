import { getCredentials } from '../methods/get-credentials.ts'
import { getStatus } from '../methods/get-status.ts'
import { MFA_CREDENTIALS } from '../constants.ts'
import { getSession } from '../sessions/get-session.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readCredentialRename } from './request-bodies.ts'

export const credentialRename = createEndpoint({
  method: 'patch',
  path: '/mfa/credentials/:id',
  readBody: readCredentialRename,
  run: async ({ req, body }) => {
    const { payload } = req
    const { userKey } = getSession(req)
    const credentials = await getCredentials(payload, userKey)
    const credential = credentials.find(({ id }) => String(id) === req.routeParams?.id)
    if (credential) {
      await payload.db.updateOne({
        collection: MFA_CREDENTIALS,
        id: credential.id,
        data: { name: body.name },
      })
    }
    return { status: await getStatus(payload, userKey), recoveryCodes: null }
  },
})
