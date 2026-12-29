import type { PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'
import type { CollectionSlug, PayloadRequest, TypedUser, UserSession } from 'payload'

export type UserKey = `${string}:${string}`

export type MfaUser = TypedUser & {
  apiKey?: string | null
  email: string
  hash?: string | null
  sessions?: UserSession[]
  lockUntil?: Date | string | null
  _verified?: boolean | null
}

export type CanResetUser = (args: { req: PayloadRequest }) => boolean | Promise<boolean>

export type MfaPluginConfig = {
  name: string
  serverURL?: string
  disabled?: boolean
  required?: boolean
  canResetUser?: CanResetUser
  confirmCollections?: CollectionSlug[]
  generateCodeEmail: (args: MfaCodeEmail) => Promise<MfaEmail>
  generateNoticeEmail: (args: MfaNoticeEmail) => Promise<MfaEmail>
}

export type MfaOptions = MfaPluginConfig & {
  serverURL: string
  required: boolean
}

export type MfaEmail = {
  subject: string
  html: string
}

export type MfaCodeEmail = {
  code: string
  minutes: number
}

export type MfaNoticeEmail = {
  title: string
  message: string
}

export type MfaMethod = 'passkey' | 'totp' | 'email' | 'recovery'

export type MfaCredentialKind = 'passkey' | 'security_key'

export type MfaChallengePurpose = 'sign_in' | 'passkey_sign_in' | 'confirm' | 'register'

export type MfaChallenge = {
  id: string
  token: string
  purpose: MfaChallengePurpose
  userKey?: UserKey | null
  webauthnChallenge?: string | null
  totpSecret?: string | null
  credentialKind?: MfaCredentialKind | null
  attempts: number
  used: boolean
  expiresAt: string
}

export type MfaCredential = {
  id: string
  userKey: UserKey
  rpId: string
  kind: MfaCredentialKind
  name: string
  credentialId: string
  publicKey: string
  counter: number
  transports: string[]
  createdAt: string
  lastUsedAt?: string | null
}

export type MfaAccount = {
  id: string
  userKey: UserKey
  totpSecret?: string | null
  totpLastStep: number
  emailCodeHash?: string | null
  emailCodeExpiresAt?: string | null
  emailCodeSentAt?: string | null
  failures: number
  lockedUntil?: string | null
  confirmationHash?: string | null
  confirmedAt?: string | null
}

export type MfaStepOutput = {
  token: string
  methods: MfaMethod[]
  passkeyOptions: PublicKeyCredentialRequestOptionsJSON | null
  resendInSeconds: number | null
}

export type MfaStatusCredential = Pick<
  MfaCredential,
  'id' | 'rpId' | 'kind' | 'name' | 'createdAt' | 'lastUsedAt'
>

export type MfaStatus = {
  credentials: MfaStatusCredential[]
  hasTotp: boolean
  recoveryCodesLeft: number
}

export type MfaStatusOutput = {
  status: MfaStatus
  recoveryCodes: string[] | null
}
