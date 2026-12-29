import { verifyRegistrationResponse } from '@simplewebauthn/server'
import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { challengeExpired } from '../challenges/challenge-expired.ts'
import { cancelOpenSteps } from '../challenges/cancel-open-steps.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { assertCanAddCredential } from '../methods/assert-can-add-credential.ts'
import { ensureRecoveryCodes } from '../methods/ensure-recovery-codes.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { getStatus } from '../methods/get-status.ts'
import { pickCredentialName } from '../methods/pick-credential-name.ts'
import { sendNotice } from '../methods/send-notice.ts'
import { MFA_CREDENTIALS } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import { getSession } from '../sessions/get-session.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readCredentialCreate } from './request-bodies.ts'

export const credentialCreate = createEndpoint({
  method: 'post',
  path: '/mfa/credentials',
  readBody: readCredentialCreate,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const { userKey, email } = getSession(req)
    const challenge = await attemptChallenge(payload, {
      token: body.token,
      purpose: 'register',
      userKey,
    })
    const { credentialKind: kind, webauthnChallenge } = challenge
    if (!kind || !webauthnChallenge) throw challengeExpired()

    const { origin, hostname } = new URL(options.serverURL)
    const verification = await verifyRegistrationResponse({
      response: body.credential,
      expectedChallenge: webauthnChallenge,
      expectedOrigin: origin,
      expectedRPID: hostname,
      requireUserVerification: kind === 'passkey',
    }).catch((error: unknown) => {
      payload.logger.warn({ err: error }, 'Rejected a new passkey')
      return null
    })
    if (!verification?.verified) {
      throw new MfaError('passkey_failed', 'That did not work. Try adding it again.')
    }

    const { credential, aaguid } = verification.registrationInfo
    const { name, recoveryCodes } = await runWithLockedUser(req, userKey, async () => {
      const credentials = await getCredentials(payload, userKey, req)
      assertCanAddCredential(credentials)
      const name = pickCredentialName({ kind, aaguid, credentials })
      await finishChallenge(req, challenge)
      await cancelOpenSteps(req, userKey)
      await payload.db.create({
        collection: MFA_CREDENTIALS,
        data: {
          userKey,
          kind,
          name,
          credentialId: credential.id,
          publicKey: Buffer.from(credential.publicKey).toString('base64url'),
          counter: credential.counter,
          transports: credential.transports ?? [],
          createdAt: new Date().toISOString(),
        },
        req,
      })
      return { name, recoveryCodes: await ensureRecoveryCodes(req, userKey) }
    })
    await sendNotice(payload, options, {
      email,
      title: kind === 'passkey' ? 'Passkey added' : 'Security key added',
      message: `"${name}" can now be used to sign in to your account.`,
    })
    return { status: await getStatus(payload, userKey), recoveryCodes }
  },
})
