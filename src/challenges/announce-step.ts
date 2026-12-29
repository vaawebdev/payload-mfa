import type { Payload } from 'payload'
import { sendEmailCode } from '../methods/send-email-code.ts'
import type { MfaOptions, MfaStepOutput, UserKey } from '../types.ts'
import type { CreatedStep } from './create-step.ts'

export const announceStep = async (
  payload: Payload,
  options: MfaOptions,
  userKey: UserKey,
  { email, ...step }: CreatedStep,
): Promise<MfaStepOutput> => {
  const resendInSeconds = step.methods.includes('email')
    ? await sendEmailCode(payload, options, { userKey, email })
    : null
  return { ...step, resendInSeconds }
}
