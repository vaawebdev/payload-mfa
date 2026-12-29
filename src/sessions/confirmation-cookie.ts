import type { PayloadRequest } from 'payload'
import { generateCookie, parseCookies } from 'payload/shared'
import { CONFIRMATION_TTL_MS } from '../constants.ts'
import { hashCode } from '../crypto/hash-code.ts'
import type { MfaSession } from './get-session.ts'

const getCookieName = ({ payload }: PayloadRequest) =>
  `${payload.config.cookiePrefix}-mfa-confirmation`

export const readConfirmationToken = (req: PayloadRequest): string =>
  parseCookies(req.headers).get(getCookieName(req)) ?? ''

export const createConfirmationCookie = (
  req: PayloadRequest,
  { token, isSecure }: { token: string; isSecure: boolean },
): string =>
  generateCookie<string>({
    name: getCookieName(req),
    value: token,
    expires: new Date(Date.now() + CONFIRMATION_TTL_MS),
    httpOnly: true,
    path: '/',
    returnCookieAsObject: false,
    sameSite: 'Strict',
    secure: isSecure,
  })

export const hashConfirmation = (
  { payload }: PayloadRequest,
  { userKey, sessionId }: Pick<MfaSession, 'userKey' | 'sessionId'>,
  token: string,
): string =>
  hashCode({
    payloadSecret: payload.secret,
    label: 'mfa:confirmation',
    userKey,
    code: `${sessionId}:${token}`,
  })
