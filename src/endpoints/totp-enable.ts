import { attemptChallenge } from '../challenges/attempt-challenge.ts'
import { cancelOpenSteps } from '../challenges/cancel-open-steps.ts'
import { challengeExpired } from '../challenges/challenge-expired.ts'
import { finishChallenge } from '../challenges/finish-challenge.ts'
import { ensureRecoveryCodes } from '../methods/ensure-recovery-codes.ts'
import { findTotpStep } from '../methods/find-totp-step.ts'
import { getAccount } from '../methods/get-account.ts'
import { getStatus } from '../methods/get-status.ts'
import { sendNotice } from '../methods/send-notice.ts'
import { updateAccount } from '../methods/update-account.ts'
import { MfaError } from '../mfa-error.ts'
import { getSession } from '../sessions/get-session.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readTotpEnable } from './request-bodies.ts'

export const totpEnable = createEndpoint({
  method: 'post',
  path: '/mfa/totp',
  readBody: readTotpEnable,
  run: async ({ req, options, body }) => {
    const { payload } = req
    const { userKey, email } = getSession(req)
    const challenge = await attemptChallenge(payload, {
      token: body.token,
      purpose: 'register',
      userKey,
    })
    const { totpPendingSecret } = await getAccount(payload, userKey)
    if (!totpPendingSecret) throw challengeExpired()
    const step = findTotpStep(payload, { encryptedSecret: totpPendingSecret, code: body.code })
    if (step === null) {
      throw new MfaError('invalid_code', 'That code is not right. Check it and try again.')
    }

    const recoveryCodes = await runWithLockedUser(req, userKey, async () => {
      await finishChallenge(req, challenge)
      const enabled = await updateAccount(payload, {
        req,
        userKey,
        data: { totpSecret: totpPendingSecret, totpPendingSecret: null, totpLastStep: step },
        onlyIf: { totpPendingSecret: { equals: totpPendingSecret } },
      })
      if (!enabled) throw challengeExpired()
      await cancelOpenSteps(req, userKey)
      return ensureRecoveryCodes(req, userKey)
    })
    await sendNotice(payload, options, {
      email,
      title: 'Authenticator app added',
      message: 'Codes from your authenticator app can now be used to sign in to your account.',
    })
    return { status: await getStatus(payload, userKey), recoveryCodes }
  },
})
