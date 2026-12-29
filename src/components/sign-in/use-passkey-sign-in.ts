import {
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser'
import { useEffectEvent } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { CHALLENGE_TTL_MS, MINUTE_MS } from '../../constants.ts'
import { requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'

const AUTOFILL_REFRESH_MS = CHALLENGE_TTL_MS - MINUTE_MS

type PasskeyLoginOptions = {
  token: string
  passkeyOptions: PublicKeyCredentialRequestOptionsJSON
}

export type UsePasskeySignInOptions = {
  isPending: boolean
  run: (task: () => Promise<void>) => Promise<void>
  onSignedIn: () => Promise<void>
}

export const usePasskeySignIn = ({ isPending, run, onSignedIn }: UsePasskeySignInOptions) => {
  const apiRoute = useApiRoute()
  const [autofillRound, setAutofillRound] = useState(0)

  const getOptions = () =>
    requestMfa<PasskeyLoginOptions>({ apiRoute, path: '/passkey-login/options' })

  const signIn = async (token: string, credential: unknown) => {
    await requestMfa({ apiRoute, path: '/passkey-login', body: { token, credential } })
    await onSignedIn()
  }

  const offerAutofill = useEffectEvent(async (isActive: () => boolean) => {
    if (!(await browserSupportsWebAuthnAutofill())) return
    const { token, passkeyOptions } = await getOptions()
    if (!isActive()) return
    const credential = await startAuthentication({
      optionsJSON: passkeyOptions,
      useBrowserAutofill: true,
    })
    if (isActive()) await run(() => signIn(token, credential))
  })

  useEffect(() => {
    if (isPending) return
    let isActive = true
    offerAutofill(() => isActive).catch(() => undefined)
    const timer = setTimeout(() => setAutofillRound((round) => round + 1), AUTOFILL_REFRESH_MS)
    return () => {
      isActive = false
      clearTimeout(timer)
    }
  }, [autofillRound, isPending])

  const signInWithPasskey = () =>
    run(async () => {
      const { token, passkeyOptions } = await getOptions()
      await signIn(token, await startAuthentication({ optionsJSON: passkeyOptions }))
    })

  return { signInWithPasskey }
}
