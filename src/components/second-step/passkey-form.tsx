import { Button } from '@payloadcms/ui'
import {
  startAuthentication,
  WebAuthnAbortService,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/browser'
import { useEffect } from 'react'
import type { MfaStepOutput } from '../../types.ts'

export type PasskeyFormProps = {
  options: NonNullable<MfaStepOutput['passkeyOptions']>
  isPending: boolean
  onSubmit: (getCredential: () => Promise<AuthenticationResponseJSON>) => void
}

export const PasskeyForm = ({ options, isPending, onSubmit }: PasskeyFormProps) => {
  useEffect(() => () => WebAuthnAbortService.cancelCeremony(), [])

  return (
    <Button
      className="mfa-submit"
      size="large"
      type="button"
      margin={false}
      disabled={isPending}
      onClick={() => onSubmit(() => startAuthentication({ optionsJSON: options }))}
      extraButtonProps={{ 'data-testid': 'mfa-step-passkey', autoFocus: true }}
    >
      {isPending ? 'Waiting for your passkey…' : 'Continue'}
    </Button>
  )
}
