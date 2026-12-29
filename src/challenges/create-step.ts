import type { PayloadRequest } from 'payload'
import { getCredentials } from '../methods/get-credentials.ts'
import { getPasskeyOptions } from '../methods/get-passkey-options.ts'
import { getStatus } from '../methods/get-status.ts'
import { isUsableHere } from '../methods/is-usable-here.ts'
import { listMethods } from '../methods/list-methods.ts'
import { toUserKey } from '../sessions/user-key.ts'
import type { MfaOptions, MfaStepOutput, MfaUser } from '../types.ts'
import { createChallenge } from './create-challenge.ts'

export type CreateStepInput = {
  purpose: 'sign_in' | 'confirm'
  user: MfaUser
}

export type CreatedStep = Omit<MfaStepOutput, 'resendInSeconds'> & {
  email: string
}

export const createStep = async (
  req: PayloadRequest,
  options: MfaOptions,
  { purpose, user }: CreateStepInput,
): Promise<CreatedStep> => {
  const userKey = toUserKey(req.payload, user.id)
  const methods = listMethods(options, await getStatus(req, userKey))
  const credentials = (await getCredentials(req, userKey)).filter(isUsableHere(options))
  const passkeyOptions = methods.includes('passkey')
    ? await getPasskeyOptions(options, credentials)
    : null
  const webauthnChallenge = passkeyOptions?.challenge
  const token = await createChallenge(req, { purpose, userKey, webauthnChallenge })
  return { token, methods, passkeyOptions, email: user.email }
}
