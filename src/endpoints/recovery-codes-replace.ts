import { cancelOpenSteps } from '../challenges/cancel-open-steps.ts'
import { getStatus } from '../methods/get-status.ts'
import { hasOwnMethod } from '../methods/has-own-method.ts'
import { replaceRecoveryCodes } from '../methods/replace-recovery-codes.ts'
import { sendNotice } from '../methods/send-notice.ts'
import { MfaError } from '../mfa-error.ts'
import { getSession } from '../sessions/get-session.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'

export const recoveryCodesReplace = createEndpoint({
  method: 'post',
  path: '/mfa/recovery-codes',
  run: async ({ req, options }) => {
    const { payload } = req
    const { userKey, email } = getSession(req)
    const status = await getStatus(payload, userKey)
    if (!hasOwnMethod(status)) {
      throw new MfaError('method_unavailable', 'Add a passkey or an authenticator app first.')
    }
    const recoveryCodes = await runWithLockedUser(req, userKey, async () => {
      await requireConfirmation(req, options)
      await cancelOpenSteps(req, userKey)
      return replaceRecoveryCodes(req, userKey)
    })
    await sendNotice(payload, options, {
      email,
      title: 'Recovery codes replaced',
      message: 'Your old recovery codes no longer work.',
    })
    return { status: { ...status, recoveryCodesLeft: recoveryCodes.length }, recoveryCodes }
  },
})
