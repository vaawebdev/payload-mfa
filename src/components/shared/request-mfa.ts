import { formatAdminURL } from 'payload/shared'
import type { MfaErrorCode } from '../../mfa-error.ts'

export const UNKNOWN_ERROR_MESSAGE = 'Something went wrong. Try again.'

export class MfaRequestError extends Error {
  readonly code: MfaErrorCode | null

  constructor(message: string, code: MfaErrorCode | null) {
    super(message)
    this.name = 'MfaRequestError'
    this.code = code
  }
}

export type MfaRequest = {
  apiRoute: string
  method?: 'DELETE' | 'PATCH' | 'POST'
  path: string
  body?: unknown
}

export const requestMfa = async <Output>({
  apiRoute,
  method = 'POST',
  path,
  body,
}: MfaRequest): Promise<Output> => {
  const response = await fetch(formatAdminURL({ apiRoute, path: `/mfa${path}` as const }), {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new MfaRequestError('You seem to be offline. Try again.', null)
  })
  const data = await response.json().catch(() => null)
  if (response.ok) return data as Output
  throw new MfaRequestError(data?.message ?? UNKNOWN_ERROR_MESSAGE, data?.code ?? null)
}
