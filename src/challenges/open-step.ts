import type { PayloadRequest } from 'payload'
import type { MfaOptions, MfaStepOutput, MfaUser, UserKey } from '../types.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { getPasskeyOptions } from '../methods/get-passkey-options.ts'
import { getStatus } from '../methods/get-status.ts'
import { listMethods } from '../methods/list-methods.ts'
import { sendEmailCode } from '../methods/send-email-code.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createChallenge } from './create-challenge.ts'

export type OpenStepInput = {
  purpose: 'sign_in' | 'confirm'
  userKey: UserKey
  email: string
  checkUser?: (user: MfaUser) => void
}

export const openStep = async (
  req: PayloadRequest,
  options: MfaOptions,
  { purpose, userKey, email, checkUser }: OpenStepInput,
): Promise<MfaStepOutput> => {
  const { payload } = req
  const methods = listMethods(await getStatus(payload, userKey))
  const passkeyOptions = methods.includes('passkey')
    ? await getPasskeyOptions(options, await getCredentials(payload, userKey))
    : null
  const webauthnChallenge = passkeyOptions?.challenge
  const token = await runWithLockedUser(req, userKey, async (user) => {
    checkUser?.(user)
    return createChallenge(req, { purpose, userKey, webauthnChallenge })
  })
  const resendInSeconds = methods.includes('email')
    ? await sendEmailCode(payload, options, { userKey, email })
    : null
  return { token, methods, passkeyOptions, resendInSeconds }
}
