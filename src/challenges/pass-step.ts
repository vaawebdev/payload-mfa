import type { AuthenticationResponseJSON } from '@simplewebauthn/server'
import type { Payload } from 'payload'
import { MfaError } from '../mfa-error.ts'
import type { MfaChallenge, MfaMethod, MfaOptions, UserKey } from '../types.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { getStatus } from '../methods/get-status.ts'
import { listMethods } from '../methods/list-methods.ts'
import { verifyCode } from '../methods/verify-code.ts'
import { verifyPasskey } from '../methods/verify-passkey.ts'

export type StepAnswer =
  | { method: 'passkey'; credential: AuthenticationResponseJSON }
  | { method: Exclude<MfaMethod, 'passkey'>; code: string }

export type PassStepInput = {
  challenge: MfaChallenge
  userKey: UserKey
  email: string
  answer: StepAnswer
}

const WRONG_CODE_MESSAGES = {
  totp: 'That code is wrong or was already used. Try the next one your app shows.',
  email: 'That code is wrong or expired. Check it or send a new one.',
  recovery: 'That code is wrong or was already used. Try another one.',
}

const checkPasskey = async (
  payload: Payload,
  options: MfaOptions,
  { challenge, userKey }: PassStepInput,
  response: AuthenticationResponseJSON,
) => {
  const credentials = await getCredentials(payload, userKey)
  const credential = credentials.find(({ credentialId }) => credentialId === response.id)
  const isValid =
    credential &&
    challenge.webauthnChallenge &&
    (await verifyPasskey(payload, options, {
      response,
      challenge: challenge.webauthnChallenge,
      credential,
      isOnlyFactor: false,
    }))
  if (!isValid) throw new MfaError('passkey_failed', 'That passkey did not work. Try again.')
}

export const passStep = async (
  payload: Payload,
  options: MfaOptions,
  input: PassStepInput,
): Promise<void> => {
  const { userKey, email, answer } = input
  const methods = listMethods(await getStatus(payload, userKey))
  if (!methods.includes(answer.method)) {
    throw new MfaError('method_unavailable', 'Use another way to verify.')
  }

  if (answer.method === 'passkey') {
    await checkPasskey(payload, options, input, answer.credential)
  } else if (!(await verifyCode(payload, options, { userKey, email, ...answer }))) {
    throw new MfaError('invalid_code', WRONG_CODE_MESSAGES[answer.method])
  }
}
