import type { Payload } from 'payload'
import { MAX_FAILURES } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaMethod, MfaOptions, UserKey } from '../types.ts'
import { countCodeAttempt } from './count-code-attempt.ts'
import { lockCodes } from './lock-codes.ts'
import { updateAccount } from './update-account.ts'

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

  const { failures } = await countCodeAttempt(payload, options, userKey)
  try {
    return await task()
  } catch (error) {
    const isWrongCode = error instanceof MfaError && error.data?.code === 'invalid_code'
    if (!isWrongCode) {
      const onlyIf = { failures: { greater_than: 0 } }
      await updateAccount(payload, { userKey, data: { failures: { $inc: -1 } }, onlyIf })
    } else if (failures >= MAX_FAILURES) {
      await lockCodes(payload, options, userKey)
    }
    throw error
  }
}
