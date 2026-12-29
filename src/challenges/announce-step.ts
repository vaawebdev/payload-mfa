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
  if (!step.methods.includes('email')) return { ...step, resendInSeconds: null }

  const resendInSeconds = await sendEmailCode(payload, options, { userKey, email }).catch(
    (error: unknown) => {
      if (step.methods.length === 1) throw error
      return 0
    },
  )
  return { ...step, resendInSeconds }
}
