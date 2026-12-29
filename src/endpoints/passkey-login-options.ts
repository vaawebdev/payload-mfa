import { createChallenge } from '../challenges/create-challenge.ts'
import { getPasskeyOptions } from '../methods/get-passkey-options.ts'
import { createEndpoint } from './create-endpoint.ts'

export const passkeyLoginOptions = createEndpoint({
  method: 'post',
  path: '/mfa/passkey-login/options',
  run: async ({ req, options }) => {
    const passkeyOptions = await getPasskeyOptions(options, [])
    const token = await createChallenge(req, {
      purpose: 'passkey_sign_in',
      webauthnChallenge: passkeyOptions.challenge,
    })
    return { token, passkeyOptions }
  },
})
