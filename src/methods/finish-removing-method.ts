import type { PayloadRequest } from 'payload'
import { MFA_RECOVERY_CODES } from '../constants.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import type { MfaStatusOutput } from '../types.ts'
import { getStatus } from './get-status.ts'
import { hasOwnMethod } from './has-own-method.ts'

export const finishRemovingMethod = async (
  req: PayloadRequest,
  userId: string,
): Promise<MfaStatusOutput> => {
  const status = await runWithLockedUser(req, userId, async () => {
    const current = await getStatus(req.payload, userId, req)
    if (hasOwnMethod(current)) return current

    await req.payload.db.deleteMany({
      collection: MFA_RECOVERY_CODES,
      where: { userId: { equals: userId } },
      req,
    })
    return { ...current, recoveryCodesLeft: 0 }
  })
  return { status, recoveryCodes: null }
}
