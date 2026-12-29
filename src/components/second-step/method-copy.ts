import type { MfaMethod } from '../../types.ts'

export type MethodCopy = {
  title: string
  description: string
  choose: string
}

export const METHOD_COPY: Record<MfaMethod, MethodCopy> = {
  passkey: {
    title: 'Confirm with your passkey',
    description: 'Use a passkey or security key you added to your account.',
    choose: 'Use a passkey or security key',
  },
  totp: {
    title: 'Enter your code',
    description: 'Open your authenticator app and enter the 6-digit code.',
    choose: 'Use an authenticator app',
  },
  email: {
    title: 'Check your email',
    description: 'Enter the 6-digit code we sent to your account email.',
    choose: 'Get a code by email',
  },
  recovery: {
    title: 'Enter a recovery code',
    description: 'Each recovery code works once.',
    choose: 'Use a recovery code',
  },
}
