import { generateRegistrationOptions, type AuthenticatorTransport } from '@simplewebauthn/server'
import { createChallenge } from '../challenges/create-challenge.ts'
import { assertCanAddCredential } from '../methods/assert-can-add-credential.ts'
import { getCredentials } from '../methods/get-credentials.ts'
import { getSession } from '../sessions/get-session.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { runWithLockedUser } from '../sessions/run-with-locked-user.ts'
import { createEndpoint } from './create-endpoint.ts'
import { readCredentialKind } from './request-bodies.ts'

const selection = {
  passkey: { residentKey: 'required', userVerification: 'required' },
  security_key: {
    authenticatorAttachment: 'cross-platform',
    residentKey: 'discouraged',
    userVerification: 'preferred',
  },
} as const

export const credentialOptions = createEndpoint({
  method: 'post',
  path: '/mfa/credentials/options',
  readBody: readCredentialKind,
  run: async ({ req, options, body: { kind } }) => {
    const { payload } = req
    const { userId, email } = getSession(req)
    const credentials = await getCredentials(payload, userId)
    assertCanAddCredential(credentials)
    const registrationOptions = await generateRegistrationOptions({
      rpName: options.name,
      rpID: new URL(options.serverURL).hostname,
      userID: new TextEncoder().encode(userId),
      userName: email,
      userDisplayName: email,
      attestationType: 'none',
      authenticatorSelection: selection[kind],
      excludeCredentials: credentials.map(({ credentialId, transports }) => ({
        id: credentialId,
        transports: transports as AuthenticatorTransport[],
      })),
    })
    const token = await runWithLockedUser(req, userId, async () => {
      await requireConfirmation(req, options)
      return createChallenge(req, {
        purpose: 'register',
        userId,
        credentialKind: kind,
        webauthnChallenge: registrationOptions.challenge,
      })
    })
    return { token, registrationOptions }
  },
})
