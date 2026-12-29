import type { Payload } from 'payload'
import { NOT_YOU_ADVICE } from '../constants.ts'
import type { MfaNoticeEmail, MfaOptions } from '../types.ts'
import { logEmailFailure } from './log-email-failure.ts'

export type SendNoticeInput = {
  email: string
  advice?: string
} & MfaNoticeEmail

export const sendNotice = async (
  payload: Payload,
  options: MfaOptions,
  { email, title, message, advice = NOT_YOU_ADVICE }: SendNoticeInput,
): Promise<void> => {
  try {
    const { subject, html } = await options.generateNoticeEmail({
      title,
      message: `${message} ${advice}`,
    })
    await payload.sendEmail({ to: email, subject, html })
  } catch (error) {
    logEmailFailure(payload, error, 'Failed to send a security notice')
  }
}
