import type { Payload } from 'payload'
import { MAX_FAILURES } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaMethod, MfaOptions, UserKey } from '../types.ts'
import { countCodeAttempt } from './count-code-attempt.ts'
import { lockCodes } from './lock-codes.ts'

export type WithCodeLimitInput = {
  userKey: UserKey
  method: MfaMethod
}

export const withCodeLimit = async <Output>(
  payload: Payload,
  options: MfaOptions,
  { userKey, method }: WithCodeLimitInput,
  task: () => Promise<Output>,
): Promise<Output> => {
  if (method === 'passkey') return task()

  const { failures } = await countCodeAttempt(payload, userKey)
  try {
    return await task()
  } catch (error) {
    const isWrongCode = error instanceof MfaError && error.data?.code === 'invalid_code'
    if (isWrongCode && failures >= MAX_FAILURES) await lockCodes(payload, options, userKey)
    throw error
  }
}
