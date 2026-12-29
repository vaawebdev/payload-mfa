import type { CollectionBeforeLoginHook } from 'payload'
import { cancelPendingSteps } from '../challenges/cancel-pending-steps.ts'
import {
  PASSWORD_RESET_CONTEXT,
  SECOND_STEP_PASSED_CONTEXT,
  SIGNING_IN_CONTEXT,
} from '../constants.ts'
import { findUser } from '../sessions/find-user.ts'
import { toUserKey } from '../sessions/user-key.ts'
import { SecondStepRequired } from '../sessions/second-step-required.ts'

export const requireSecondStep: CollectionBeforeLoginHook = async ({ collection, req, user }) => {
  if (req.context[SECOND_STEP_PASSED_CONTEXT]) {
    req.context[SIGNING_IN_CONTEXT] = true
    return user
  }

  const pathname = req.pathname?.replace(/\/$/, '')
  const isFirstUser = pathname?.endsWith(`/${collection.slug}/first-register`)
  if (!req.context[PASSWORD_RESET_CONTEXT] && !isFirstUser) {
    throw new SecondStepRequired({ id: user.id, email: user.email, hash: user.hash })
  }

  const userKey = toUserKey(req.payload, user.id)
  await cancelPendingSteps(req, userKey)
  const saved = await findUser(req.payload, userKey, req)
  const sessions = (user.sessions ?? []).slice(0, -1)
  await req.payload.db.updateOne({
    collection: collection.slug,
    id: user.id,
    data: { ...saved, sessions },
    req,
    returning: false,
  })
  req.context[SIGNING_IN_CONTEXT] = true
  return { ...user, sessions }
}
