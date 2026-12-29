import { Button } from '@payloadcms/ui'
import type { MfaStepOutput } from '../../types.ts'
import { ErrorMessage } from '../shared/error-message.tsx'
import { requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'
import { useTask } from '../shared/use-task.ts'
import { PasswordForm } from './password-form.tsx'
import { usePasskeySignIn } from './use-passkey-sign-in.ts'

export type FirstStepProps = {
  onStep: (step: MfaStepOutput) => void
  onSignedIn: () => Promise<void>
}

export const FirstStep = ({ onStep, onSignedIn }: FirstStepProps) => {
  const apiRoute = useApiRoute()
  const { isPending, error, run } = useTask()
  const { signInWithPasskey } = usePasskeySignIn({ isPending, run, onSignedIn })

  return (
    <div className="mfa-step">
      <h1>Sign in</h1>
      <PasswordForm
        isPending={isPending}
        onSubmit={(body) =>
          run(async () => {
            const output = await requestMfa<MfaStepOutput | { ok: true }>({
              apiRoute,
              path: '/login',
              body,
            })
            if (!('token' in output)) return onSignedIn()
            onStep(output)
          })
        }
      />
      <ErrorMessage message={error} />
      <Button
        className="mfa-submit"
        buttonStyle="secondary"
        size="large"
        type="button"
        margin={false}
        disabled={isPending}
        onClick={signInWithPasskey}
        extraButtonProps={{ 'data-testid': 'sign-in-passkey' }}
      >
        Sign in with a passkey
      </Button>
    </div>
  )
}
