import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { verifyPasskey } from '../methods/verify-passkey.ts'
import { MFA_CREDENTIALS } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { startSession } from '../sessions/start-session.ts'
import type { MfaCredential } from '../types.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readPasskeySignIn } from './request-bodies.ts'

const passkeyFailed = () => new MfaError('passkey_failed', 'That passkey did not work. Try again.')

export const passkeyLogin = createEndpoint({
  method: 'post',
  path: '/mfa/passkey-login',
  readBody: readPasskeySignIn,
  run: async ({ req, options, body }) => {
    const { webauthnChallenge, ...challenge } = await attemptChallenge(req.payload, {
      token: body.token,
      purpose: 'passkey_sign_in',
    })
    const findCredential = () =>
      req.payload.db.findOne<MfaCredential>({
        collection: MFA_CREDENTIALS,
        where: { credentialId: { equals: body.credential.id }, kind: { equals: 'passkey' } },
        req,
      })
    const owner = await findCredential()
    if (!owner || !webauthnChallenge) {
      throw new MfaError(
        'passkey_failed',
        'This passkey is not linked to an account. Sign in with your password.',
      )
    }
    return runWithLockedUser(req, owner.userKey, async (user) => {
      await finishChallenge(req, challenge)
      const credential = await findCredential()
      const isValid =
        credential?.userKey === owner.userKey &&
        (await verifyPasskey(req, options, {
          response: body.credential,
          challenge: webauthnChallenge,
          credential,
          isOnlyFactor: true,
        }))
      if (!isValid) throw passkeyFailed()
      return startSession(req, options, { user, passedSecondStep: true })
    })
  },
})
