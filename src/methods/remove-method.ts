import type { PayloadRequest } from 'payload'
import { cancelOpenSteps } from '../challenges/cancel-open-steps.ts'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import { getSession } from '../sessions/get-session.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import type { MfaNoticeEmail, MfaOptions, MfaStatusOutput, UserKey } from '../types.ts'
import { getStatus } from './get-status.ts'
import { hasOwnMethod } from './has-own-method.ts'
import { sendNotice } from './send-notice.ts'

export const removeMethod = async (
  req: PayloadRequest,
  options: MfaOptions,
  remove: (userKey: UserKey) => Promise<MfaNoticeEmail | null>,
): Promise<MfaStatusOutput> => {
  const { payload } = req
  const { userKey, email } = getSession(req)
  const { status, notice } = await runWithLockedUser(req, userKey, async () => {
    await requireConfirmation(req, options)
    const notice = await remove(userKey)
    if (notice) await cancelOpenSteps(req, userKey)
    const status = await getStatus(payload, userKey, req)
    if (hasOwnMethod(status)) return { status, notice }

    await payload.db.deleteMany({
      collection: MFA_RECOVERY_CODES,
      where: { userKey: { equals: userKey } },
      req,
    })
    return { status: { ...status, recoveryCodesLeft: 0 }, notice }
  })
  if (notice) await sendNotice(payload, options, { email, ...notice })
  return { status, recoveryCodes: null }
}
