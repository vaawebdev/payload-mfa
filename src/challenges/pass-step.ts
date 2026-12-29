import type { AuthenticationResponseJSON } from '@simplewebauthn/server'
import type { PayloadRequest } from 'payload'
import { getCredentials } from '../methods/get-credentials.ts'
import { getStatus } from '../methods/get-status.ts'
import { listMethods } from '../methods/list-methods.ts'
import { redeemCode } from '../methods/redeem-code.ts'
import { verifyPasskey } from '../methods/verify-passkey.ts'
import { MfaError } from '../mfa-error.ts'
import { toUserKey } from '../sessions/user-key.ts'
import type { MfaChallenge, MfaMethod, MfaOptions, MfaUser } from '../types.ts'
import { finishChallenge } from './finish-challenge.ts'

export type StepAnswer =
  | { method: 'passkey'; credential: AuthenticationResponseJSON }
  | { method: Exclude<MfaMethod, 'passkey'>; code: string }

export type PassStepInput = {
  challenge: MfaChallenge
  user: MfaUser
  answer: StepAnswer
}

const WRONG_CODE_MESSAGES = {
  totp: 'That code is wrong or was already used. Try the next one your app shows.',
  email: 'That code is wrong or expired. Check it or send a new one.',
  recovery: 'That code is wrong or was already used. Try another one.',
}

const checkPasskey = async (
  req: PayloadRequest,
  options: MfaOptions,
  { challenge, user }: PassStepInput,
  response: AuthenticationResponseJSON,
) => {
  const credentials = await getCredentials(req, toUserKey(req.payload, user.id))
  const credential = credentials.find(({ credentialId }) => credentialId === response.id)
  const isValid =
    credential &&
    challenge.webauthnChallenge &&
    (await verifyPasskey(req, options, {
      response,
      challenge: challenge.webauthnChallenge,
      credential,
      isOnlyFactor: false,
    }))
  if (!isValid) throw new MfaError('passkey_failed', 'That passkey did not work. Try again.')
}

export const passStep = async (
  req: PayloadRequest,
  options: MfaOptions,
  input: PassStepInput,
): Promise<void> => {
  const { challenge, user, answer } = input
  const userKey = toUserKey(req.payload, user.id)
  await finishChallenge(req, challenge)
  const methods = listMethods(options, await getStatus(req, userKey))
  if (!methods.includes(answer.method)) {
    throw new MfaError('method_unavailable', 'Use another way to verify.')
  }

  if (answer.method === 'passkey') {
    await checkPasskey(req, options, input, answer.credential)
  } else if (!(await redeemCode(req, { userKey, email: user.email, ...answer }))) {
    throw new MfaError('invalid_code', WRONG_CODE_MESSAGES[answer.method])
  }
}
