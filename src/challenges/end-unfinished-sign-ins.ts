import type { PayloadRequest } from 'payload'
import { MFA_CHALLENGES } from '../constants.ts'
import { updateAccount } from '../methods/update-account.ts'
import type { UserKey } from '../types.ts'

export const endUnfinishedSignIns = async (
  req: PayloadRequest,
  userKey: UserKey,
): Promise<void> => {
  const isOwnChange = req.user && `${req.user.collection}:${req.user.id}` === userKey
  await req.payload.db.deleteMany({
    collection: MFA_CHALLENGES,
    where: { userKey: { equals: userKey } },
    req,
  })
  await updateAccount(req.payload, {
    req,
    userKey,
    data: {
      emailCodeHash: null,
      emailCodeSentAt: null,
      ...(!isOwnChange && { confirmationHash: null, confirmedAt: null }),
    },
  })
}
