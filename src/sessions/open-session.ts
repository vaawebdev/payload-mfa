import { generatePayloadCookie, getFieldsToSign, jwtSign, type PayloadRequest } from 'payload'
import { addSessionToUser } from 'payload/shared'
import { SECOND_STEP_PASSED_CONTEXT } from '../constants.ts'
import type { MfaOptions, MfaUser, UserKey } from '../types.ts'
import { getUsersCollection } from './get-users-collection.ts'
import { rememberConfirmation } from './remember-confirmation.ts'
import { runWithLockedUser } from './run-with-locked-user.ts'

export type OpenSessionInput = {
  userKey: UserKey
  passedSecondStep: boolean
  checkUser: (user: MfaUser) => Promise<void> | void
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
    user: Object.assign(user, { loginAttempts: 0, lockUntil: null }),
  })
  const fieldsToSign = getFieldsToSign({
    collectionConfig: collection,
    email: user.email,
    sid,
    user,
  })

  req.context[SECOND_STEP_PASSED_CONTEXT] = true
  for (const hook of collection.hooks.beforeLogin) {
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

export const openSession = async (
  req: PayloadRequest,
  options: MfaOptions,
  { userKey, passedSecondStep, checkUser }: OpenSessionInput,
): Promise<Response> => {
  const { config } = req.payload
  const cookies = await runWithLockedUser(req, userKey, async (user) => {
    await checkUser(user)
    const { token, sessionId } = await createToken(req, user)
    const sessionCookie = generatePayloadCookie({
      collectionAuthConfig: getUsersCollection(req.payload).auth,
      cookiePrefix: config.cookiePrefix,
      token,
    })
    if (!passedSecondStep || !sessionId) return [sessionCookie]
    return [sessionCookie, await rememberConfirmation(req, options, { userKey, sessionId })]
  })
  const headers = new Headers()
  for (const cookie of cookies) headers.append('Set-Cookie', cookie)
  return Response.json({ ok: true }, { headers })
}
