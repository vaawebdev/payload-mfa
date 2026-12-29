import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { verifyPasskey } from '../methods/verify-passkey.ts'
import { MFA_CREDENTIALS } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaCredential } from '../types.ts'
import { openSession } from '../sessions/open-session.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readPasskeySignIn } from './request-bodies.ts'

const passkeyFailed = () => new MfaError('passkey_failed', 'That passkey did not work. Try again.')

export const passkeyLogin = createEndpoint({
  method: 'post',
  path: '/mfa/passkey-login',
  readBody: readPasskeySignIn,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const challenge = await attemptChallenge(payload, {
      token: body.token,
      purpose: 'passkey_sign_in',
    })
    const findCredential = () =>
      payload.db.findOne<MfaCredential>({
        collection: MFA_CREDENTIALS,
        where: { credentialId: { equals: body.credential.id }, kind: { equals: 'passkey' } },
        req,
      })
    const credential = await findCredential()
    if (!credential || !challenge.webauthnChallenge) {
      throw new MfaError(
        'passkey_failed',
        'This passkey is not linked to an account. Sign in with your password.',
      )
    }
    const isValid = await verifyPasskey(payload, options, {
      response: body.credential,
      challenge: challenge.webauthnChallenge,
      credential,
      isOnlyFactor: true,
    })
    if (!isValid) throw passkeyFailed()

    return openSession(req, options, {
      userKey: credential.userKey,
      passedSecondStep: true,
      checkUser: async () => {
        if (!(await findCredential())) throw passkeyFailed()
        await finishChallenge(req, challenge)
      },
    })
  },
})
