import type { PayloadRequest } from 'payload'
import { cancelOpenSteps } from '../challenges/cancel-open-steps.ts'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import { getSession } from '../sessions/get-session.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import type { MfaNoticeEmail, MfaOptions, MfaStatusOutput, UserKey } from '../types.ts'
import { getStatus } from './get-status.ts'
import { hasOwnMethod } from './has-own-method.ts'
import { sendNotice } from './send-notice.ts'

export type MethodsChange = {
  notice: MfaNoticeEmail
  recoveryCodes?: string[] | null
}

const readFinalStatus = async (req: PayloadRequest, userKey: UserKey) => {
  const status = await getStatus(req, userKey)
  if (hasOwnMethod(status)) return status

  await req.payload.db.deleteMany({
    collection: MFA_RECOVERY_CODES,
    where: { userKey: { equals: userKey } },
    req,
  })
  return { ...status, recoveryCodesLeft: 0 }
}

export const changeMethods = async (
  req: PayloadRequest,
  options: MfaOptions,
  change: (userKey: UserKey) => Promise<MethodsChange | null>,
): Promise<MfaStatusOutput> => {
  const { userKey, email } = getSession(req)
  const { status, done } = await runWithLockedUser(req, userKey, async () => {
    const done = await change(userKey)
    if (done) await cancelOpenSteps(req, userKey)
    return { done, status: await readFinalStatus(req, userKey) }
  })
  if (done) await sendNotice(req.payload, options, { email, ...done.notice })
  return { status, recoveryCodes: done?.recoveryCodes ?? null }
}
