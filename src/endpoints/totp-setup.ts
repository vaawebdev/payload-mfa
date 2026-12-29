import { Secret } from 'otpauth'
import { createChallenge } from '../challenges/create-challenge.ts'
import { encryptSecret } from '../crypto/encrypt-secret.ts'
import { createTotp } from '../methods/create-totp.ts'
import { getStatus } from '../methods/get-status.ts'
import { TOTP_SECRET_BYTES } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import { getSession } from '../sessions/get-session.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'

export const totpSetup = createEndpoint({
  method: 'post',
  path: '/mfa/totp/setup',
  run: async ({ req, options }) => {
    const { userKey, email } = getSession(req)
    const secret = new Secret({ size: TOTP_SECRET_BYTES }).base32
    const token = await runWithLockedUser(req, userKey, async () => {
      await requireConfirmation(req, options)
      if ((await getStatus(req, userKey)).hasTotp) {
        throw new MfaError('method_unavailable', 'Remove the current authenticator app first.')
      }
      const totpSecret = encryptSecret(req.payload.secret, secret)
      return createChallenge(req, { purpose: 'register', userKey, totpSecret })
    })
    const url = createTotp({ secret, issuer: options.name, label: email }).toString()
    return { token, secret, url }
  },
})
