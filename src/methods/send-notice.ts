import { setTimeout as wait } from 'node:timers/promises'
import { after } from 'next/server.js'
import type { Payload } from 'payload'
import { NOT_YOU_ADVICE, NOTICE_WAIT_MS } from '../constants.ts'
import type { MfaNoticeEmail, MfaOptions } from '../types.ts'
import { logEmailFailure } from './log-email-failure.ts'

export type SendNoticeInput = {
  email: string
  advice?: string
} & MfaNoticeEmail

const send = async (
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

const isKeptRunning = (task: Promise<void>): boolean => {
  try {
    after(task)
    return true
  } catch {
    return false
  }
}

export const sendNotice = async (
  payload: Payload,
  options: MfaOptions,
  input: SendNoticeInput,
): Promise<void> => {
  const notice = send(payload, options, input)
  if (!isKeptRunning(notice)) await Promise.race([notice, wait(NOTICE_WAIT_MS)])
}
