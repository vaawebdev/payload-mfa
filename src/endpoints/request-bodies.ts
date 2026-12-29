import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { CREDENTIAL_NAME_MAX_LENGTH } from '../constants.ts'
import type { MfaCredentialKind, MfaMethod } from '../types.ts'
import { badRequest, readObject, readOneOf, readText } from './read-value.ts'

const CODE_METHODS = ['totp', 'email', 'recovery'] as const satisfies MfaMethod[]
const CREDENTIAL_KINDS = ['passkey', 'security_key'] as const satisfies MfaCredentialKind[]

const readToken = (value: unknown) => readText(value, { max: 64 })

const readCode = (value: unknown) => readText(value, { min: 6, max: 32, trim: true })

const readCredential = (value: unknown): unknown => {
  const credential = readObject(value)
  readText(credential.id, { max: 2048 })
  readText(credential.rawId, { max: 2048 })
  readText(readObject(credential.response).clientDataJSON, { max: 8192 })
  if (credential.type !== 'public-key') throw badRequest()
  return credential
}

export const readLogin = (body: unknown) => {
  const { email, password } = readObject(body)
  return {
    email: readText(email, { min: 1, max: 254, trim: true }),
    password: readText(password, { min: 1, max: 1024 }),
  }
}

export const readTokenOnly = (body: unknown) => ({ token: readToken(readObject(body).token) })

export const readTotpEnable = (body: unknown) => {
  const { token, code } = readObject(body)
  return { token: readToken(token), code: readCode(code) }
}

export const readPasskeySignIn = (body: unknown) => {
  const { token, credential } = readObject(body)
  return {
    token: readToken(token),
    credential: readCredential(credential) as AuthenticationResponseJSON,
  }
}

export const readStep = (body: unknown) => {
  const { method, code } = readObject(body)
  if (method === 'passkey') return { method, ...readPasskeySignIn(body) } as const
  return {
    ...readTokenOnly(body),
    method: readOneOf(method, CODE_METHODS),
    code: readCode(code),
  }
}

export const readCredentialKind = (body: unknown) => ({
  kind: readOneOf(readObject(body).kind, CREDENTIAL_KINDS),
})

export const readCredentialCreate = (body: unknown) => {
  const { token, credential } = readObject(body)
  return {
    token: readToken(token),
    credential: readCredential(credential) as RegistrationResponseJSON,
  }
}

export const readCredentialRename = (body: unknown) => ({
  name: readText(readObject(body).name, { min: 1, max: CREDENTIAL_NAME_MAX_LENGTH, trim: true }),
})
