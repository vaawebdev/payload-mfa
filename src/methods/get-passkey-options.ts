import {
  generateAuthenticationOptions,
  type AuthenticatorTransport,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/server'
import type { MfaCredential, MfaOptions } from '../types.ts'

export const getPasskeyOptions = (
  options: MfaOptions,
  credentials: MfaCredential[],
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  generateAuthenticationOptions({
    rpID: new URL(options.serverURL).hostname,
    userVerification: credentials.length > 0 ? 'preferred' : 'required',
    allowCredentials: credentials.map(({ credentialId, transports }) => ({
      id: credentialId,
      transports: transports as AuthenticatorTransport[],
    })),
  })
