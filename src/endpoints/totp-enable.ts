import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { challengeExpired } from '../challenges/challenge-expired.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { changeMethods } from '../methods/change-methods.ts'
import { ensureRecoveryCodes } from '../methods/ensure-recovery-codes.ts'
import { findTotpStep } from '../methods/find-totp-step.ts'
import { updateAccount } from '../methods/update-account.ts'
import { MfaError } from '../mfa-error.ts'
import { getSession } from '../sessions/get-session.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readTotpEnable } from './request-bodies.ts'

export const totpEnable = createEndpoint({
  method: 'post',
  path: '/mfa/totp',
  readBody: readTotpEnable,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const { totpSecret, ...challenge } = await attemptChallenge(payload, {
      token: body.token,
      purpose: 'register',
      userKey: getSession(req).userKey,
    })
    if (!totpSecret) throw challengeExpired()
    const step = findTotpStep(payload, { encryptedSecret: totpSecret, code: body.code })
    if (step === null) {
      throw new MfaError('invalid_code', 'That code is not right. Check it and try again.')
    }

    return changeMethods(req, options, async (userKey) => {
      await finishChallenge(req, challenge)
      const enabled = await updateAccount(payload, {
        req,
        userKey,
        data: { totpSecret, totpLastStep: step },
        onlyIf: { totpSecret: { exists: false } },
      })
      if (!enabled) throw challengeExpired()
      return {
        recoveryCodes: await ensureRecoveryCodes(req, userKey),
        notice: {
          title: 'Authenticator app added',
          message: 'Codes from your authenticator app can now be used to sign in to your account.',
        },
      }
    })
  },
})
