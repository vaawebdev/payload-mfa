import type { PayloadRequest } from 'payload'
import { MFA_CHALLENGES } from '../constants.ts'
import { updateAccount } from '../methods/update-account.ts'

export const cancelPendingSteps = async (req: PayloadRequest, userId: string): Promise<void> => {
  const isOwnChange = String(req.user?.id) === userId
  await req.payload.db.deleteMany({
    collection: MFA_CHALLENGES,
    where: { userId: { equals: userId } },
    req,
  })
  await updateAccount(req.payload, {
    req,
    userId,
    data: {
      emailCodeHash: null,
      emailCodeSentAt: null,
      ...(!isOwnChange && { confirmationHash: null, confirmedAt: null }),
    },
  })
}
