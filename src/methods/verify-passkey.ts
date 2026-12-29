import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/server'
import type { PayloadRequest } from 'payload'
import { MFA_CREDENTIALS } from '../constants.ts'
import type { MfaCredential, MfaOptions } from '../types.ts'

export type VerifyPasskeyInput = {
  response: AuthenticationResponseJSON
  challenge: string
  credential: MfaCredential
  isOnlyFactor: boolean
}

export const verifyPasskey = async (
  req: PayloadRequest,
  options: MfaOptions,
  { response, challenge, credential, isOnlyFactor }: VerifyPasskeyInput,
): Promise<boolean> => {
  const { payload } = req
  const { origin, hostname } = new URL(options.serverURL)
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRPID: hostname,
    requireUserVerification: isOnlyFactor,
    credential: {
      id: credential.credentialId,
      publicKey: new Uint8Array(Buffer.from(credential.publicKey, 'base64url')),
      counter: credential.counter,
    },
  }).catch((error: unknown) => {
    payload.logger.warn({ err: error }, 'Rejected a passkey')
    return null
  })
  if (!verification?.verified) return false

  await payload.db.updateOne({
    collection: MFA_CREDENTIALS,
    id: credential.id,
    data: {
      counter: verification.authenticationInfo.newCounter,
      lastUsedAt: new Date().toISOString(),
    },
    req,
  })
  return true
}
