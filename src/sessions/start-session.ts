import { generatePayloadCookie, getFieldsToSign, jwtSign, type PayloadRequest } from 'payload'
import { addSessionToUser } from 'payload/shared'
import { SIGNING_IN_CONTEXT } from '../constants.ts'
import { requireSecondStep } from '../hooks/require-second-step.ts'
import type { MfaOptions, MfaUser } from '../types.ts'
import { isLocked } from './assert-not-locked.ts'
import { assertVerified } from './assert-verified.ts'
import { getUsersCollection } from './get-users-collection.ts'
import { rememberConfirmation } from './remember-confirmation.ts'
import { toUserKey } from './user-key.ts'

export type StartSessionInput = {
  user: MfaUser
  passedSecondStep: boolean
}

const createToken = async (req: PayloadRequest, lockedUser: MfaUser) => {
  const { payload } = req
  const collection = getUsersCollection(payload)
  let user: MfaUser = Object.assign(lockedUser, {
    collection: collection.slug,
    _strategy: 'local-jwt',
  })

  const { sid } = await addSessionToUser({
    collectionConfig: collection,
    payload,
    req,
    user: isLocked(user) ? user : Object.assign(user, { loginAttempts: 0, lockUntil: null }),
  })
  const fieldsToSign = getFieldsToSign({
    collectionConfig: collection,
    email: user.email,
    sid,
    user,
  })

  req.context[SIGNING_IN_CONTEXT] = true
  const siteHooks = collection.hooks.beforeLogin.filter((hook) => hook !== requireSecondStep)
  for (const hook of siteHooks) {
    user = (await hook({ collection, context: req.context, req, user })) || user
  }
  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collection.auth.tokenExpiration,
  })

  req.user = user
  for (const hook of collection.hooks.afterLogin) {
    user = (await hook({ collection, context: req.context, req, token, user })) || user
  }
  return { token, sessionId: sid }
}

export const startSession = async (
  req: PayloadRequest,
  options: MfaOptions,
  { user, passedSecondStep }: StartSessionInput,
): Promise<Response> => {
  const { payload } = req
  assertVerified(payload, user)
  const userKey = toUserKey(payload, user.id)
  const { token, sessionId } = await createToken(req, user)
  const headers = new Headers()
  const sessionCookie = generatePayloadCookie({
    collectionAuthConfig: getUsersCollection(payload).auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })
  headers.append('Set-Cookie', sessionCookie)
  if (passedSecondStep && sessionId) {
    headers.append('Set-Cookie', await rememberConfirmation(req, options, { userKey, sessionId }))
  }
  return Response.json({ ok: true }, { headers })
}
