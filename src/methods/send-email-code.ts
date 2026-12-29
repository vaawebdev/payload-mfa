import { randomInt } from 'node:crypto'
import type { Payload } from 'payload'
import { hashCode } from '../crypto/hash-code.ts'
import { EMAIL_CODE_COOLDOWN_MS, EMAIL_CODE_MINUTES, MINUTE_MS } from '../constants.ts'
import { MfaError } from '../mfa-error.ts'
import type { MfaOptions, UserKey } from '../types.ts'
import { findAccount } from './find-account.ts'
import { logEmailFailure } from './log-email-failure.ts'
import { updateAccount } from './update-account.ts'

export type SendEmailCodeInput = {
  userKey: UserKey
  email: string
}

const getSecondsLeft = (sentAt: string) =>
  Math.ceil((new Date(sentAt).getTime() + EMAIL_CODE_COOLDOWN_MS - Date.now()) / 1000)

export const sendEmailCode = async (
  payload: Payload,
  options: MfaOptions,
  { userKey, email }: SendEmailCodeInput,
): Promise<number> => {
  const code = String(randomInt(1_000_000)).padStart(6, '0')
  const sentAt = new Date()
  const emailCodeHash = hashCode({
    payloadSecret: payload.secret,
    label: 'mfa:email-code',
    userKey,
    email,
    code,
  })
  const claimed = await updateAccount(payload, {
    userKey,
    data: {
      emailCodeHash,
      emailCodeExpiresAt: new Date(sentAt.getTime() + EMAIL_CODE_MINUTES * MINUTE_MS).toISOString(),
      emailCodeSentAt: sentAt.toISOString(),
    },
    onlyIf: {
      or: [
        { emailCodeSentAt: { exists: false } },
        {
          emailCodeSentAt: {
            less_than: new Date(sentAt.getTime() - EMAIL_CODE_COOLDOWN_MS).toISOString(),
          },
        },
      ],
    },
  })
  if (!claimed) {
    const account = await findAccount(payload, userKey)
    return getSecondsLeft(account?.emailCodeSentAt ?? sentAt.toISOString())
  }

  try {
    const { subject, html } = await options.generateCodeEmail({ code, minutes: EMAIL_CODE_MINUTES })
    await payload.sendEmail({ to: email, subject, html })
  } catch (error) {
    logEmailFailure(payload, error, 'Failed to send a security code')
    await updateAccount(payload, {
      userKey,
      data: { emailCodeHash: null, emailCodeSentAt: null },
      onlyIf: { emailCodeHash: { equals: emailCodeHash } },
    })
    throw new MfaError('email_failed', 'We could not send the email. Try again in a moment.', 503)
  }
  return getSecondsLeft(sentAt.toISOString())
}
